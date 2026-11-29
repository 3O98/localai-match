"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  ExternalLink,
  GitBranch,
  Pin,
  ShieldOff,
  Sparkles,
  XCircle,
  Zap,
} from "lucide-react";
import { BackendType, EvaluatedModel, QuantName } from "@/types/models";
import { UnifiedRunCommandBox } from "./CopyCommandButton";

interface ModelCardProps {
  evaluated: EvaluatedModel;
  rank: number;
  backend: BackendType;
  isPinned: boolean;
  canPinMore: boolean;
  isInstalledLocally?: boolean;
  onTogglePin: (modelId: string) => void;
}

const QUANT_PLAIN_LABEL: Record<QuantName, string> = {
  Q8_0: "Near-Original Quality",
  Q6_K: "Studio Quality",
  Q5_K_M: "High Precision",
  Q4_K_M: "Balanced Quality",
  IQ4_XS: "Compact 4-Bit",
  IQ3_XS: "Max Compression",
};

export function ModelCard({
  evaluated,
  rank,
  backend,
  isPinned,
  canPinMore,
  isInstalledLocally = false,
  onTogglePin,
}: ModelCardProps) {
  const {
    model,
    fit,
    matchScore,
    scoreBreakdown,
    runCommands,
    whyHeadline,
    whyReasons,
  } = evaluated;
  const [showDetails, setShowDetails] = useState(false);
  const [showQuantMatrix, setShowQuantMatrix] = useState(false);
  const [showScoreBreakdown, setShowScoreBreakdown] = useState(false);

  const isTopPick = rank === 1;
  const wordsPerSec =
    fit.estimatedTokPerSec > 0
      ? Math.max(1, Math.round(fit.estimatedTokPerSec * 0.75))
      : 0;

  const vramSubtitle =
    fit.status === "full_gpu"
      ? "Fits completely on GPU"
      : fit.status === "partial_offload"
        ? `${fit.gpuOffloadPercent}% GPU · RAM offload`
        : "Exceeds system memory";

  const fmtSigned = (n: number) => (n >= 0 ? `+${n}` : `${n}`);
  const breakdownSummary = [
    `Capability: ${scoreBreakdown.rawCapability} (${fmtSigned(scoreBreakdown.capabilityPoints)})`,
    `Quant: ${fmtSigned(scoreBreakdown.quantPoints)} (${scoreBreakdown.quantLabel})`,
    `Fit: ${fmtSigned(scoreBreakdown.fitPoints)}`,
    ...(scoreBreakdown.headroomPoints !== 0
      ? [`Headroom: ${fmtSigned(scoreBreakdown.headroomPoints)}`]
      : []),
    `Speed: ${fmtSigned(scoreBreakdown.speedPoints)}`,
    ...(scoreBreakdown.verifiedPoints !== 0
      ? [`Verified: ${fmtSigned(scoreBreakdown.verifiedPoints)}`]
      : []),
    ...(scoreBreakdown.multimodalPoints !== 0
      ? [`Multimodal: ${fmtSigned(scoreBreakdown.multimodalPoints)}`]
      : []),
  ].join(" | ");

  const statusStyles = {
    full_gpu: {
      badge:
        "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
      icon: CheckCircle2,
    },
    partial_offload: {
      badge:
        "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
      icon: AlertTriangle,
    },
    too_large: {
      badge:
        "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300",
      icon: XCircle,
    },
  }[fit.status];

  const StatusIcon = statusStyles.icon;

  const scaleMax = Math.max(fit.effectiveVramBudgetGb, fit.totalRequiredGb, 1);
  const weightsPct = Math.min(100, (fit.weightsGb / scaleMax) * 100);
  const kvPct = Math.min(100 - weightsPct, (fit.kvCacheGb / scaleMax) * 100);
  const overheadPct = Math.min(
    100 - weightsPct - kvPct,
    (fit.overheadGb / scaleMax) * 100
  );
  const vramMarkerPct = Math.min(
    100,
    (fit.effectiveVramBudgetGb / scaleMax) * 100
  );

  return (
    <article
      data-testid={`model-card-${model.id}`}
      className={`group relative flex flex-col gap-3.5 rounded-xl border p-4 transition-colors sm:p-5 ${
        isTopPick
          ? "border-indigo-500/50 bg-gradient-to-b from-indigo-50/70 to-white ring-1 ring-indigo-500/20 dark:from-indigo-950/20 dark:to-[#111114]"
          : "border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-800/90 dark:bg-[#111114] dark:hover:border-zinc-700/90"
      }`}
    >
      {/* Top Row: Rank, Title, Badges, Fit Status, Score & Pin */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex h-5 items-center rounded px-1.5 font-mono text-[11px] font-semibold ${
                isTopPick
                  ? "bg-indigo-600 text-white"
                  : "bg-zinc-200 text-zinc-700 dark:bg-zinc-800/90 dark:text-zinc-300"
              }`}
            >
              #{rank}
            </span>

            {isTopPick && (
              <span
                data-testid="best-match-badge"
                className="inline-flex items-center gap-1 rounded-full border border-indigo-400/50 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-200"
              >
                <Award className="h-3 w-3 text-indigo-600 dark:text-indigo-300" />
                Best Match for Your Rig
              </span>
            )}

            <h3 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-white">
              {model.name}
            </h3>

            {model.architecture === "moe" ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-violet-500/40 bg-violet-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-violet-700 dark:text-violet-300">
                <GitBranch className="h-3 w-3" />
                MoE {model.totalParamsB}B ({model.activeParamsB}B active)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-zinc-300 bg-zinc-100 px-2 py-0.5 font-mono text-[11px] text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
                <Cpu className="h-3 w-3 text-zinc-500 dark:text-zinc-400" />
                Dense {model.totalParamsB}B
              </span>
            )}

            {model.isUncensored && (
              <span
                data-testid="uncensored-badge"
                className="inline-flex items-center gap-1 rounded-full border border-fuchsia-500/40 bg-fuchsia-500/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-fuchsia-700 dark:text-fuchsia-300"
              >
                <ShieldOff className="h-2.5 w-2.5" />
                Uncensored / Abliterated
              </span>
            )}

            {isInstalledLocally && (
              <span
                data-testid="installed-locally-badge"
                className="inline-flex items-center gap-1 rounded-full border border-teal-500/40 bg-teal-500/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-teal-700 dark:bg-teal-500/15 dark:text-teal-300"
              >
                <CheckCircle2 className="h-2.5 w-2.5" />
                Installed Locally
              </span>
            )}

            {model.source === "hf_live" && (
              <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/40 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                <Sparkles className="h-2.5 w-2.5" />
                Live HF
              </span>
            )}
          </div>
        </div>

        {/* Right Side: Fit Status + Clickable Score Breakdown + Pin */}
        <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:justify-end">
          <span
            data-testid="fit-status-badge"
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${statusStyles.badge}`}
          >
            <StatusIcon className="h-3.5 w-3.5" />
            {fit.statusLabel}
          </span>

          <div className="group/score relative">
            <button
              type="button"
              data-testid="fit-score-badge"
              aria-expanded={showScoreBreakdown}
              onClick={() => setShowScoreBreakdown((v) => !v)}
              title={breakdownSummary}
              className="flex cursor-pointer items-center gap-1 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 font-mono text-xs font-semibold text-indigo-700 transition hover:border-indigo-500/60 hover:bg-indigo-500/20 dark:text-indigo-300"
            >
              <span>{matchScore}</span>
              <span className="text-[10px] font-normal text-indigo-600/80 dark:text-indigo-400/80">
                /100 fit
              </span>
              {showScoreBreakdown ? (
                <ChevronUp className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />
              ) : (
                <ChevronDown className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />
              )}
            </button>

            {!showScoreBreakdown && (
              <div className="pointer-events-none absolute top-full right-0 z-20 mt-1.5 hidden w-max max-w-xs rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 font-mono text-[10px] text-zinc-800 shadow-xl group-hover/score:block dark:border-zinc-700 dark:bg-zinc-950/95 dark:text-zinc-200">
                {breakdownSummary}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onTogglePin(model.id)}
            disabled={!isPinned && !canPinMore}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
              isPinned
                ? "border-indigo-500 bg-indigo-600 text-white shadow-sm"
                : canPinMore
                  ? "border-zinc-300 bg-zinc-50 text-zinc-700 hover:border-zinc-400 hover:text-zinc-950 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:text-white"
                  : "cursor-not-allowed border-zinc-200 bg-zinc-100 text-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-600"
            }`}
          >
            <Pin className="h-3.5 w-3.5" />
            {isPinned ? "Pinned" : "Pin"}
          </button>
        </div>
      </div>

      {/* Expandable Fit Score Breakdown */}
      {showScoreBreakdown && (
        <div
          data-testid="fit-score-breakdown"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-indigo-500/30 bg-indigo-50/70 px-3 py-2 font-mono text-[11px] text-zinc-800 dark:bg-indigo-950/20 dark:text-zinc-200"
        >
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold text-indigo-700 dark:text-indigo-300">
              Score Breakdown (
              {scoreBreakdown.priority === "max_intelligence"
                ? "Max Intelligence"
                : scoreBreakdown.priority === "max_speed"
                  ? "Max Speed"
                  : "Balanced"}
              ):
            </span>
            <span>
              Capability: {scoreBreakdown.rawCapability} (
              {fmtSigned(scoreBreakdown.capabilityPoints)})
            </span>
            <span className="text-zinc-400 dark:text-zinc-600">|</span>
            <span>
              Quant: {fmtSigned(scoreBreakdown.quantPoints)} (
              {scoreBreakdown.quantLabel})
            </span>
            <span className="text-zinc-400 dark:text-zinc-600">|</span>
            <span>Fit: {fmtSigned(scoreBreakdown.fitPoints)}</span>
            {scoreBreakdown.headroomPoints !== 0 && (
              <>
                <span className="text-zinc-400 dark:text-zinc-600">|</span>
                <span>
                  Headroom: {fmtSigned(scoreBreakdown.headroomPoints)}
                </span>
              </>
            )}
            <span className="text-zinc-400 dark:text-zinc-600">|</span>
            <span>Speed: {fmtSigned(scoreBreakdown.speedPoints)}</span>
            {scoreBreakdown.verifiedPoints !== 0 && (
              <>
                <span className="text-zinc-400 dark:text-zinc-600">|</span>
                <span>
                  Verified: {fmtSigned(scoreBreakdown.verifiedPoints)}
                </span>
              </>
            )}
            {scoreBreakdown.multimodalPoints !== 0 && (
              <>
                <span className="text-zinc-400 dark:text-zinc-600">|</span>
                <span>
                  Multimodal: {fmtSigned(scoreBreakdown.multimodalPoints)}
                </span>
              </>
            )}
          </div>
          <span className="font-semibold text-indigo-700 dark:text-indigo-300">
            = {scoreBreakdown.total}/100
          </span>
        </div>
      )}

      {/* 3 Clean Metric Tiles with Plain-English Subtitles */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 dark:border-zinc-800/80 dark:bg-zinc-950/70">
          <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
            Recommended Quant
          </div>
          <div
            data-testid="recommended-quant"
            className="mt-0.5 font-mono text-sm font-semibold text-zinc-900 dark:text-zinc-100"
          >
            {fit.recommendedQuant}
          </div>
          <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
            {QUANT_PLAIN_LABEL[fit.recommendedQuant]}
          </div>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 dark:border-zinc-800/80 dark:bg-zinc-950/70">
          <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
            VRAM Used
          </div>
          <div className="mt-0.5 font-mono text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {fit.totalRequiredGb} GB{" "}
            <span className="text-xs font-normal text-zinc-500">
              / {fit.effectiveVramBudgetGb}G
            </span>
          </div>
          <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
            {vramSubtitle}
          </div>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 dark:border-zinc-800/80 dark:bg-zinc-950/70">
          <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
            Est. Speed
          </div>
          <div className="mt-0.5 flex items-center gap-1 font-mono text-sm font-semibold text-cyan-700 dark:text-cyan-300">
            <Zap className="h-3.5 w-3.5" />
            {fit.estimatedTokPerSec > 0
              ? `~${fit.estimatedTokPerSec} tok/s`
              : "N/A"}
          </div>
          <div
            data-testid="words-per-sec-subtitle"
            className="text-[11px] text-zinc-500 dark:text-zinc-400"
          >
            {wordsPerSec > 0 ? `~${wordsPerSec} words/sec` : "Won't fit in RAM"}
          </div>
        </div>
      </div>

      {/* Single-Sentence Plain-English Takeaway */}
      <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
        {whyHeadline}
      </p>

      {/* Unified Run Command Box */}
      <UnifiedRunCommandBox
        runCommands={runCommands}
        preferredBackend={backend}
      />

      {/* Footer Strip + Expandable Deep Dive Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 pt-2.5 text-xs dark:border-zinc-800/70">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-zinc-500 dark:text-zinc-400">
          <span>{model.provider}</span>
          <span>·</span>
          <span className="font-mono">{model.license}</span>
          <span>·</span>
          <span className="font-mono">
            {(model.contextWindow / 1000).toFixed(0)}K max ctx
          </span>
          {model.thinkingToggleable && (
            <>
              <span>·</span>
              <span className="text-indigo-600 dark:text-indigo-300">
                Thinking Toggle
              </span>
            </>
          )}
          <span>·</span>
          <a
            href={`https://huggingface.co/${model.hfRepoId}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-zinc-500 hover:text-indigo-600 dark:text-zinc-400 dark:hover:text-indigo-300"
          >
            <span>HF Repo</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        <button
          type="button"
          data-testid="details-benchmarks-toggle"
          aria-expanded={showDetails}
          onClick={() => setShowDetails((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-medium text-zinc-700 transition hover:border-zinc-300 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-600 dark:hover:text-white"
        >
          <span>Details &amp; Benchmarks</span>
          {showDetails ? (
            <ChevronUp className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
          )}
        </button>
      </div>

      {/* Expandable Deep Dive Drawer */}
      {showDetails && (
        <div
          data-testid="card-details-drawer"
          className="space-y-4 border-t border-zinc-200 pt-3.5 dark:border-zinc-800/80"
        >
          {/* Segmented VRAM Breakdown Bar */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
              <div className="flex flex-wrap items-center gap-3 font-mono">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-indigo-500" />
                  Weights: {fit.weightsGb} GB
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-cyan-500 dark:bg-cyan-400" />
                  KV ({(fit.effectiveContextUsed / 1000).toFixed(0)}K):{" "}
                  {fit.kvCacheGb} GB
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-zinc-400 dark:bg-zinc-500" />
                  Runtime: {fit.overheadGb} GB
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowQuantMatrix((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300"
              >
                <span>
                  {showQuantMatrix ? "Hide" : "Inspect"} Quant Matrix
                </span>
                {showQuantMatrix ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-zinc-200 ring-1 ring-zinc-300 dark:bg-zinc-900 dark:ring-zinc-800">
              <div className="flex h-full w-full">
                <div
                  style={{ width: `${weightsPct}%` }}
                  className="h-full bg-indigo-500 transition-all duration-300"
                />
                <div
                  style={{ width: `${kvPct}%` }}
                  className="h-full bg-cyan-500 transition-all duration-300 dark:bg-cyan-400"
                />
                <div
                  style={{ width: `${overheadPct}%` }}
                  className="h-full bg-zinc-400 transition-all duration-300 dark:bg-zinc-500"
                />
              </div>
              <div
                title={`Usable GPU Budget: ${fit.effectiveVramBudgetGb} GB`}
                style={{ left: `${vramMarkerPct}%` }}
                className="absolute top-0 bottom-0 w-0.5 bg-zinc-900/80 dark:bg-white/80"
              />
            </div>
          </div>

          {showQuantMatrix && (
            <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950/90">
              <p className="mb-2 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                {fit.mathExplanation}
              </p>
              <table className="w-full text-left font-mono text-[11px]">
                <thead>
                  <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
                    <th className="py-1.5 pr-3">Quant</th>
                    <th className="py-1.5 pr-3">Weights</th>
                    <th className="py-1.5 pr-3">KV + Runtime</th>
                    <th className="py-1.5 pr-3">Total GB</th>
                    <th className="py-1.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/60">
                  {fit.quantBreakdown.map((q) => {
                    const isSelected = q.quant === fit.recommendedQuant;
                    return (
                      <tr
                        key={q.quant}
                        className={
                          isSelected
                            ? "bg-indigo-500/10 text-zinc-900 dark:text-zinc-100"
                            : "text-zinc-600 dark:text-zinc-400"
                        }
                      >
                        <td className="py-1.5 pr-3 font-semibold">
                          {q.quant}{" "}
                          {isSelected && (
                            <span className="ml-1 rounded bg-indigo-500/20 px-1 py-0.5 text-[9px] text-indigo-700 dark:text-indigo-300">
                              PICKED
                            </span>
                          )}
                        </td>
                        <td className="py-1.5 pr-3">{q.weightsGb} GB</td>
                        <td className="py-1.5 pr-3">
                          {(q.kvCacheGb + q.overheadGb).toFixed(2)} GB
                        </td>
                        <td className="py-1.5 pr-3 font-medium">
                          {q.totalMemoryGb} GB
                        </td>
                        <td className="py-1.5">
                          {q.fitsVram ? (
                            <span className="text-emerald-600 dark:text-emerald-400">
                              Full GPU
                            </span>
                          ) : q.fitsTotalMemory ? (
                            <span className="text-amber-600 dark:text-amber-400">
                              CPU Offload
                            </span>
                          ) : (
                            <span className="text-rose-600 dark:text-rose-400">
                              Exceeds RAM
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Bulleted "Why this fits" + Benchmarks + Trade-offs */}
          <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 dark:border-zinc-800/80 dark:bg-zinc-950/75">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                Why this fits your rig
              </span>
              <div className="flex items-center gap-2 font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
                <span>Code {model.benchmarks.coding}</span>
                <span>·</span>
                <span>Reason {model.benchmarks.reasoning}</span>
                <span>·</span>
                <span>Gen {model.benchmarks.general}</span>
                {model.benchmarks.multimodal > 0 && (
                  <>
                    <span>·</span>
                    <span>MM {model.benchmarks.multimodal}</span>
                  </>
                )}
              </div>
            </div>

            <ul className="space-y-1 text-xs text-zinc-600 dark:text-zinc-400">
              {whyReasons.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-indigo-500 dark:bg-indigo-400" />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>

            <div className="mt-3 grid gap-2.5 border-t border-zinc-200 pt-3 sm:grid-cols-2 dark:border-zinc-800/80">
              <div className="space-y-1">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Best For
                </div>
                {model.tradeoffs.bestFor.map((item, idx) => (
                  <p
                    key={idx}
                    className="text-[11px] leading-relaxed text-zinc-700 dark:text-zinc-300"
                  >
                    + {item}
                  </p>
                ))}
              </div>
              <div className="space-y-1">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  Loses When
                </div>
                {model.tradeoffs.losesWhen.map((item, idx) => (
                  <p
                    key={idx}
                    className="text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400"
                  >
                    − {item}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
