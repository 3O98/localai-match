import fs from "node:fs";
import path from "node:path";
import { BASELINE_MODELS } from "@/data/baseline-models";
import {
  ArchitectureType,
  KvCacheSpecs,
  ModelEntry,
  SyncMetadata,
} from "@/types/models";

interface CachedModelsPayload {
  models: ModelEntry[];
  meta: SyncMetadata;
}

interface HfApiModel {
  id: string;
  likes?: number;
  downloads?: number;
  tags?: string[];
  pipeline_tag?: string;
  createdAt?: string;
  lastModified?: string;
  gguf?: {
    total?: number;
    architecture?: string;
    context_length?: number;
  };
}

const CACHE_DIR = path.join(process.cwd(), "data");
const CACHE_FILE = path.join(CACHE_DIR, "models-cache.json");
const SYNC_COOLDOWN_MS = 5 * 60 * 1000;

let memoryCache: CachedModelsPayload | null = null;
let lastSyncTimestampMs = 0;

function ensureSeededCache(): CachedModelsPayload {
  if (memoryCache && memoryCache.models.length > 0) {
    return memoryCache;
  }

  try {
    if (fs.existsSync(CACHE_FILE)) {
      const raw = fs.readFileSync(CACHE_FILE, "utf-8");
      const parsed = JSON.parse(raw) as CachedModelsPayload;
      if (Array.isArray(parsed.models) && parsed.models.length > 0 && parsed.meta) {
        const cachedById = new Map(parsed.models.map((m) => [m.id, m]));
        const reconciledBaseline = BASELINE_MODELS.map((base) => {
          const prev = cachedById.get(base.id);
          return prev
            ? {
                ...base,
                source: prev.source,
                downloads: prev.downloads ?? base.downloads,
                likes: prev.likes ?? base.likes,
              }
            : base;
        });
        const liveOnly = parsed.models.filter((m) => m.source === "hf_live");
        const models = [...reconciledBaseline, ...liveOnly];
        const hydrated: CachedModelsPayload = {
          models,
          meta: {
            ...parsed.meta,
            totalModels: models.length,
          },
        };
        memoryCache = hydrated;
        if (
          parsed.meta.lastSyncedAt &&
          (parsed.meta.sourceStatus === "live" ||
            parsed.meta.sourceStatus === "cached")
        ) {
          const parsedMs = Date.parse(parsed.meta.lastSyncedAt);
          if (!Number.isNaN(parsedMs)) {
            lastSyncTimestampMs = Math.max(lastSyncTimestampMs, parsedMs);
          }
        }
        return hydrated;
      }
    }
  } catch {
    // Fall through to baseline seed
  }

  const seeded: CachedModelsPayload = {
    models: BASELINE_MODELS,
    meta: {
      lastSyncedAt: null,
      sourceStatus: "baseline_fallback",
      hfFetchedCount: 0,
      totalModels: BASELINE_MODELS.length,
    },
  };
  writeCache(seeded);
  return seeded;
}

function writeCache(payload: CachedModelsPayload): void {
  // Always keep in-memory cache up to date for read-only serverless runtimes
  memoryCache = payload;
  try {
    if (!fs.existsSync(CACHE_DIR)) {
      fs.mkdirSync(CACHE_DIR, { recursive: true });
    }
    fs.writeFileSync(CACHE_FILE, JSON.stringify(payload, null, 2), "utf-8");
  } catch {
    // Expected on read-only serverless filesystems (e.g. Vercel); memoryCache + Next fetch cache cover it
  }
}

export function getCachedModels(): CachedModelsPayload {
  return ensureSeededCache();
}

function normalizeModelSlug(repoId: string): string {
  const namePart = repoId.includes("/") ? repoId.split("/")[1] : repoId;
  return namePart
    .toLowerCase()
    .replace(/-gguf$/i, "")
    .replace(/_gguf$/i, "")
    .replace(/^meta-llama_/, "")
    .replace(/^mistralai_/, "")
    .replace(/^qwen_/, "")
    .replace(/^google_/, "")
    .replace(/[-_](instruct|chat|it)$/i, "")
    .replace(/[^a-z0-9.]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function parseParamCounts(
  repoId: string,
  tags: string[],
  ggufTotal?: number
): { totalParamsB: number; activeParamsB: number; architecture: ArchitectureType } {
  const lower = `${repoId} ${tags.join(" ")}`.toLowerCase();

  // Check Mix-style e.g. 8x7B or 8x22B
  const mixMatch = lower.match(/(\d+)\s*x\s*(\d+(?:\.\d+)?)\s*b\b/);
  if (mixMatch) {
    const experts = Number(mixMatch[1]);
    const expertSize = Number(mixMatch[2]);
    const total = Number((experts * expertSize * 0.85).toFixed(1));
    const active = Number((expertSize * 1.8).toFixed(1));
    return { totalParamsB: total, activeParamsB: active, architecture: "moe" };
  }

  // Check Qwen MoE pattern e.g. 30B-A3B or 235B-A22B
  const aMatch = lower.match(/(\d+(?:\.\d+)?)\s*b[-_ ]a(\d+(?:\.\d+)?)\s*b\b/);
  if (aMatch) {
    return {
      totalParamsB: Number(aMatch[1]),
      activeParamsB: Number(aMatch[2]),
      architecture: "moe",
    };
  }

  // Standard param count like 32B, 14B, 7.5B, 120B
  const paramMatches = [...lower.matchAll(/(?:^|[-_/ ])(\d+(?:\.\d+)?)\s*b(?:[-_/ .]|$)/g)];
  let totalParamsB = paramMatches.length > 0 ? Number(paramMatches[0][1]) : 0;

  if ((!totalParamsB || totalParamsB > 1000) && ggufTotal && ggufTotal > 1e8) {
    totalParamsB = Number((ggufTotal / 1e9).toFixed(1));
  }
  if (!totalParamsB || totalParamsB < 0.5 || totalParamsB > 1000) {
    totalParamsB = 8.0;
  }

  const isMoe =
    lower.includes("moe") ||
    lower.includes("mixtral") ||
    lower.includes("deepseek-v") ||
    lower.includes("gpt-oss") ||
    lower.includes("-16e") ||
    lower.includes("-128e");

  const activeParamsB = isMoe
    ? Number(Math.max(2.5, Math.min(37, totalParamsB * 0.16)).toFixed(1))
    : totalParamsB;

  return {
    totalParamsB,
    activeParamsB,
    architecture: isMoe ? "moe" : "dense",
  };
}

function estimateKvSpecs(totalParamsB: number): KvCacheSpecs {
  if (totalParamsB >= 100) return { layers: 64, kvHeads: 8, headDim: 128 };
  if (totalParamsB >= 55) return { layers: 80, kvHeads: 8, headDim: 128 };
  if (totalParamsB >= 22) return { layers: 48, kvHeads: 8, headDim: 128 };
  if (totalParamsB >= 12) return { layers: 40, kvHeads: 8, headDim: 128 };
  return { layers: 32, kvHeads: 8, headDim: 128 };
}

function detectLicense(tags: string[], repoId: string): string {
  const joined = `${repoId} ${tags.join(" ")}`.toLowerCase();
  if (joined.includes("license:apache-2.0") || joined.includes("apache-2.0")) {
    return "Apache-2.0";
  }
  if (joined.includes("license:mit") || joined.includes("mit")) {
    return "MIT";
  }
  if (joined.includes("llama")) return "Llama Community";
  if (joined.includes("gemma")) return "Gemma Terms";
  if (joined.includes("qwen")) return "Qwen / Apache-2.0";
  return "Open Weights";
}

function inferFamily(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes("qwen3.8")) return "Qwen3.8";
  if (lower.includes("qwen3.6")) return "Qwen3.6";
  if (lower.includes("qwen3.5")) return "Qwen3.5";
  if (lower.includes("qwen3")) return "Qwen3";
  if (lower.includes("qwen")) return "Qwen";
  if (lower.includes("deepseek")) return "DeepSeek";
  if (lower.includes("llama-4") || lower.includes("llama4")) return "Llama 4";
  if (lower.includes("llama")) return "Llama";
  if (lower.includes("gemma-4") || lower.includes("gemma4")) return "Gemma 4";
  if (lower.includes("gemma")) return "Gemma";
  if (lower.includes("gpt-oss")) return "GPT-OSS";
  if (lower.includes("phi-4") || lower.includes("phi4")) return "Phi-4";
  if (lower.includes("devstral") || lower.includes("mistral")) return "Mistral";
  if (lower.includes("glm")) return "GLM";
  return "Community Open-Weight";
}

function detectUncensoredMeta(
  repoId: string,
  tags: string[]
): {
  isUncensored: boolean;
  uncensoredKind?: "abliterated" | "uncensored_finetune";
} {
  const lower = `${repoId} ${tags.join(" ")}`.toLowerCase();
  const author = (repoId.split("/")[0] || "").toLowerCase();
  const isAbliteratedAuthor =
    author === "huihui-ai" || author === "davidau" || author === "dealignai";

  if (
    lower.includes("abliterated") ||
    lower.includes("heretic") ||
    lower.includes("orthogonal") ||
    (isAbliteratedAuthor &&
      (lower.includes("ablit") ||
        lower.includes("uncensored") ||
        lower.includes("heretic")))
  ) {
    return { isUncensored: true, uncensoredKind: "abliterated" };
  }

  if (
    lower.includes("uncensored") ||
    lower.includes("dolphin") ||
    lower.includes("lexi") ||
    isAbliteratedAuthor
  ) {
    return { isUncensored: true, uncensoredKind: "uncensored_finetune" };
  }

  return { isUncensored: false };
}

function mapHfModelToEntry(hf: HfApiModel): ModelEntry {
  const rawName = (hf.id.split("/")[1] || hf.id).replace(/-GGUF$/i, "");
  const provider = hf.id.split("/")[0] || "Hugging Face";
  const tags = hf.tags ?? [];
  const lower = `${hf.id} ${tags.join(" ")}`.toLowerCase();
  const { totalParamsB, activeParamsB, architecture } = parseParamCounts(
    hf.id,
    tags,
    hf.gguf?.total
  );
  const { isUncensored, uncensoredKind } = detectUncensoredMeta(hf.id, tags);

  const isCoder =
    lower.includes("coder") ||
    lower.includes("code") ||
    lower.includes("devstral");
  const isReasoner =
    lower.includes("r1") ||
    lower.includes("reasoning") ||
    lower.includes("think") ||
    lower.includes("qwq");
  const isVision =
    lower.includes("vl") ||
    lower.includes("vision") ||
    lower.includes("multimodal") ||
    lower.includes("image-text-to-text");
  const isAudio = lower.includes("omni") || lower.includes("audio");

  const modalities: ModelEntry["modalities"] = ["text", "tools"];
  if (isCoder || totalParamsB >= 7) modalities.push("code");
  if (isVision) modalities.push("vision");
  if (isAudio) modalities.push("audio");

  // Heuristic benchmark curve from parameter scale & specialization
  const scaleBonus = Math.min(18, Math.round(Math.log2(Math.max(2, totalParamsB)) * 3.1));
  const baseGeneral = Math.min(94, 68 + scaleBonus);
  const coding = Math.min(96, baseGeneral + (isCoder ? 8 : 0));
  const reasoning = Math.min(96, baseGeneral + (isReasoner ? 9 : 0));
  const multimodal = isVision ? Math.min(93, 76 + Math.round(scaleBonus * 0.6)) : 0;
  const speedTier = Math.max(
    28,
    Math.min(98, Math.round(104 - activeParamsB * 1.4))
  );

  const contextWindow =
    hf.gguf?.context_length && hf.gguf.context_length >= 8192
      ? Math.min(262144, hf.gguf.context_length)
      : 131072;

  const releaseDate = (hf.lastModified || hf.createdAt || new Date().toISOString()).slice(
    0,
    10
  );

  return {
    id: `hf-${normalizeModelSlug(hf.id)}`,
    name: rawName,
    family: inferFamily(rawName),
    provider,
    hfRepoId: hf.id,
    ggufRepoId: hf.id,
    architecture,
    totalParamsB,
    activeParamsB,
    contextWindow,
    license: detectLicense(tags, hf.id),
    releaseDate,
    source: "hf_live",
    isNewRelease: true,
    isUncensored,
    uncensoredKind,
    downloads: hf.downloads ?? 0,
    likes: hf.likes ?? 0,
    modalities,
    benchmarks: {
      coding,
      reasoning,
      general: baseGeneral,
      multimodal,
      speedTier,
    },
    kvSpecs: estimateKvSpecs(totalParamsB),
    tradeoffs: {
      summary: `${
        isUncensored
          ? uncensoredKind === "abliterated"
            ? "Live Hugging Face abliterated GGUF release"
            : "Live Hugging Face uncensored GGUF release"
          : "Live Hugging Face GGUF release"
      } (${(hf.downloads ?? 0).toLocaleString()} downloads, ${(hf.likes ?? 0).toLocaleString()} likes). Estimated ${totalParamsB}B ${architecture.toUpperCase()} footprint.`,
      bestFor: [
        isUncensored
          ? uncensoredKind === "abliterated"
            ? "Unrestricted local testing with refusal directions orthogonalized/removed"
            : "Unfiltered creative & instructional output via uncensored fine-tuning"
          : isCoder
            ? "Recently updated coding & repository workflows via GGUF"
            : isReasoner
              ? "Reasoning & structured chain-of-thought tasks"
              : "Testing newly dropped open-weight GGUF releases locally",
        `Direct llama.cpp / Ollama pull from ${provider}`,
      ],
      losesWhen: [
        isUncensored
          ? "Community GGUF chat templates may vary—verify stop tokens & Jinja template before tool use"
          : "Benchmark scores for brand-new HF drops are heuristic until verified against eval suites",
      ],
    },
    runCommands: {
      ollama: `ollama run hf.co/${hf.id}`,
      llamaCpp: `llama-cli -hf ${hf.id}:Q4_K_M -c 32768 -ngl 99`,
      lmStudio: `lms get ${hf.id}`,
      vllm: `vllm serve ${hf.id}`,
    },
    tags: [
      "hf-live",
      "gguf",
      ...(isUncensored ? ["uncensored", uncensoredKind ?? "abliterated"] : []),
      ...tags.slice(0, 4),
    ],
  };
}

export async function syncModelsFromHuggingFace(): Promise<CachedModelsPayload> {
  const existing = ensureSeededCache();

  // Enforce 5-minute server-side cooldown so public traffic doesn't rate-limit Hugging Face
  const now = Date.now();
  if (
    lastSyncTimestampMs > 0 &&
    now - lastSyncTimestampMs < SYNC_COOLDOWN_MS &&
    existing.models.length > BASELINE_MODELS.length
  ) {
    const cachedResponse: CachedModelsPayload = {
      models: existing.models,
      meta: {
        ...existing.meta,
        sourceStatus: "cached",
      },
    };
    memoryCache = cachedResponse;
    return cachedResponse;
  }

  const endpoints = [
    "https://huggingface.co/api/models?filter=gguf&pipeline_tag=text-generation&sort=downloads&direction=-1&limit=25",
    "https://huggingface.co/api/models?filter=gguf&pipeline_tag=text-generation&sort=trendingScore&direction=-1&limit=25",
    "https://huggingface.co/api/models?filter=gguf&search=abliterated&sort=downloads&direction=-1&limit=20",
    "https://huggingface.co/api/models?filter=gguf&search=uncensored&sort=downloads&direction=-1&limit=20",
    "https://huggingface.co/api/models?filter=gguf&search=heretic&sort=downloads&direction=-1&limit=15",
    "https://huggingface.co/api/models?filter=gguf&author=huihui-ai&sort=downloads&direction=-1&limit=15",
    "https://huggingface.co/api/models?filter=gguf&author=DavidAU&sort=downloads&direction=-1&limit=15",
    "https://huggingface.co/api/models?filter=gguf&author=dealignai&sort=downloads&direction=-1&limit=15",
  ];

  try {
    const settled = await Promise.allSettled(
      endpoints.map(async (url) => {
        const res = await fetch(url, {
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(9000),
          next: { revalidate: 1800 },
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return (await res.json()) as HfApiModel[];
      })
    );

    const payloads = settled
      .filter(
        (r): r is PromiseFulfilledResult<HfApiModel[]> => r.status === "fulfilled"
      )
      .flatMap((r) => r.value);

    if (payloads.length === 0) {
      throw new Error("All Hugging Face API queries failed or returned empty");
    }

    // Filter out tiny/spam repos (< 8 likes and < 1000 downloads) and deduplicate by base slug
    const dedupedBySlug = new Map<string, HfApiModel>();
    for (const item of payloads) {
      if (!item?.id) continue;
      if ((item.likes ?? 0) < 8 && (item.downloads ?? 0) < 1000) continue;
      const slug = normalizeModelSlug(item.id);
      if (!slug || slug.length < 3) continue;
      const prev = dedupedBySlug.get(slug);
      if (
        !prev ||
        (item.downloads ?? 0) + (item.likes ?? 0) * 50 >
          (prev.downloads ?? 0) + (prev.likes ?? 0) * 50
      ) {
        dedupedBySlug.set(slug, item);
      }
    }

    // Merge curated baseline models with live HF telemetry
    const curatedBySlug = new Map<string, ModelEntry>();
    const mergedModels: ModelEntry[] = BASELINE_MODELS.map((base) => {
      const baseSlug = normalizeModelSlug(base.hfRepoId);
      const ggufSlug = normalizeModelSlug(base.ggufRepoId);
      const matchedHf =
        dedupedBySlug.get(baseSlug) ?? dedupedBySlug.get(ggufSlug);

      const copy: ModelEntry = matchedHf
        ? {
            ...base,
            source: "merged",
            downloads: matchedHf.downloads ?? base.downloads,
            likes: matchedHf.likes ?? base.likes,
            releaseDate: (matchedHf.lastModified || base.releaseDate).slice(
              0,
              10
            ),
          }
        : { ...base };

      curatedBySlug.set(baseSlug, copy);
      curatedBySlug.set(ggufSlug, copy);
      return copy;
    });

    // Append new live HF GGUF models not already represented in baseline
    const liveEntries: ModelEntry[] = [];
    for (const [slug, hfItem] of dedupedBySlug.entries()) {
      if (curatedBySlug.has(slug)) continue;
      const mapped = mapHfModelToEntry(hfItem);
      const hasPartialBaselineMatch = BASELINE_MODELS.some((b) => {
        if (Boolean(b.isUncensored) !== Boolean(mapped.isUncensored)) {
          return false;
        }
        const bNorm = normalizeModelSlug(b.name);
        return slug.includes(bNorm) || bNorm.includes(slug);
      });
      if (hasPartialBaselineMatch) continue;
      liveEntries.push(mapped);
    }

    // Sort live entries by newest + popularity, keeping balanced standard & uncensored sets
    liveEntries.sort((a, b) => {
      const dateCmp = b.releaseDate.localeCompare(a.releaseDate);
      if (dateCmp !== 0) return dateCmp;
      return (b.likes ?? 0) - (a.likes ?? 0);
    });

    const standardLive = liveEntries.filter((e) => !e.isUncensored).slice(0, 12);
    const uncensoredLive = liveEntries.filter((e) => e.isUncensored).slice(0, 10);

    const finalModels = [...mergedModels, ...standardLive, ...uncensoredLive];
    const payload: CachedModelsPayload = {
      models: finalModels,
      meta: {
        lastSyncedAt: new Date().toISOString(),
        sourceStatus: "live",
        hfFetchedCount: dedupedBySlug.size,
        totalModels: finalModels.length,
      },
    };

    lastSyncTimestampMs = Date.now();
    writeCache(payload);
    return payload;
  } catch (err) {
    const errorMsg =
      err instanceof Error ? err.message : "Failed to reach Hugging Face API";
    const fallback: CachedModelsPayload = {
      models: existing.models.length > 0 ? existing.models : BASELINE_MODELS,
      meta: {
        lastSyncedAt: existing.meta.lastSyncedAt ?? new Date().toISOString(),
        sourceStatus: "baseline_fallback",
        hfFetchedCount: existing.meta.hfFetchedCount ?? 0,
        totalModels:
          existing.models.length > 0
            ? existing.models.length
            : BASELINE_MODELS.length,
        error: errorMsg,
      },
    };
    writeCache(fallback);
    return fallback;
  }
}
