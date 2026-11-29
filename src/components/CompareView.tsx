"use client";

import {
  CheckCircle2,
  GitBranch,
  PinOff,
  Plus,
  Scale,
  Zap,
} from "lucide-react";
import { EvaluatedModel } from "@/types/models";
import { CopyCommandButton } from "./CopyCommandButton";

interface CompareViewProps {
  pinnedModels: EvaluatedModel[];
  topSuggestions: EvaluatedModel[];
  onUnpin: (modelId: string) => void;
  onPinTopTwo: () => void;
  onPinModel: (modelId: string) => void;
}

function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between font-mono text-[11px]">
        <span className="text-zinc-500 dark:text-zinc-400">{label}</span>
        <span className="font-semibold text-zinc-800 dark:text-zinc-200">
          {value}/100
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
        <div
          style={{ width: `${value}%` }}
          className="h-full rounded-full bg-indigo-500"
        />
      </div>
    </div>
  );
}

export function CompareView({
  pinnedModels,
  topSuggestions,
  onUnpin,
  onPinTopTwo,
  onPinModel,
}: CompareViewProps) {
  if (pinnedModels.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center transition-colors dark:border-zinc-800 dark:bg-[#111114]">
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-indigo-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-indigo-400">
          <Scale className="h-5 w-5" />
        </div>
        <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
          Pin up to 3 models to compare side-by-side
        </h3>
        <p className="mt-1 max-w-md text-xs text-zinc-600 dark:text-zinc-400">
          Click <strong className="text-zinc-900 dark:text-zinc-200">Pin</strong>{" "}
          on any model card in Recommended or New Releases, or auto-pin the top
          matches for your current rig.
        </p>
        {topSuggestions.length >= 2 && (
          <button
            type="button"
            onClick={onPinTopTwo}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-indigo-500"
          >
            <Plus className="h-3.5 w-3.5" />
            Compare Top 2 Matches for My Rig
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3 transition-colors dark:border-zinc-800/80 dark:bg-[#111114]">
        <div className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300">
          <Scale className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <span>
            Comparing <strong>{pinnedModels.length}</strong> of 3 pinned
            models against your active hardware profile
          </span>
        </div>
        {pinnedModels.length < 3 && topSuggestions.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-zinc-500">Quick add:</span>
            {topSuggestions
              .filter(
                (s) => !pinnedModels.some((p) => p.model.id === s.model.id)
              )
              .slice(0, 2)
              .map((s) => (
                <button
                  key={s.model.id}
                  type="button"
                  onClick={() => onPinModel(s.model.id)}
                  className="inline-flex items-center gap-1 rounded-md border border-zinc-300 bg-zinc-50 px-2 py-1 text-[11px] text-zinc-800 hover:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                >
                  <Plus className="h-3 w-3" />
                  {s.model.name}
                </button>
              ))}
          </div>
        )}
      </div>

      {/* Side-by-side grid */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {pinnedModels.map(({ model, fit, matchScore, runCommands }) => (
          <div
            key={model.id}
            data-testid={`compare-col-${model.id}`}
            className="flex flex-col justify-between gap-4 rounded-xl border border-zinc-200 bg-white p-5 transition-colors dark:border-zinc-800 dark:bg-[#111114]"
          >
            <div className="space-y-4">
              {/* Header */}
              <div className="flex items-start justify-between gap-2 border-b border-zinc-200 pb-3 dark:border-zinc-800/80">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                    {model.name}
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {model.provider}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onUnpin(model.id)}
                  aria-label={`Unpin ${model.name}`}
                  className="rounded-md border border-zinc-200 bg-zinc-50 p-1.5 text-zinc-500 hover:border-rose-500/40 hover:text-rose-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:text-rose-300"
                >
                  <PinOff className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Specs table */}
              <dl className="space-y-2 font-mono text-xs">
                <div className="flex items-center justify-between">
                  <dt className="text-zinc-500">Match Score</dt>
                  <dd className="font-semibold text-indigo-700 dark:text-indigo-300">
                    {matchScore}/100
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-zinc-500">Architecture</dt>
                  <dd className="flex items-center gap-1 text-zinc-800 dark:text-zinc-200">
                    {model.architecture === "moe" && (
                      <GitBranch className="h-3 w-3 text-violet-600 dark:text-violet-400" />
                    )}
                    {model.architecture === "moe" ? "MoE" : "Dense"}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-zinc-500">Parameters (Total / Active)</dt>
                  <dd className="text-zinc-800 dark:text-zinc-200">
                    {model.totalParamsB}B / {model.activeParamsB}B
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-zinc-500">Fit Status</dt>
                  <dd
                    className={
                      fit.status === "full_gpu"
                        ? "text-emerald-700 dark:text-emerald-400"
                        : fit.status === "partial_offload"
                          ? "text-amber-700 dark:text-amber-400"
                          : "text-rose-700 dark:text-rose-400"
                    }
                  >
                    {fit.statusLabel}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-zinc-500">Recommended Quant</dt>
                  <dd className="rounded bg-zinc-100 px-1.5 py-0.5 font-semibold text-zinc-900 dark:bg-zinc-900 dark:text-white">
                    {fit.recommendedQuant}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <dt className="shrink-0 text-zinc-500">Est. VRAM / Memory</dt>
                  <dd className="text-right text-zinc-800 dark:text-zinc-200">
                    {fit.totalRequiredGb} GB ({fit.weightsGb}G +{" "}
                    {fit.kvCacheGb}G KV)
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-zinc-500">Est. Speed</dt>
                  <dd className="flex items-center gap-1 text-cyan-700 dark:text-cyan-300">
                    <Zap className="h-3 w-3" />
                    {fit.estimatedTokPerSec > 0
                      ? `~${fit.estimatedTokPerSec} tok/s`
                      : "Too Large"}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-zinc-500">Context Window</dt>
                  <dd className="text-zinc-800 dark:text-zinc-200">
                    {(model.contextWindow / 1000).toFixed(0)}K tokens
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-zinc-500">License</dt>
                  <dd className="text-zinc-800 dark:text-zinc-200">
                    {model.license}
                  </dd>
                </div>
              </dl>

              {/* Benchmarks */}
              <div className="space-y-2 border-t border-zinc-200 pt-3 dark:border-zinc-800/80">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Capability Scores
                </div>
                <ScoreBar label="Coding" value={model.benchmarks.coding} />
                <ScoreBar label="Reasoning" value={model.benchmarks.reasoning} />
                <ScoreBar label="General" value={model.benchmarks.general} />
                <ScoreBar
                  label="Multimodal"
                  value={model.benchmarks.multimodal}
                />
              </div>

              {/* Best for */}
              <div className="space-y-1 border-t border-zinc-200 pt-3 dark:border-zinc-800/80">
                <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3 w-3" />
                  Key Advantage
                </div>
                <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                  {model.tradeoffs.summary}
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <CopyCommandButton label="Ollama" command={runCommands.ollama} />
              <CopyCommandButton
                label="llama.cpp"
                command={runCommands.llamaCpp}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
