"use client";

import { useState } from "react";
import {
  Brain,
  ChevronDown,
  ChevronUp,
  Code2,
  Cpu,
  Eye,
  HardDrive,
  Layers,
  MessageSquare,
  Monitor,
  Server,
  SlidersHorizontal,
  Zap,
} from "lucide-react";
import {
  AcceleratorType,
  BackendType,
  ContextLengthOption,
  HardwareProfile,
  RankingPriority,
  UseCaseKey,
} from "@/types/models";
import { HARDWARE_PRESETS, getMemoryBudgets } from "@/lib/vram-engine";

interface QuickSetupBarProps {
  hardware: HardwareProfile;
  useCase: UseCaseKey;
  rankingPriority: RankingPriority;
  onChangeHardware: (next: HardwareProfile) => void;
  onChangeUseCase: (next: UseCaseKey) => void;
  onChangePriority: (next: RankingPriority) => void;
}

const USE_CASES: Array<{
  id: UseCaseKey;
  label: string;
  icon: typeof Code2;
}> = [
  { id: "coding", label: "Coding", icon: Code2 },
  { id: "reasoning", label: "Reasoning", icon: Brain },
  { id: "general", label: "General Chat", icon: MessageSquare },
  { id: "multimodal", label: "Vision", icon: Eye },
  { id: "fast", label: "Fast / Lightweight", icon: Zap },
];

const PRIORITIES: Array<{
  id: RankingPriority;
  label: string;
  hint: string;
}> = [
  {
    id: "balanced",
    label: "Balanced",
    hint: "Even balance with Coding/Reasoning capability edge",
  },
  {
    id: "max_intelligence",
    label: "Max Intelligence",
    hint: "70% capability · 20% quant · 10% speed",
  },
  {
    id: "max_speed",
    label: "Max Speed",
    hint: "Prioritizes tok/s & full GPU VRAM headroom",
  },
];

const ACCELERATORS: Array<{
  id: AcceleratorType;
  label: string;
  short: string;
}> = [
  { id: "nvidia_cuda", label: "NVIDIA CUDA", short: "NVIDIA" },
  { id: "amd_rocm", label: "AMD ROCm / Vulkan", short: "AMD" },
  { id: "apple_silicon", label: "Apple Silicon (Unified)", short: "Apple M" },
];

const BACKENDS: Array<{ id: BackendType; label: string }> = [
  { id: "ollama", label: "Ollama" },
  { id: "llama_cpp", label: "llama.cpp" },
  { id: "lm_studio", label: "LM Studio" },
  { id: "vllm", label: "vLLM" },
];

const CONTEXT_OPTIONS: Array<{ value: ContextLengthOption; label: string }> = [
  { value: 8192, label: "8K" },
  { value: 16384, label: "16K" },
  { value: 32768, label: "32K" },
  { value: 131072, label: "128K" },
];

const DISCRETE_VRAM_STEPS = [4, 8, 12, 16, 24, 32, 48, 64, 96];
const UNIFIED_RAM_STEPS = [16, 24, 32, 48, 64, 96, 128, 192];
const SYSTEM_RAM_STEPS = [8, 16, 32, 64, 128, 256];

export function HardwarePanel({
  hardware,
  useCase,
  rankingPriority,
  onChangeHardware,
  onChangeUseCase,
  onChangePriority,
}: QuickSetupBarProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const isApple = hardware.accelerator === "apple_silicon";
  const budgets = getMemoryBudgets(hardware);

  function selectPreset(presetId: string) {
    const found = HARDWARE_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    onChangeHardware({
      ...found.profile,
      contextLength: hardware.contextLength,
      kvCachePrecision: hardware.kvCachePrecision,
    });
  }

  function updateAccelerator(acc: AcceleratorType) {
    if (acc === "apple_silicon") {
      const unifiedMem = Math.max(
        16,
        Math.min(192, hardware.vramGb < 16 ? 64 : hardware.vramGb)
      );
      onChangeHardware({
        ...hardware,
        presetId: "custom",
        accelerator: acc,
        vramGb: unifiedMem,
        systemRamGb: unifiedMem,
        multiGpu: false,
        gpuCount: 1,
        customBandwidthGbS: undefined,
      });
    } else {
      const discreteVram = hardware.vramGb > 96 ? 24 : hardware.vramGb;
      onChangeHardware({
        ...hardware,
        presetId: "custom",
        accelerator: acc,
        vramGb: discreteVram,
        customBandwidthGbS: undefined,
      });
    }
  }

  const rigCompactSummary = isApple
    ? `${hardware.vramGb}GB Unified · ${(hardware.contextLength / 1000).toFixed(0)}K · ${hardware.kvCachePrecision.toUpperCase()}`
    : `${hardware.multiGpu ? `${hardware.gpuCount}×` : ""}${hardware.vramGb}GB VRAM · ${hardware.systemRamGb}GB RAM · ${(hardware.contextLength / 1000).toFixed(0)}K · ${hardware.kvCachePrecision.toUpperCase()}`;

  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm transition-colors dark:border-zinc-800/90 dark:bg-[#111114] dark:shadow-xl dark:shadow-black/30">
      {/* Compact Top Row: Hardware Preset + Workload Pills + Priority + Advanced Toggle */}
      <div className="flex flex-col gap-3.5 xl:flex-row xl:items-end xl:justify-between">
        {/* 1. Hardware Preset Dropdown */}
        <div className="w-full space-y-1.5 xl:w-[300px] xl:shrink-0">
          <label
            htmlFor="hardware-preset-select"
            className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
          >
            Your Hardware
          </label>
          <select
            id="hardware-preset-select"
            value={hardware.presetId}
            onChange={(e) => selectPreset(e.target.value)}
            className="w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-900 outline-none transition focus:border-indigo-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
          >
            {HARDWARE_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
            {hardware.presetId === "custom" && (
              <option value="custom">Custom ({rigCompactSummary})</option>
            )}
          </select>
        </div>

        {/* 2. What do you want to do? Pills */}
        <div className="min-w-0 flex-1 space-y-1.5">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            What do you want to do?
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {USE_CASES.map((uc) => {
              const Icon = uc.icon;
              const active = useCase === uc.id;
              return (
                <button
                  key={uc.id}
                  type="button"
                  onClick={() => onChangeUseCase(uc.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? "border-indigo-500/60 bg-indigo-50 text-indigo-700 shadow-sm dark:bg-indigo-500/15 dark:text-white"
                      : "border-zinc-200 bg-zinc-50 text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950/80 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-200"
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 ${
                      active
                        ? "text-indigo-600 dark:text-indigo-400"
                        : "text-zinc-400 dark:text-zinc-500"
                    }`}
                  />
                  <span>{uc.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Priority + 4. Advanced Rig Tuning Toggle */}
        <div className="flex flex-wrap items-end justify-between gap-2.5 xl:justify-end">
          <div className="space-y-1.5">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Priority
            </span>
            <div
              role="group"
              aria-label="Ranking priority"
              className="flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-950"
            >
              {PRIORITIES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  data-testid={`priority-${p.id}`}
                  title={p.hint}
                  onClick={() => onChangePriority(p.id)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                    rankingPriority === p.id
                      ? p.id === "max_intelligence"
                        ? "bg-indigo-600 text-white shadow-sm"
                        : p.id === "max_speed"
                          ? "bg-cyan-600 text-white shadow-sm"
                          : "bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-white"
                      : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            data-testid="advanced-rig-toggle"
            aria-expanded={showAdvanced}
            onClick={() => setShowAdvanced((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
              showAdvanced
                ? "border-indigo-500/60 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-200"
                : "border-zinc-300 bg-zinc-50 text-zinc-700 hover:border-zinc-400 dark:border-zinc-700/80 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-500"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Advanced Rig Tuning</span>
            {showAdvanced ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Collapsed Micro-Telemetry Strip */}
      {!showAdvanced && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 pt-2.5 font-mono text-[11px] text-zinc-500 dark:border-zinc-800/70 dark:text-zinc-400">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>{rigCompactSummary}</span>
            <span>·</span>
            <span className="text-emerald-700 dark:text-emerald-400">
              {budgets.effectiveVramBudgetGb} GB usable GPU
            </span>
            <span>·</span>
            <span>
              {hardware.customBandwidthGbS
                ? `${budgets.memoryBandwidthGbS.toLocaleString()} GB/s`
                : `~${budgets.memoryBandwidthGbS.toLocaleString()} GB/s`}
            </span>
          </div>
          {hardware.accelerator === "amd_rocm" && (
            <span
              data-testid="amd-vulkan-guidance"
              className="text-rose-700 dark:text-rose-300/90"
            >
              AMD Tip: Use <code className="font-semibold">ggml-vulkan</code> on
              Windows (no ROCm SDK needed)
            </span>
          )}
        </div>
      )}

      {/* Expanded Full Hardware Configurator Drawer */}
      {showAdvanced && (
        <div
          data-testid="advanced-rig-drawer"
          className="mt-4 grid gap-4 border-t border-zinc-200 pt-4 md:grid-cols-2 xl:grid-cols-4 dark:border-zinc-800/80"
        >
          {/* Column 1: Accelerator + Multi-GPU + Backend */}
          <div className="space-y-3">
            <div className="space-y-2">
              <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                <Monitor className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                GPU / Accelerator
              </span>
              <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800/90 dark:bg-zinc-950">
                {ACCELERATORS.map((acc) => {
                  const active = hardware.accelerator === acc.id;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => updateAccelerator(acc.id)}
                      className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition ${
                        active
                          ? "bg-white text-zinc-900 shadow-sm ring-1 ring-zinc-300 dark:bg-zinc-800 dark:text-white dark:ring-zinc-700"
                          : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                      }`}
                    >
                      {acc.short}
                    </button>
                  );
                })}
              </div>
            </div>

            {!isApple && (
              <div className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 dark:border-zinc-800/80 dark:bg-zinc-950/70">
                <div className="flex items-center gap-2">
                  <Layers className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                  <span className="text-xs text-zinc-700 dark:text-zinc-300">
                    Multi-GPU NVLink / PCIe
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {hardware.multiGpu && (
                    <select
                      aria-label="GPU count"
                      value={hardware.gpuCount}
                      onChange={(e) =>
                        onChangeHardware({
                          ...hardware,
                          presetId: "custom",
                          gpuCount: Number(e.target.value),
                          customBandwidthGbS: undefined,
                        })
                      }
                      className="rounded border border-zinc-300 bg-white px-1.5 py-0.5 font-mono text-[11px] text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                    >
                      <option value={2}>2×</option>
                      <option value={4}>4×</option>
                    </select>
                  )}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={hardware.multiGpu}
                    aria-label="Toggle Multi-GPU"
                    onClick={() =>
                      onChangeHardware({
                        ...hardware,
                        presetId: "custom",
                        multiGpu: !hardware.multiGpu,
                        gpuCount: !hardware.multiGpu ? 2 : 1,
                        customBandwidthGbS: undefined,
                      })
                    }
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                      hardware.multiGpu
                        ? "bg-indigo-600"
                        : "bg-zinc-300 dark:bg-zinc-700"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white transition ${
                        hardware.multiGpu ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                <Server className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                Target Runtime Backend
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {BACKENDS.map((b) => {
                  const active = hardware.backend === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() =>
                        onChangeHardware({ ...hardware, backend: b.id })
                      }
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                        active
                          ? "border-violet-500/60 bg-violet-500/10 text-violet-800 dark:bg-violet-500/15 dark:text-violet-200"
                          : "border-zinc-200 bg-zinc-50 text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-200"
                      }`}
                    >
                      {b.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Column 2: VRAM / Unified Memory & System RAM */}
          <div className="space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="vram-slider"
                  className="flex items-center gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  <HardDrive className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  {isApple ? "Unified Memory" : "GPU VRAM (per GPU)"}
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    id="vram-number-input"
                    type="number"
                    min={isApple ? 16 : 4}
                    max={isApple ? 512 : 192}
                    value={hardware.vramGb}
                    onChange={(e) => {
                      const val = Math.max(
                        isApple ? 16 : 4,
                        Math.min(512, Number(e.target.value) || 4)
                      );
                      onChangeHardware({
                        ...hardware,
                        presetId: "custom",
                        vramGb: val,
                        systemRamGb: isApple ? val : hardware.systemRamGb,
                        customBandwidthGbS: undefined,
                      });
                    }}
                    className="w-16 rounded border border-zinc-300 bg-zinc-50 px-2 py-0.5 text-right font-mono text-xs text-emerald-700 outline-none focus:border-indigo-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-emerald-400"
                  />
                  <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                    GB
                  </span>
                </div>
              </div>

              <input
                id="vram-slider"
                type="range"
                min={isApple ? 16 : 4}
                max={isApple ? 192 : 96}
                step={isApple ? 8 : 4}
                value={Math.min(isApple ? 192 : 96, hardware.vramGb)}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onChangeHardware({
                    ...hardware,
                    presetId: "custom",
                    vramGb: val,
                    systemRamGb: isApple ? val : hardware.systemRamGb,
                    customBandwidthGbS: undefined,
                  });
                }}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-zinc-200 accent-indigo-600 dark:bg-zinc-800 dark:accent-indigo-500"
              />

              <div className="flex flex-wrap gap-1">
                {(isApple ? UNIFIED_RAM_STEPS : DISCRETE_VRAM_STEPS).map(
                  (gb) => (
                    <button
                      key={gb}
                      type="button"
                      onClick={() =>
                        onChangeHardware({
                          ...hardware,
                          presetId: "custom",
                          vramGb: gb,
                          systemRamGb: isApple ? gb : hardware.systemRamGb,
                          customBandwidthGbS: undefined,
                        })
                      }
                      className={`rounded border px-2 py-0.5 font-mono text-[11px] transition ${
                        hardware.vramGb === gb
                          ? "border-indigo-500/60 bg-indigo-500/10 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                          : "border-zinc-200 bg-zinc-50 text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-200"
                      }`}
                    >
                      {gb}G
                    </button>
                  )
                )}
              </div>
            </div>

            {!isApple && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="system-ram-input"
                    className="flex items-center gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300"
                  >
                    <Cpu className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                    System RAM
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="system-ram-input"
                      type="number"
                      min={8}
                      max={1024}
                      value={hardware.systemRamGb}
                      onChange={(e) =>
                        onChangeHardware({
                          ...hardware,
                          presetId: "custom",
                          systemRamGb: Math.max(
                            8,
                            Number(e.target.value) || 16
                          ),
                        })
                      }
                      className="w-16 rounded border border-zinc-300 bg-zinc-50 px-2 py-0.5 text-right font-mono text-xs text-amber-700 outline-none focus:border-indigo-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-amber-300"
                    />
                    <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                      GB
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {SYSTEM_RAM_STEPS.map((ram) => (
                    <button
                      key={ram}
                      type="button"
                      onClick={() =>
                        onChangeHardware({
                          ...hardware,
                          presetId: "custom",
                          systemRamGb: ram,
                        })
                      }
                      className={`rounded border px-2 py-0.5 font-mono text-[11px] transition ${
                        hardware.systemRamGb === ram
                          ? "border-amber-500/50 bg-amber-500/10 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                          : "border-zinc-200 bg-zinc-50 text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-200"
                      }`}
                    >
                      {ram}G
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Column 3: Target Context & KV Cache Precision */}
          <div className="space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Target Context (KV Cache)
                </span>
                <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                  {hardware.contextLength.toLocaleString()} tokens
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 rounded-lg border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800/90 dark:bg-zinc-950">
                {CONTEXT_OPTIONS.map((opt) => {
                  const active = hardware.contextLength === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        onChangeHardware({
                          ...hardware,
                          contextLength: opt.value,
                        })
                      }
                      className={`rounded-md py-1.5 font-mono text-xs font-medium transition ${
                        active
                          ? "bg-indigo-600 text-white shadow-sm"
                          : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  KV Cache Precision
                </span>
                <span className="font-mono text-[10px] text-cyan-700 dark:text-cyan-400">
                  {hardware.kvCachePrecision === "q8_0"
                    ? "~48% less KV VRAM"
                    : "Full FP16"}
                </span>
              </div>
              <div
                role="group"
                aria-label="KV Cache Precision"
                className="grid grid-cols-2 gap-1.5 rounded-lg border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800/90 dark:bg-zinc-950"
              >
                <button
                  type="button"
                  data-testid="kv-precision-fp16"
                  onClick={() =>
                    onChangeHardware({ ...hardware, kvCachePrecision: "fp16" })
                  }
                  className={`rounded-md px-2 py-1.5 font-mono text-[11px] font-medium transition ${
                    hardware.kvCachePrecision === "fp16"
                      ? "bg-white text-zinc-900 shadow-sm ring-1 ring-zinc-300 dark:bg-zinc-800 dark:text-white dark:ring-zinc-700"
                      : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                  }`}
                >
                  FP16 (Default)
                </button>
                <button
                  type="button"
                  data-testid="kv-precision-q8_0"
                  onClick={() =>
                    onChangeHardware({ ...hardware, kvCachePrecision: "q8_0" })
                  }
                  className={`rounded-md px-2 py-1.5 font-mono text-[11px] font-medium transition ${
                    hardware.kvCachePrecision === "q8_0"
                      ? "bg-cyan-500/20 text-cyan-800 shadow-sm ring-1 ring-cyan-500/50 dark:bg-cyan-600/30 dark:text-cyan-200"
                      : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                  }`}
                >
                  Q8_0 (Half KV)
                </button>
              </div>
            </div>
          </div>

          {/* Column 4: Live Memory Budget Math & AMD Tip */}
          <div className="space-y-2.5">
            <div className="space-y-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3 font-mono text-[11px] dark:border-zinc-800/90 dark:bg-zinc-950/90">
              <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
                <span>
                  {isApple ? "Total Unified Pool" : "Raw Total VRAM"}
                </span>
                <span className="text-zinc-900 dark:text-zinc-200">
                  {budgets.totalRawVramGb} GB
                </span>
              </div>
              <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
                <span>OS / Display Reserve</span>
                <span className="text-rose-600 dark:text-rose-400">
                  -{budgets.osReservedVramGb} GB
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-zinc-200 pt-1.5 font-semibold dark:border-zinc-800/80">
                <span className="text-zinc-700 dark:text-zinc-300">
                  Usable GPU Budget
                </span>
                <span className="text-emerald-700 dark:text-emerald-400">
                  {budgets.effectiveVramBudgetGb} GB
                </span>
              </div>
              {!isApple && (
                <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
                  <span>+ Offload Ceiling</span>
                  <span className="text-amber-700 dark:text-amber-300">
                    {budgets.effectiveTotalBudgetGb} GB total
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between text-zinc-500">
                <span>Memory Bandwidth</span>
                <span>
                  {hardware.customBandwidthGbS
                    ? `${budgets.memoryBandwidthGbS.toLocaleString()} GB/s`
                    : `~${budgets.memoryBandwidthGbS.toLocaleString()} GB/s`}
                </span>
              </div>
            </div>

            {hardware.accelerator === "amd_rocm" && (
              <div
                data-testid="amd-vulkan-guidance"
                className="rounded-lg border border-rose-500/30 bg-rose-50 p-2.5 text-[11px] leading-relaxed text-rose-800 dark:bg-rose-950/20 dark:text-rose-200/90"
              >
                <span className="font-semibold text-rose-900 dark:text-rose-300">
                  AMD RDNA Vulkan Tip:
                </span>{" "}
                <code className="rounded bg-rose-100 px-1 font-mono dark:bg-rose-950/60">
                  ggml-vulkan
                </code>{" "}
                gives the lowest-friction Windows setup without needing the ROCm
                SDK.
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
