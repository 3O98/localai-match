"use client";

import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Download,
  Heart,
  Pin,
  RefreshCw,
  ShieldOff,
  Sparkles,
} from "lucide-react";
import { EvaluatedModel, SyncMetadata } from "@/types/models";
import { CopyCommandButton } from "./CopyCommandButton";

interface NewReleasesFeedProps {
  evaluatedModels: EvaluatedModel[];
  meta: SyncMetadata;
  isSyncing: boolean;
  pinnedIds: string[];
  installedIds?: Set<string>;
  onSync: () => void;
  onTogglePin: (modelId: string) => void;
}

export function NewReleasesFeed({
  evaluatedModels,
  meta,
  isSyncing,
  pinnedIds,
  installedIds,
  onSync,
  onTogglePin,
}: NewReleasesFeedProps) {
  const sortedReleases = [...evaluatedModels].sort((a, b) => {
    const aLive = a.model.source === "hf_live" ? 1 : 0;
    const bLive = b.model.source === "hf_live" ? 1 : 0;
    if (aLive !== bLive) return bLive - aLive;
    return b.model.releaseDate.localeCompare(a.model.releaseDate);
  });

  const liveCount = evaluatedModels.filter(
    (e) => e.model.source === "hf_live"
  ).length;

  return (
    <div className="space-y-4">
      {/* Feed Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-4 transition-colors dark:border-zinc-800/90 dark:bg-[#111114]">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              New Releases &amp; Hugging Face GGUF Radar
            </h3>
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            {liveCount > 0
              ? `Showing ${liveCount} live Hugging Face GGUF releases merged with recent open-weight flagships, evaluated live for your hardware.`
              : "Click Refresh Models to fetch newly dropped trending GGUF models directly from the Hugging Face API."}
          </p>
        </div>

        <button
          type="button"
          onClick={onSync}
          disabled={isSyncing}
          className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3.5 py-2 text-xs font-medium text-cyan-800 transition hover:bg-cyan-500/20 disabled:opacity-60 dark:text-cyan-200"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin" : ""}`}
          />
          {isSyncing ? "Syncing Hugging Face..." : "Sync Live Releases"}
        </button>
      </div>

      {meta.error && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200">
          Live Hugging Face sync note: {meta.error}. Displaying cached / curated
          models.
        </div>
      )}

      {/* Release Cards */}
      <div className="grid gap-3 md:grid-cols-2">
        {sortedReleases.map(({ model, fit, runCommands }) => {
          const isPinned = pinnedIds.includes(model.id);
          const canPin = pinnedIds.length < 3;
          const isInstalled = installedIds?.has(model.id) ?? false;

          const statusColor =
            fit.status === "full_gpu"
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : fit.status === "partial_offload"
                ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                : "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300";

          return (
            <div
              key={model.id}
              data-testid={`release-card-${model.id}`}
              className="flex flex-col justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-4 transition-colors hover:border-zinc-300 dark:border-zinc-800/90 dark:bg-[#111114] dark:hover:border-zinc-700"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {model.source === "hf_live" ? (
                        <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-700 dark:text-cyan-300">
                          HF LIVE
                        </span>
                      ) : model.source === "merged" ? (
                        <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">
                          VERIFIED + LIVE
                        </span>
                      ) : (
                        <span className="rounded bg-zinc-200 px-1.5 py-0.5 font-mono text-[10px] text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400">
                          CURATED
                        </span>
                      )}
                      <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                        {model.totalParamsB}B{" "}
                        {model.architecture === "moe"
                          ? `(${model.activeParamsB}B active MoE)`
                          : "Dense"}
                      </span>
                      {model.isUncensored && (
                        <span className="inline-flex items-center gap-1 rounded bg-fuchsia-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-fuchsia-700 dark:text-fuchsia-300">
                          <ShieldOff className="h-2.5 w-2.5" />
                          Uncensored / Abliterated
                        </span>
                      )}
                      {isInstalled && (
                        <span className="inline-flex items-center gap-1 rounded bg-teal-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-teal-700 dark:text-teal-300">
                          <CheckCircle2 className="h-2.5 w-2.5" />
                          Installed Locally
                        </span>
                      )}
                    </div>
                    <h4 className="truncate text-sm font-semibold text-zinc-900 dark:text-white">
                      {model.name}
                    </h4>
                  </div>

                  <button
                    type="button"
                    onClick={() => onTogglePin(model.id)}
                    disabled={!isPinned && !canPin}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                      isPinned
                        ? "border-indigo-500 bg-indigo-600 text-white"
                        : canPin
                          ? "border-zinc-300 bg-zinc-50 text-zinc-700 hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-500"
                          : "cursor-not-allowed border-zinc-200 bg-zinc-100 text-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-600"
                    }`}
                  >
                    <Pin className="h-3 w-3" />
                    {isPinned ? "Pinned" : "Pin"}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-zinc-400 dark:text-zinc-500" />
                    {model.releaseDate}
                  </span>
                  {typeof model.downloads === "number" && (
                    <span className="inline-flex items-center gap-1 text-zinc-700 dark:text-zinc-300">
                      <Download className="h-3 w-3 text-zinc-400 dark:text-zinc-500" />
                      {model.downloads.toLocaleString()}
                    </span>
                  )}
                  {typeof model.likes === "number" && (
                    <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-300/90">
                      <Heart className="h-3 w-3" />
                      {model.likes.toLocaleString()}
                    </span>
                  )}
                  <a
                    href={`https://huggingface.co/${model.hfRepoId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-0.5 text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300"
                  >
                    <span>{model.hfRepoId}</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${statusColor}`}
                  >
                    {fit.statusLabel}
                  </span>
                  <span className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[11px] text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200">
                    {fit.recommendedQuant} · {fit.totalRequiredGb} GB
                  </span>
                  {fit.estimatedTokPerSec > 0 && (
                    <span className="font-mono text-[11px] text-cyan-700 dark:text-cyan-300">
                      ~{fit.estimatedTokPerSec} tok/s
                    </span>
                  )}
                </div>

                <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {model.tradeoffs.summary}
                </p>
              </div>

              <CopyCommandButton
                label="llama.cpp"
                command={runCommands.llamaCpp}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
