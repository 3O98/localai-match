"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Cpu,
  Flame,
  Image as ImageIcon,
  Link,
  Moon,
  RefreshCw,
  Scale,
  Search,
  ShieldOff,
  Sliders,
  Sparkles,
  Sun,
  Video,
} from "lucide-react";
import {
  ArchitectureType,
  HardwareProfile,
  ImageUseCaseKey,
  ModalityMode,
  ModelEntry,
  RankingPriority,
  SyncMetadata,
  UncensoredFilter,
  UseCaseKey,
  VideoUseCaseKey,
} from "@/types/models";
import { MEDIA_MODELS } from "@/data/media-models";
import { scoreAndExplainModel } from "@/lib/vram-engine";
import { evaluateMediaModel } from "@/lib/media-engine";
import { HardwarePanel } from "./HardwarePanel";
import { ModelCard } from "./ModelCard";
import { MediaCard } from "./MediaCard";
import { CompareView } from "./CompareView";
import { NewReleasesFeed } from "./NewReleasesFeed";
import { OnboardingWizard } from "./OnboardingWizard";

interface LocalAiDashboardProps {
  initialModels: ModelEntry[];
  initialMeta: SyncMetadata;
}

type ActiveTab = "recommended" | "new_releases" | "compare";
type FitFilter = "all" | "full_gpu" | "runnable";
type ArchFilter = "all" | ArchitectureType;
type ViewMode = "checking" | "onboarding" | "dashboard";

const PROFILE_STORAGE_KEY = "localai-match-profile";
const THEME_STORAGE_KEY = "localai-match-theme";

const DEFAULT_HARDWARE: HardwareProfile = {
  presetId: "rtx_4080_super",
  accelerator: "nvidia_cuda",
  vramGb: 16,
  multiGpu: false,
  gpuCount: 1,
  systemRamGb: 32,
  backend: "ollama",
  contextLength: 32768,
  kvCachePrecision: "fp16",
  customBandwidthGbS: 736,
};

function isModelInstalledInOllama(
  model: ModelEntry,
  ollamaTags: string[]
): boolean {
  if (ollamaTags.length === 0) return false;
  const cmdTarget = model.runCommands.ollama
    .replace(/^ollama\s+run\s+/i, "")
    .toLowerCase();
  const baseRepo = cmdTarget.split(":")[0];
  const slug = model.name.toLowerCase().replace(/[^a-z0-9]+/g, "");

  return ollamaTags.some((rawTag) => {
    const tag = rawTag.replace(/:latest$/, "").toLowerCase();
    const tagBase = tag.split(":")[0];
    if (tag === cmdTarget || tagBase === baseRepo) return true;
    const tagSlug = tag.replace(/[^a-z0-9]+/g, "");
    return slug.length >= 5 && tagSlug.includes(slug.slice(0, 10));
  });
}

export function LocalAiDashboard({
  initialModels,
  initialMeta,
}: LocalAiDashboardProps) {
  const [models, setModels] = useState<ModelEntry[]>(initialModels);
  const [meta, setMeta] = useState<SyncMetadata>(initialMeta);
  const [viewMode, setViewMode] = useState<ViewMode>("checking");
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  const [modality, setModality] = useState<ModalityMode>("text");
  const [hardware, setHardware] = useState<HardwareProfile>(DEFAULT_HARDWARE);
  const [textUseCase, setTextUseCase] = useState<UseCaseKey>("coding");
  const [imageUseCase, setImageUseCase] =
    useState<ImageUseCaseKey>("photorealism");
  const [videoUseCase, setVideoUseCase] = useState<VideoUseCaseKey>("t2v");
  const [rankingPriority, setRankingPriority] =
    useState<RankingPriority>("balanced");

  const [activeTab, setActiveTab] = useState<ActiveTab>("recommended");
  const [searchQuery, setSearchQuery] = useState("");
  const [archFilter, setArchFilter] = useState<ArchFilter>("all");
  const [fitFilter, setFitFilter] = useState<FitFilter>("all");
  const [uncensoredFilter, setUncensoredFilter] =
    useState<UncensoredFilter>("all");
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [formattedSyncTime, setFormattedSyncTime] =
    useState<string>("Curated baseline");
  const [ollamaStatus, setOllamaStatus] = useState<{
    checked: boolean;
    connected: boolean;
    isCloudHost: boolean;
    tags: string[];
  }>({ checked: false, connected: false, isCloudHost: false, tags: [] });

  // Hydrate theme & saved profile on client mount; also parse URL share params
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === "light" || savedTheme === "dark") {
        setTheme(savedTheme);
        document.documentElement.classList.toggle("dark", savedTheme === "dark");
      } else {
        document.documentElement.classList.add("dark");
      }

      // --- URL share-param parsing (takes precedence over localStorage) ---
      const sp = new URLSearchParams(window.location.search);
      const urlMode = sp.get("mode") as ModalityMode | null;
      const urlVendorRaw = sp.get("vendor");
      const urlVramRaw = sp.get("vram");
      const urlRamRaw = sp.get("ram");
      const urlUseCase = sp.get("useCase");
      const urlPriorityRaw = sp.get("priority");

      const validModes: ModalityMode[] = ["text", "image", "video"];
      const hasValidParams =
        (urlMode && validModes.includes(urlMode)) ||
        urlVendorRaw !== null ||
        urlVramRaw !== null ||
        urlRamRaw !== null;

      if (hasValidParams) {
        // Parse vendor
        const vendorMap: Record<string, HardwareProfile["accelerator"]> = {
          nvidia: "nvidia_cuda",
          amd: "amd_rocm",
          apple: "apple_silicon",
          intel: "intel_cpu",
        };
        const accelerator = urlVendorRaw
          ? (vendorMap[urlVendorRaw] ?? DEFAULT_HARDWARE.accelerator)
          : DEFAULT_HARDWARE.accelerator;

        // Parse VRAM & RAM (clamped)
        const vramGb = urlVramRaw
          ? Math.max(4, Math.min(512, Number(urlVramRaw) || DEFAULT_HARDWARE.vramGb))
          : DEFAULT_HARDWARE.vramGb;
        const systemRamGb = urlRamRaw
          ? Math.max(8, Math.min(1024, Number(urlRamRaw) || DEFAULT_HARDWARE.systemRamGb))
          : DEFAULT_HARDWARE.systemRamGb;

        // Parse priority
        const priorityMap: Record<string, RankingPriority> = {
          intelligence: "max_intelligence",
          speed: "max_speed",
          balanced: "balanced",
        };
        const rankingPriorityFromUrl: RankingPriority = urlPriorityRaw
          ? (priorityMap[urlPriorityRaw] ?? "balanced")
          : "balanced";

        const parsedMode: ModalityMode =
          urlMode && validModes.includes(urlMode) ? urlMode : "text";

        setModality(parsedMode);
        setHardware((prev) => ({
          ...prev,
          accelerator,
          vramGb,
          systemRamGb,
        }));
        setRankingPriority(rankingPriorityFromUrl);

        // Parse useCase per modality
        if (urlUseCase) {
          if (parsedMode === "text") {
            setTextUseCase(urlUseCase as UseCaseKey);
          } else if (parsedMode === "image") {
            setImageUseCase(urlUseCase as ImageUseCaseKey);
          } else {
            setVideoUseCase(urlUseCase as VideoUseCaseKey);
          }
        }

        // Skip onboarding when URL params are present
        setViewMode("dashboard");
        return;
      }
      // --- End URL param parsing ---

      const rawProfile = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (rawProfile) {
        const parsed = JSON.parse(rawProfile) as {
          modality?: ModalityMode;
          hardware?: HardwareProfile;
          useCase?: UseCaseKey;
          textUseCase?: UseCaseKey;
          imageUseCase?: ImageUseCaseKey;
          videoUseCase?: VideoUseCaseKey;
          rankingPriority?: RankingPriority;
        };
        if (parsed.modality) setModality(parsed.modality);
        if (parsed.hardware && typeof parsed.hardware.vramGb === "number") {
          setHardware({
            ...DEFAULT_HARDWARE,
            ...parsed.hardware,
          });
        }
        if (parsed.textUseCase) setTextUseCase(parsed.textUseCase);
        else if (parsed.useCase) setTextUseCase(parsed.useCase);
        if (parsed.imageUseCase) setImageUseCase(parsed.imageUseCase);
        if (parsed.videoUseCase) setVideoUseCase(parsed.videoUseCase);
        if (parsed.rankingPriority) setRankingPriority(parsed.rankingPriority);
        setViewMode("dashboard");
      } else {
        setViewMode("onboarding");
      }
    } catch {
      setViewMode("onboarding");
    }
  }, []);

  // Persist profile updates once on dashboard
  useEffect(() => {
    if (viewMode !== "dashboard") return;
    try {
      localStorage.setItem(
        PROFILE_STORAGE_KEY,
        JSON.stringify({
          modality,
          hardware,
          textUseCase,
          imageUseCase,
          videoUseCase,
          rankingPriority,
        })
      );
    } catch {
      // Non-fatal
    }
  }, [
    viewMode,
    modality,
    hardware,
    textUseCase,
    imageUseCase,
    videoUseCase,
    rankingPriority,
  ]);

  // Sync URL query params whenever dashboard state changes
  useEffect(() => {
    if (viewMode !== "dashboard") return;
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("mode", modality);
      const vendorKey =
        hardware.accelerator === "nvidia_cuda"
          ? "nvidia"
          : hardware.accelerator === "amd_rocm"
            ? "amd"
            : hardware.accelerator === "apple_silicon"
              ? "apple"
              : "intel";
      url.searchParams.set("vendor", vendorKey);
      url.searchParams.set("vram", String(hardware.vramGb));
      if (hardware.accelerator !== "apple_silicon") {
        url.searchParams.set("ram", String(hardware.systemRamGb));
      } else {
        url.searchParams.delete("ram");
      }
      const uc =
        modality === "text"
          ? textUseCase
          : modality === "image"
            ? imageUseCase
            : videoUseCase;
      url.searchParams.set("useCase", uc);
      const prio =
        rankingPriority === "max_intelligence"
          ? "intelligence"
          : rankingPriority === "max_speed"
            ? "speed"
            : "balanced";
      url.searchParams.set("priority", prio);
      window.history.replaceState(null, "", url.toString());
    } catch {
      // Non-fatal
    }
  }, [
    viewMode,
    modality,
    hardware,
    textUseCase,
    imageUseCase,
    videoUseCase,
    rankingPriority,
  ]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.classList.toggle("dark", next === "dark");
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Non-fatal
    }
  }

  function handleCompleteOnboarding(result: {
    modality: ModalityMode;
    hardware: HardwareProfile;
    textUseCase: UseCaseKey;
    imageUseCase: ImageUseCaseKey;
    videoUseCase: VideoUseCaseKey;
    rankingPriority: RankingPriority;
  }) {
    setModality(result.modality);
    setHardware(result.hardware);
    setTextUseCase(result.textUseCase);
    setImageUseCase(result.imageUseCase);
    setVideoUseCase(result.videoUseCase);
    setRankingPriority(result.rankingPriority);
    setActiveTab("recommended");
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(result));
    } catch {
      // Non-fatal
    }
    setViewMode("dashboard");
  }

  function handleSkipOnboarding() {
    try {
      localStorage.setItem(
        PROFILE_STORAGE_KEY,
        JSON.stringify({
          modality,
          hardware,
          textUseCase,
          imageUseCase,
          videoUseCase,
          rankingPriority,
        })
      );
    } catch {
      // Non-fatal
    }
    setViewMode("dashboard");
  }

  // Cloud-safe Ollama status check
  useEffect(() => {
    let active = true;
    const hostname = window.location.hostname;
    const isLocalhost =
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "::1" ||
      hostname.endsWith(".local");

    if (!isLocalhost) {
      setOllamaStatus({
        checked: true,
        connected: false,
        isCloudHost: true,
        tags: [],
      });
      return;
    }

    async function checkOllama() {
      try {
        const res = await fetch("/api/ollama-tags", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as {
          connected?: boolean;
          tags?: string[];
        };
        if (active) {
          setOllamaStatus({
            checked: true,
            connected: Boolean(data.connected),
            isCloudHost: false,
            tags: Array.isArray(data.tags) ? data.tags : [],
          });
        }
      } catch {
        if (active) {
          setOllamaStatus({
            checked: true,
            connected: false,
            isCloudHost: false,
            tags: [],
          });
        }
      }
    }
    checkOllama();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!meta.lastSyncedAt) {
      setFormattedSyncTime("Curated baseline");
      return;
    }
    const dt = new Date(meta.lastSyncedAt);
    if (Number.isNaN(dt.getTime())) {
      setFormattedSyncTime("Recently");
      return;
    }
    setFormattedSyncTime(
      dt.toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    );
  }, [meta.lastSyncedAt]);

  async function handleRefreshModels() {
    if (isSyncing) return;
    setIsSyncing(true);
    try {
      const res = await fetch("/api/sync-models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) {
        throw new Error(`Sync failed with HTTP ${res.status}`);
      }
      const data = (await res.json()) as {
        models: ModelEntry[];
        meta: SyncMetadata;
      };
      if (Array.isArray(data.models) && data.models.length > 0) {
        setModels(data.models);
      }
      if (data.meta) {
        setMeta(data.meta);
      }
    } catch (err) {
      setMeta((prev) => ({
        ...prev,
        sourceStatus: "baseline_fallback",
        error: err instanceof Error ? err.message : "Network error during sync",
      }));
    } finally {
      setIsSyncing(false);
    }
  }

  // Text / LLM evaluation
  const evaluatedAll = useMemo(() => {
    return models
      .map((m) =>
        scoreAndExplainModel(m, hardware, textUseCase, rankingPriority)
      )
      .sort((a, b) => {
        if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
        if (rankingPriority === "max_intelligence") {
          if (b.scoreBreakdown.rawCapability !== a.scoreBreakdown.rawCapability) {
            return (
              b.scoreBreakdown.rawCapability - a.scoreBreakdown.rawCapability
            );
          }
        }
        return b.fit.estimatedTokPerSec - a.fit.estimatedTokPerSec;
      });
  }, [models, hardware, textUseCase, rankingPriority]);

  const filteredRecommendations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return evaluatedAll.filter(({ model, fit }) => {
      if (archFilter !== "all" && model.architecture !== archFilter) {
        return false;
      }
      if (fitFilter === "full_gpu" && fit.status !== "full_gpu") {
        return false;
      }
      if (fitFilter === "runnable" && fit.status === "too_large") {
        return false;
      }
      if (uncensoredFilter === "standard" && model.isUncensored) {
        return false;
      }
      if (uncensoredFilter === "uncensored" && !model.isUncensored) {
        return false;
      }
      if (q) {
        const hay =
          `${model.name} ${model.family} ${model.provider} ${model.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    evaluatedAll,
    archFilter,
    fitFilter,
    uncensoredFilter,
    searchQuery,
  ]);

  // Image / Video Media evaluation
  const evaluatedMediaAll = useMemo(() => {
    if (modality === "text") return [];
    const activeUseCase = modality === "image" ? imageUseCase : videoUseCase;
    return MEDIA_MODELS.filter((m) => m.modality === modality)
      .map((m) =>
        evaluateMediaModel(m, hardware, activeUseCase, rankingPriority)
      )
      .sort((a, b) => {
        if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
        return a.estimatedSec - b.estimatedSec;
      });
  }, [modality, hardware, imageUseCase, videoUseCase, rankingPriority]);

  const filteredMedia = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return evaluatedMediaAll.filter((item) => {
      if (
        fitFilter === "full_gpu" &&
        item.status !== "fits_vram" &&
        item.status !== "tight_fit"
      ) {
        return false;
      }
      if (fitFilter === "runnable" && item.status === "too_heavy") {
        return false;
      }
      if (uncensoredFilter === "standard" && item.model.isUncensored) {
        return false;
      }
      if (uncensoredFilter === "uncensored" && !item.model.isUncensored) {
        return false;
      }
      if (q) {
        const hay =
          `${item.model.name} ${item.model.provider} ${item.model.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [evaluatedMediaAll, fitFilter, uncensoredFilter, searchQuery]);

  const installedModelIds = useMemo(() => {
    const ids = new Set<string>();
    if (!ollamaStatus.connected || ollamaStatus.tags.length === 0) return ids;
    for (const m of models) {
      if (isModelInstalledInOllama(m, ollamaStatus.tags)) {
        ids.add(m.id);
      }
    }
    return ids;
  }, [models, ollamaStatus]);

  const pinnedModels = useMemo(() => {
    return pinnedIds
      .map((id) => evaluatedAll.find((e) => e.model.id === id))
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [pinnedIds, evaluatedAll]);

  function togglePin(modelId: string) {
    setPinnedIds((prev) => {
      if (prev.includes(modelId)) {
        return prev.filter((id) => id !== modelId);
      }
      if (prev.length >= 3) return prev;
      return [...prev, modelId];
    });
  }

  function pinTopTwo() {
    const runnable = evaluatedAll.filter((e) => e.fit.status !== "too_large");
    const source = runnable.length >= 2 ? runnable : evaluatedAll;
    setPinnedIds(source.slice(0, 2).map((e) => e.model.id));
  }

  const fullGpuCount = evaluatedAll.filter(
    (e) => e.fit.status === "full_gpu"
  ).length;
  const partialCount = evaluatedAll.filter(
    (e) => e.fit.status === "partial_offload"
  ).length;

  const mediaFitsCount = evaluatedMediaAll.filter(
    (e) => e.status === "fits_vram" || e.status === "tight_fit"
  ).length;
  const mediaOffloadCount = evaluatedMediaAll.filter(
    (e) => e.status === "ram_offload"
  ).length;

  if (viewMode === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 bg-tech-grid dark:bg-[#09090b]">
        <div className="flex items-center gap-2.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
          <Cpu className="h-5 w-5 animate-pulse text-indigo-500" />
          <span>Loading LocalAI Match...</span>
        </div>
      </div>
    );
  }

  if (viewMode === "onboarding") {
    return (
      <OnboardingWizard
        initialModality={modality}
        initialHardware={hardware}
        initialTextUseCase={textUseCase}
        initialImageUseCase={imageUseCase}
        initialVideoUseCase={videoUseCase}
        initialPriority={rankingPriority}
        theme={theme}
        onToggleTheme={toggleTheme}
        onComplete={handleCompleteOnboarding}
        onSkip={handleSkipOnboarding}
      />
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 bg-tech-grid transition-colors dark:bg-[#09090b]">
      {/* Top Navigation Header */}
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/85 backdrop-blur-md transition-colors dark:border-zinc-800/80 dark:bg-[#09090b]/85">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-indigo-500/30 bg-indigo-500/10 text-indigo-600 shadow-inner dark:border-indigo-500/40 dark:bg-gradient-to-br dark:from-indigo-500/20 dark:to-cyan-500/10 dark:text-indigo-300">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-white">
                LocalAI Match
              </h1>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Pick your hardware and use case to find the smartest local AI
                model your PC can run.
              </p>
            </div>
          </div>

          {/* Right: Setup Wizard, Ollama Status, Last Synced, Refresh, Theme Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="open-wizard-btn"
              onClick={() => setViewMode("onboarding")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800"
            >
              <Sliders className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Change PC / Setup Wizard</span>
            </button>

            {/* Share Rig button */}
            <button
              type="button"
              data-testid="share-rig-btn"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(window.location.href);
                } catch {
                  // Fallback: ignore clipboard errors
                }
                setShareCopied(true);
                setTimeout(() => setShareCopied(false), 2000);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800"
            >
              <Link className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>{shareCopied ? "Link Copied!" : "Share Rig"}</span>
            </button>

            <div
              data-testid="ollama-status-pill"
              title={
                ollamaStatus.isCloudHost
                  ? "Browser security blocks public https:// sites from reading http://localhost:11434. Local Ollama detection activates automatically when running on localhost."
                  : "Checks local Ollama at http://localhost:11434/api/tags"
              }
              className="flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-950"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  !ollamaStatus.checked
                    ? "bg-zinc-400 dark:bg-zinc-600"
                    : ollamaStatus.isCloudHost
                      ? "bg-indigo-400/70"
                      : ollamaStatus.connected
                        ? "bg-teal-500 shadow-[0_0_8px_rgba(20,184,166,0.6)] dark:bg-teal-400"
                        : "bg-zinc-400 dark:bg-zinc-600"
                }`}
              />
              <span className="text-zinc-500 dark:text-zinc-400">Ollama:</span>
              <span className="font-mono text-[11px] text-zinc-800 dark:text-zinc-200">
                {!ollamaStatus.checked
                  ? "Checking"
                  : ollamaStatus.isCloudHost
                    ? "Local Only"
                    : ollamaStatus.connected
                      ? `${ollamaStatus.tags.length} local`
                      : "Offline"}
              </span>
            </div>

            {modality === "text" && (
              <>
                <div
                  data-testid="last-synced-badge"
                  className="flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-950"
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      meta.sourceStatus === "live"
                        ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)] dark:bg-emerald-400"
                        : meta.sourceStatus === "baseline_fallback"
                          ? "bg-amber-500 dark:bg-amber-400"
                          : "bg-cyan-500 dark:bg-cyan-400"
                    }`}
                  />
                  <span className="text-zinc-500 dark:text-zinc-400">
                    Last synced:
                  </span>
                  <span className="font-mono text-[11px] text-zinc-800 dark:text-zinc-200">
                    {formattedSyncTime}
                  </span>
                </div>

                <button
                  type="button"
                  data-testid="refresh-models-btn"
                  onClick={handleRefreshModels}
                  disabled={isSyncing}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/50 bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-wait disabled:opacity-70"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin" : ""}`}
                  />
                  {isSyncing ? "Syncing..." : "Refresh Models"}
                </button>
              </>
            )}

            <button
              type="button"
              data-testid="theme-toggle-btn"
              onClick={toggleTheme}
              aria-label={
                theme === "dark"
                  ? "Switch to Light Mode"
                  : "Switch to Dark Mode"
              }
              className="inline-flex items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 p-1.5 text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-indigo-600" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Single-Column Dashboard Container */}
      <main className="mx-auto max-w-[1280px] space-y-4 px-4 py-5 sm:px-6">
        {/* Compact Quick Setup Bar + Modality Switcher + GPU Vendor */}
        <HardwarePanel
          modality={modality}
          hardware={hardware}
          textUseCase={textUseCase}
          imageUseCase={imageUseCase}
          videoUseCase={videoUseCase}
          rankingPriority={rankingPriority}
          onChangeModality={(next) => {
            setModality(next);
            setActiveTab("recommended");
            setSearchQuery("");
          }}
          onChangeHardware={setHardware}
          onChangeTextUseCase={setTextUseCase}
          onChangeImageUseCase={setImageUseCase}
          onChangeVideoUseCase={setVideoUseCase}
          onChangePriority={setRankingPriority}
        />

        {/* TEXT / LLM DASHBOARD MODE */}
        {modality === "text" && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-2 transition-colors dark:border-zinc-800/90 dark:bg-[#111114]">
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => setActiveTab("recommended")}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
                    activeTab === "recommended"
                      ? "bg-zinc-900 text-white shadow-sm dark:bg-zinc-800 dark:ring-1 dark:ring-zinc-700"
                      : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                  Recommended ({filteredRecommendations.length})
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("new_releases")}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
                    activeTab === "new_releases"
                      ? "bg-zinc-900 text-white shadow-sm dark:bg-zinc-800 dark:ring-1 dark:ring-zinc-700"
                      : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                  }`}
                >
                  <Flame className="h-3.5 w-3.5 text-cyan-400" />
                  New Releases ({models.length})
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("compare")}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
                    activeTab === "compare"
                      ? "bg-zinc-900 text-white shadow-sm dark:bg-zinc-800 dark:ring-1 dark:ring-zinc-700"
                      : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                  }`}
                >
                  <Scale className="h-3.5 w-3.5 text-emerald-400" />
                  Compare ({pinnedIds.length}/3)
                </button>
              </div>

              <div className="flex items-center gap-3 px-2 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                <span className="text-emerald-700 dark:text-emerald-400">
                  {fullGpuCount} Full GPU
                </span>
                <span>·</span>
                <span className="text-amber-700 dark:text-amber-400">
                  {partialCount} Partial
                </span>
                <span>·</span>
                <span className="text-zinc-700 dark:text-zinc-300">
                  {models.length} Indexed
                </span>
              </div>
            </div>

            {activeTab === "recommended" && (
              <>
                <div className="flex flex-wrap items-center gap-2.5 lg:flex-nowrap">
                  <div className="relative min-w-[200px] flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search models (Qwen, DeepSeek, Gemma, MoE)..."
                      className="w-full rounded-lg border border-zinc-200 bg-white py-2 pr-3 pl-8 text-xs text-zinc-900 placeholder-zinc-400 outline-none transition-colors focus:border-indigo-500 dark:border-zinc-800 dark:bg-[#111114] dark:text-zinc-100 dark:placeholder-zinc-500"
                    />
                  </div>

                  <div
                    role="group"
                    aria-label="Uncensored / Abliterated filter"
                    className="flex shrink-0 items-center gap-1 rounded-lg border border-zinc-200 bg-white p-1 transition-colors dark:border-zinc-800 dark:bg-[#111114]"
                  >
                    <ShieldOff className="mx-1.5 h-3.5 w-3.5 text-fuchsia-600 dark:text-fuchsia-400" />
                    {(
                      [
                        { id: "all", label: "All" },
                        { id: "standard", label: "Standard" },
                        { id: "uncensored", label: "Uncensored / Abliterated" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`uncensored-filter-${opt.id}`}
                        onClick={() => setUncensoredFilter(opt.id)}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                          uncensoredFilter === opt.id
                            ? opt.id === "uncensored"
                              ? "bg-fuchsia-500/15 text-fuchsia-800 ring-1 ring-fuchsia-500/40 dark:bg-fuchsia-600/30 dark:text-fuchsia-200 dark:ring-fuchsia-500/50"
                              : "bg-zinc-900 text-white dark:bg-zinc-800"
                            : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <select
                    aria-label="Architecture filter"
                    value={archFilter}
                    onChange={(e) => setArchFilter(e.target.value as ArchFilter)}
                    className="shrink-0 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-800 outline-none transition-colors focus:border-indigo-500 dark:border-zinc-800 dark:bg-[#111114] dark:text-zinc-200"
                  >
                    <option value="all">All Arch</option>
                    <option value="dense">Dense Only</option>
                    <option value="moe">MoE Only</option>
                  </select>

                  <select
                    aria-label="Fit status filter"
                    value={fitFilter}
                    onChange={(e) => setFitFilter(e.target.value as FitFilter)}
                    className="shrink-0 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-800 outline-none transition-colors focus:border-indigo-500 dark:border-zinc-800 dark:bg-[#111114] dark:text-zinc-200"
                  >
                    <option value="all">All Fits</option>
                    <option value="full_gpu">Full GPU Only</option>
                    <option value="runnable">Runnable Only</option>
                  </select>
                </div>

                {pinnedIds.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-500/40 bg-indigo-50 px-4 py-2.5 text-xs dark:bg-indigo-950/25">
                    <div className="flex flex-wrap items-center gap-2 text-indigo-800 dark:text-indigo-200">
                      <Scale className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                      <span>
                        <strong>{pinnedIds.length}/3</strong> models pinned for
                        side-by-side comparison
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPinnedIds([])}
                        className="rounded-md px-2.5 py-1 text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                      >
                        Clear
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab("compare")}
                        className="rounded-md bg-indigo-600 px-3 py-1 font-medium text-white hover:bg-indigo-500"
                      >
                        Open Comparison View
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-3.5">
                  {filteredRecommendations.length === 0 ? (
                    <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center text-xs text-zinc-600 dark:border-zinc-800 dark:bg-[#111114] dark:text-zinc-400">
                      No models match the active filters. Try clearing your
                      search or resetting filters.
                    </div>
                  ) : (
                    filteredRecommendations.map((evaluated, index) => (
                      <ModelCard
                        key={evaluated.model.id}
                        evaluated={evaluated}
                        rank={index + 1}
                        backend={hardware.backend}
                        isPinned={pinnedIds.includes(evaluated.model.id)}
                        canPinMore={pinnedIds.length < 3}
                        isInstalledLocally={installedModelIds.has(
                          evaluated.model.id
                        )}
                        onTogglePin={togglePin}
                      />
                    ))
                  )}
                </div>
              </>
            )}

            {activeTab === "new_releases" && (
              <NewReleasesFeed
                evaluatedModels={evaluatedAll}
                meta={meta}
                isSyncing={isSyncing}
                pinnedIds={pinnedIds}
                installedIds={installedModelIds}
                onSync={handleRefreshModels}
                onTogglePin={togglePin}
              />
            )}

            {activeTab === "compare" && (
              <CompareView
                pinnedModels={pinnedModels}
                topSuggestions={evaluatedAll}
                onUnpin={togglePin}
                onPinTopTwo={pinTopTwo}
                onPinModel={togglePin}
              />
            )}
          </div>
        )}

        {/* IMAGE GEN / VIDEO GEN DASHBOARD MODE */}
        {modality !== "text" && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 transition-colors dark:border-zinc-800/90 dark:bg-[#111114]">
              <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                {modality === "image" ? (
                  <ImageIcon className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                ) : (
                  <Video className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                )}
                <span>
                  {modality === "image"
                    ? "Local Image Generation Models"
                    : "Local Video Generation Models"}{" "}
                  ({filteredMedia.length})
                </span>
              </div>

              <div className="flex items-center gap-3 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                <span className="text-emerald-700 dark:text-emerald-400">
                  {mediaFitsCount} Fits VRAM
                </span>
                <span>·</span>
                <span className="text-amber-700 dark:text-amber-400">
                  {mediaOffloadCount} RAM Offload
                </span>
                <span>·</span>
                <span className="text-zinc-700 dark:text-zinc-300">
                  {evaluatedMediaAll.length} Indexed
                </span>
              </div>
            </div>

            {/* Clean Single-Row Filter Bar */}
            <div className="flex flex-wrap items-center gap-2.5 lg:flex-nowrap">
              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    modality === "image"
                      ? "Search image models (FLUX.2, Qwen-Image, Chroma1, SDXL)..."
                      : "Search video models (Wan 2.2, HunyuanVideo, LTX-2.5, MiniMax)..."
                  }
                  className="w-full rounded-lg border border-zinc-200 bg-white py-2 pr-3 pl-8 text-xs text-zinc-900 placeholder-zinc-400 outline-none transition-colors focus:border-indigo-500 dark:border-zinc-800 dark:bg-[#111114] dark:text-zinc-100 dark:placeholder-zinc-500"
                />
              </div>

              <div
                role="group"
                aria-label="Uncensored filter"
                className="flex shrink-0 items-center gap-1 rounded-lg border border-zinc-200 bg-white p-1 transition-colors dark:border-zinc-800 dark:bg-[#111114]"
              >
                <ShieldOff className="mx-1.5 h-3.5 w-3.5 text-fuchsia-600 dark:text-fuchsia-400" />
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "standard", label: "Standard" },
                    { id: "uncensored", label: "Uncensored" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`uncensored-filter-${opt.id}`}
                    onClick={() => setUncensoredFilter(opt.id)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                      uncensoredFilter === opt.id
                        ? opt.id === "uncensored"
                          ? "bg-fuchsia-500/15 text-fuchsia-800 ring-1 ring-fuchsia-500/40 dark:bg-fuchsia-600/30 dark:text-fuchsia-200 dark:ring-fuchsia-500/50"
                          : "bg-zinc-900 text-white dark:bg-zinc-800"
                        : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <select
                aria-label="Fit status filter"
                value={fitFilter}
                onChange={(e) => setFitFilter(e.target.value as FitFilter)}
                className="shrink-0 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-800 outline-none transition-colors focus:border-indigo-500 dark:border-zinc-800 dark:bg-[#111114] dark:text-zinc-200"
              >
                <option value="all">All Fits</option>
                <option value="full_gpu">Fits VRAM Only</option>
                <option value="runnable">Runnable Only</option>
              </select>
            </div>

            <div className="space-y-3.5">
              {filteredMedia.length === 0 ? (
                <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center text-xs text-zinc-600 dark:border-zinc-800 dark:bg-[#111114] dark:text-zinc-400">
                  No {modality} models match the active filters. Try resetting
                  your search or fit filter.
                </div>
              ) : (
                filteredMedia.map((evaluated, index) => (
                  <MediaCard
                    key={evaluated.model.id}
                    evaluated={evaluated}
                    rank={index + 1}
                  />
                ))
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
