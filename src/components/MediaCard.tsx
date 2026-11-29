"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Film,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  ShieldOff,
  Terminal,
  Volume2,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import { EvaluatedMediaModel, MediaPrecision } from "@/types/models";

interface MediaCardProps {
  evaluated: EvaluatedMediaModel;
  rank: number;
}

const PRECISION_PLAIN_LABEL: Record<MediaPrecision, string> = {
  BF16: "Full Precision Quality",
  FP16: "Full Precision Quality",
  FP8: "High Quality · Half VRAM",
  INT8: "High Quality · 8-Bit",
  NVFP4: "Ultra-Compact CUDA 4-Bit",
  "GGUF Q8_0": "Near-Lossless GGUF",
  "GGUF Q4_K_M": "Compact 4-Bit GGUF",
  SDNQ: "SD.Next Quantized",
};

export function MediaCard({ evaluated, rank }: MediaCardProps) {
  const {
    model,
    status,
    statusLabel,
    recommendedPrecision,
    vramUsedGb,
    ramOffloadGb,
    effectiveVramBudgetGb,
    estimatedTimeLabel,
    estimatedTimePlain,
    vendorBadge,
    vendorCompatible,
    matchScore,
    scoreBreakdown,
    whyHeadline,
    whyReasons,
    appTabs,
    quickstartSteps,
  } = evaluated;

  const [showDetails, setShowDetails] = useState(false);
  const [showScoreBreakdown, setShowScoreBreakdown] = useState(false);
  const [activeTabId, setActiveTabId] = useState(appTabs[0]?.id ?? "");
  const [copied, setCopied] = useState(false);
  const [showQuickstart, setShowQuickstart] = useState(false);

  // Sync active tab when GPU vendor switches
  useEffect(() => {
    if (!appTabs.some((t) => t.id === activeTabId)) {
      setActiveTabId(appTabs[0]?.id ?? "");
    }
  }, [appTabs, activeTabId]);

  const activeTab = appTabs.find((t) => t.id === activeTabId) ?? appTabs[0];
  const isTopPick = rank === 1;

  const fmtSigned = (n: number) => (n >= 0 ? `+${n}` : `${n}`);
  const breakdownSummary = [
    `Capability: ${scoreBreakdown.rawCapability} (${fmtSigned(scoreBreakdown.capabilityPoints)})`,
    `Precision: ${fmtSigned(scoreBreakdown.precisionPoints)} (${scoreBreakdown.precisionLabel})`,
    `Fit: ${fmtSigned(scoreBreakdown.fitPoints)}`,
    `Speed: ${fmtSigned(scoreBreakdown.speedPoints)}`,
    `Vendor: ${fmtSigned(scoreBreakdown.vendorPoints)}`,
  ].join(" | ");

  const statusStyles = {
    fits_vram: {
      badge:
        "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
      icon: CheckCircle2,
    },
    tight_fit: {
      badge:
        "border-cyan-500/40 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300",
      icon: CheckCircle2,
    },
    ram_offload: {
      badge:
        "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
      icon: AlertTriangle,
    },
    too_heavy: {
      badge:
        "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300",
      icon: XCircle,
    },
  }[status];

  const StatusIcon = statusStyles.icon;

  const memorySubtitle =
    status === "fits_vram" || status === "tight_fit"
      ? "Fits on GPU"
      : status === "ram_offload"
        ? "Uses System RAM Offload"
        : "Exceeds practical budget";

  const scaleMax = Math.max(
    effectiveVramBudgetGb,
    vramUsedGb + ramOffloadGb,
    1
  );
  const vramBarPct = Math.min(100, (vramUsedGb / scaleMax) * 100);
  const ramBarPct = Math.min(100 - vramBarPct, (ramOffloadGb / scaleMax) * 100);
  const budgetMarkerPct = Math.min(
    100,
    (effectiveVramBudgetGb / scaleMax) * 100
  );

  async function handleCopy() {
    if (!activeTab) return;
    try {
      await navigator.clipboard.writeText(activeTab.command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = activeTab.command;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <>
      <article
        data-testid={`media-card-${model.id}`}
        className={`group relative flex flex-col gap-3.5 rounded-xl border p-4 transition-colors sm:p-5 ${
          isTopPick
            ? "border-indigo-500/50 bg-gradient-to-b from-indigo-50/70 to-white ring-1 ring-indigo-500/20 dark:from-indigo-950/20 dark:to-[#111114]"
            : "border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-800/90 dark:bg-[#111114] dark:hover:border-zinc-700/90"
        }`}
      >
        {/* Top Row: Rank, Title, Badges, Vendor Compatibility & Fit Score */}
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

              <span className="inline-flex items-center gap-1 rounded-full border border-zinc-300 bg-zinc-100 px-2 py-0.5 font-mono text-[11px] text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
                {model.modality === "video" ? (
                  <Film className="h-3 w-3 text-zinc-500 dark:text-zinc-400" />
                ) : (
                  <ImageIcon className="h-3 w-3 text-zinc-500 dark:text-zinc-400" />
                )}
                {model.archLabel}
              </span>

              {model.specs.hasAudio && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                  <Volume2 className="h-2.5 w-2.5" />
                  Synced Audio
                </span>
              )}

              {model.isUncensored && (
                <span
                  data-testid="uncensored-badge"
                  className="inline-flex items-center gap-1 rounded-full border border-fuchsia-500/40 bg-fuchsia-500/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-fuchsia-700 dark:text-fuchsia-300"
                >
                  <ShieldOff className="h-2.5 w-2.5" />
                  Uncensored
                </span>
              )}
            </div>
          </div>

          {/* Right Side: Vendor Badge + Fit Status + Score Breakdown */}
          <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:justify-end">
            <span
              data-testid="vendor-compat-badge"
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                vendorCompatible
                  ? "border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-300"
                  : "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
              }`}
            >
              <Layers className="h-3 w-3" />
              {vendorBadge}
            </span>

            <span
              data-testid="fit-status-badge"
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${statusStyles.badge}`}
            >
              <StatusIcon className="h-3.5 w-3.5" />
              {statusLabel}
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
                Score Breakdown:
              </span>
              <span>
                Capability: {scoreBreakdown.rawCapability} (
                {fmtSigned(scoreBreakdown.capabilityPoints)})
              </span>
              <span className="text-zinc-400 dark:text-zinc-600">|</span>
              <span>
                Precision: {fmtSigned(scoreBreakdown.precisionPoints)} (
                {scoreBreakdown.precisionLabel})
              </span>
              <span className="text-zinc-400 dark:text-zinc-600">|</span>
              <span>Fit: {fmtSigned(scoreBreakdown.fitPoints)}</span>
              <span className="text-zinc-400 dark:text-zinc-600">|</span>
              <span>Speed: {fmtSigned(scoreBreakdown.speedPoints)}</span>
              <span className="text-zinc-400 dark:text-zinc-600">|</span>
              <span>Vendor: {fmtSigned(scoreBreakdown.vendorPoints)}</span>
            </div>
            <span className="font-semibold text-indigo-700 dark:text-indigo-300">
              = {scoreBreakdown.total}/100
            </span>
          </div>
        )}

        {/* 3 Clean Metric Tiles */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 dark:border-zinc-800/80 dark:bg-zinc-950/70">
            <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
              Recommended Precision
            </div>
            <div
              data-testid="recommended-precision"
              className="mt-0.5 font-mono text-sm font-semibold text-zinc-900 dark:text-zinc-100"
            >
              {recommendedPrecision}
            </div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {PRECISION_PLAIN_LABEL[recommendedPrecision]}
            </div>
          </div>

          <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 dark:border-zinc-800/80 dark:bg-zinc-950/70">
            <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
              VRAM + RAM Offload
            </div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {vramUsedGb} GB{" "}
              {ramOffloadGb > 0 ? (
                <span className="text-xs font-normal text-amber-700 dark:text-amber-300">
                  + {ramOffloadGb}G RAM
                </span>
              ) : (
                <span className="text-xs font-normal text-zinc-500">
                  / {effectiveVramBudgetGb}G
                </span>
              )}
            </div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {memorySubtitle}
            </div>
          </div>

          <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 dark:border-zinc-800/80 dark:bg-zinc-950/70">
            <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
              Est. Render Time
            </div>
            <div
              data-testid="media-render-time"
              className="mt-0.5 flex items-center gap-1 font-mono text-sm font-semibold text-cyan-700 dark:text-cyan-300"
            >
              <Zap className="h-3.5 w-3.5" />
              {estimatedTimeLabel}
            </div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {estimatedTimePlain}
            </div>
          </div>
        </div>

        {/* Single-Sentence Takeaway */}
        <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
          {whyHeadline}
        </p>

        {/* Vendor-Tailored Recommended App & Setup Box */}
        <div
          data-testid="media-app-box"
          className="flex flex-col gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 transition-colors sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800/90 dark:bg-zinc-950/90"
        >
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <div
              role="tablist"
              aria-label="Recommended app runtime"
              className="flex shrink-0 items-center gap-0.5 rounded-md border border-zinc-200 bg-white p-0.5 font-sans text-[11px] dark:border-zinc-800 dark:bg-zinc-900"
            >
              {appTabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab?.id === t.id}
                  onClick={() => setActiveTabId(t.id)}
                  className={`rounded px-2 py-0.5 font-medium transition ${
                    activeTab?.id === t.id
                      ? "bg-zinc-900 text-white shadow-sm dark:bg-zinc-800"
                      : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <Terminal className="hidden h-3.5 w-3.5 shrink-0 text-zinc-400 sm:block dark:text-zinc-500" />
            <code
              data-testid="active-media-command"
              className="truncate font-mono text-[11px] text-zinc-900 dark:text-zinc-200"
              title={activeTab?.command}
            >
              {activeTab?.command}
            </code>
          </div>

          <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end">
            <button
              type="button"
              data-testid="media-how-to-run-btn"
              onClick={() => setShowQuickstart(true)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 transition hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300"
            >
              <HelpCircle className="h-3 w-3" />
              <span>How do I run this?</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy setup command"
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-700 transition hover:border-zinc-400 hover:bg-zinc-100 hover:text-zinc-950 dark:border-zinc-700/80 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-white"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-emerald-600 dark:text-emerald-400">
                    Copied
                  </span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3 text-zinc-500 dark:text-zinc-400" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Footer Strip + Expandable Deep Dive Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 pt-2.5 text-xs dark:border-zinc-800/70">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-zinc-500 dark:text-zinc-400">
            <span>{model.provider}</span>
            <span>·</span>
            <span className="font-mono">{model.license}</span>
            <span>·</span>
            <span className="font-mono">
              {model.specs.defaultRes} (max {model.specs.maxRes}
              {model.specs.maxFps ? ` @ ${model.specs.maxFps}fps` : ""})
            </span>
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
            {/* Memory Bar */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-indigo-500" />
                    GPU VRAM: {vramUsedGb} GB
                  </span>
                  {ramOffloadGb > 0 && (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-amber-500" />
                      System RAM Offload: {ramOffloadGb} GB
                    </span>
                  )}
                </div>
                <span>Usable GPU Budget: {effectiveVramBudgetGb} GB</span>
              </div>

              <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-zinc-200 ring-1 ring-zinc-300 dark:bg-zinc-900 dark:ring-zinc-800">
                <div className="flex h-full w-full">
                  <div
                    style={{ width: `${vramBarPct}%` }}
                    className="h-full bg-indigo-500 transition-all duration-300"
                  />
                  <div
                    style={{ width: `${ramBarPct}%` }}
                    className="h-full bg-amber-500 transition-all duration-300"
                  />
                </div>
                <div
                  title={`Usable GPU Budget: ${effectiveVramBudgetGb} GB`}
                  style={{ left: `${budgetMarkerPct}%` }}
                  className="absolute top-0 bottom-0 w-0.5 bg-zinc-900/80 dark:bg-white/80"
                />
              </div>
            </div>

            {/* Why this fits + Specs + Trade-offs */}
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 dark:border-zinc-800/80 dark:bg-zinc-950/75">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                  Why this fits your rig
                </span>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
                  <span>Quality {model.benchmarks.quality}</span>
                  <span>·</span>
                  <span>Speed {model.benchmarks.speedTier}</span>
                  {model.modality === "video" && (
                    <>
                      <span>·</span>
                      <span>
                        {model.specs.supportsT2v ? "T2V " : ""}
                        {model.specs.supportsI2v ? "I2V" : ""}
                      </span>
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

      {/* Vendor-Tailored Quickstart Modal */}
      {showQuickstart && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={quickstartSteps.title}
          data-testid="media-quickstart-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setShowQuickstart(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-[#111114]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-zinc-200 pb-3.5 dark:border-zinc-800">
              <div>
                <h3 className="text-base font-semibold text-zinc-900 dark:text-white">
                  {quickstartSteps.title}
                </h3>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  Recommended apps: {quickstartSteps.appSummary}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowQuickstart(false)}
                aria-label="Close modal"
                className="rounded-lg border border-zinc-200 bg-zinc-50 p-1.5 text-zinc-500 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <ol className="mt-4 space-y-3 text-xs text-zinc-700 dark:text-zinc-300">
              {quickstartSteps.steps.map((step, idx) => (
                <li
                  key={idx}
                  className="flex gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950/70"
                >
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 font-mono text-[11px] font-bold text-white">
                    {idx + 1}
                  </span>
                  <div>
                    <div className="font-semibold text-zinc-900 dark:text-white">
                      {step.title}
                    </div>
                    <p className="mt-0.5 text-zinc-600 dark:text-zinc-400">
                      {step.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-4 flex items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-[11px] dark:border-zinc-800 dark:bg-zinc-950">
              <code className="truncate text-zinc-800 dark:text-zinc-200">
                {activeTab?.command}
              </code>
              <button
                type="button"
                onClick={handleCopy}
                className="shrink-0 rounded bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-white dark:bg-zinc-800"
              >
                {copied ? "Copied" : "Copy"}
              </button>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setShowQuickstart(false)}
                className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-500"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
