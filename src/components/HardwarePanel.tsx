"use client";

import { useState } from "react";
import {
  Brain,
  Camera,
  ChevronDown,
  ChevronUp,
  Code2,
  Cpu,
  Eye,
  Film,
  HardDrive,
  Image as ImageIcon,
  Layers,
  MessageSquare,
  Monitor,
  Palette,
  Server,
  ShieldOff,
  SlidersHorizontal,
  Type,
  Video,
  Volume2,
  Zap,
} from "lucide-react";
import {
  AcceleratorType,
  BackendType,
  ContextLengthOption,
  HardwareProfile,
  ImageUseCaseKey,
  ModalityMode,
  RankingPriority,
  UseCaseKey,
  VideoUseCaseKey,
} from "@/types/models";
import { HARDWARE_PRESETS, getMemoryBudgets } from "@/lib/vram-engine";

interface QuickSetupBarProps {
  modality: ModalityMode;
  hardware: HardwareProfile;
  textUseCase: UseCaseKey;
  imageUseCase: ImageUseCaseKey;
  videoUseCase: VideoUseCaseKey;
  rankingPriority: RankingPriority;
  onChangeModality: (next: ModalityMode) => void;
  onChangeHardware: (next: HardwareProfile) => void;
  onChangeTextUseCase: (next: UseCaseKey) => void;
  onChangeImageUseCase: (next: ImageUseCaseKey) => void;
  onChangeVideoUseCase: (next: VideoUseCaseKey) => void;
  onChangePriority: (next: RankingPriority) => void;
}

const MODALITY_TABS: Array<{
  id: ModalityMode;
  label: string;
  icon: typeof MessageSquare;
}> = [
  { id: "text", label: "Text / LLMs", icon: MessageSquare },
  { id: "image", label: "Image Gen", icon: ImageIcon },
  { id: "video", label: "Video Gen", icon: Video },
];

const TEXT_USE_CASES: Array<{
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

const IMAGE_USE_CASES: Array<{
  id: ImageUseCaseKey;
  label: string;
  icon: typeof Camera;
}> = [
  { id: "photorealism", label: "Photorealism", icon: Camera },
  { id: "typography", label: "Typography & Design", icon: Type },
  { id: "anime", label: "Anime / Illustration", icon: Palette },
  { id: "uncensored_creative", label: "Uncensored / Creative", icon: ShieldOff },
  { id: "fast_low_vram", label: "Fast / Low VRAM", icon: Zap },
];

const VIDEO_USE_CASES: Array<{
  id: VideoUseCaseKey;
  label: string;
  icon: typeof Film;
}> = [
  { id: "t2v", label: "Text-to-Video (T2V)", icon: Film },
  { id: "i2v", label: "Image-to-Video (I2V)", icon: ImageIcon },
  { id: "synced_audio", label: "With Synced Audio", icon: Volume2 },
  { id: "fast_low_vram", label: "Fast / 8–12GB VRAM", icon: Zap },
];

const PRIORITIES: Array<{
  id: RankingPriority;
  label: string;
  hint: string;
}> = [
  {
    id: "balanced",
    label: "Balanced",
    hint: "Even balance with quality/capability edge",
  },
  {
    id: "max_intelligence",
    label: "Max Intelligence",
    hint: "Prioritizes highest quality your rig can fit",
  },
  {
    id: "max_speed",
    label: "Max Speed",
    hint: "Prioritizes fastest speeds & VRAM headroom",
  },
];

const ACCELERATORS: Array<{
  id: AcceleratorType;
  label: string;
  short: string;
}> = [
  { id: "nvidia_cuda", label: "NVIDIA (CUDA)", short: "NVIDIA" },
  { id: "amd_rocm", label: "AMD Radeon (ROCm / Vulkan)", short: "AMD" },
  { id: "apple_silicon", label: "Apple Silicon (Unified / MLX)", short: "Apple M" },
  { id: "intel_cpu", label: "Intel Arc / CPU Only", short: "Intel/CPU" },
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
  modality,
  hardware,
  textUseCase,
  imageUseCase,
  videoUseCase,
  rankingPriority,
  onChangeModality,
  onChangeHardware,
  onChangeTextUseCase,
  onChangeImageUseCase,
  onChangeVideoUseCase,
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
    } else if (acc === "intel_cpu") {
      onChangeHardware({
        ...hardware,
        presetId: "custom",
        accelerator: acc,
        vramGb: hardware.vramGb > 16 ? 8 : hardware.vramGb,
        multiGpu: false,
        gpuCount: 1,
        customBandwidthGbS: undefined,
      });
    } else {
      const discreteVram = hardware.vramGb > 96 ? 24 : hardware.vramGb;
      onChangeHardware({
        ...hardware,
        presetId:
          acc === "amd_rocm" && discreteVram === 16
            ? "amd_rx_7800_xt"
            : acc === "nvidia_cuda" && discreteVram === 16
              ? "rtx_4080_super"
              : "custom",
        accelerator: acc,
        vramGb: discreteVram,
        customBandwidthGbS:
          acc === "amd_rocm" && discreteVram === 16
            ? 624
            : acc === "nvidia_cuda" && discreteVram === 16
              ? 736
              : undefined,
      });
    }
  }

  const vendorShort =
    hardware.accelerator === "nvidia_cuda"
      ? "NVIDIA CUDA"
      : hardware.accelerator === "amd_rocm"
        ? "AMD ROCm / Vulkan"
        : hardware.accelerator === "apple_silicon"
          ? "Apple Silicon"
          : "Intel Arc / CPU";

  const rigCompactSummary = isApple
    ? `${vendorShort} · ${hardware.vramGb}GB Unified`
    : `${vendorShort} · ${hardware.multiGpu ? `${hardware.gpuCount}×` : ""}${hardware.vramGb}GB VRAM · ${hardware.systemRamGb}GB RAM`;

  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm transition-colors dark:border-zinc-800/90 dark:bg-[#111114] dark:shadow-xl dark:shadow-black/30">
      {/* Row 0: Modality Switcher + Quick Vendor Selector */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-3 dark:border-zinc-800/80">
        <div
          role="tablist"
          aria-label="Modality switcher"
          className="flex flex-wrap items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-950"
        >
          {MODALITY_TABS.map((m) => {
            const Icon = m.icon;
            const active = modality === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`modality-tab-${m.id}`}
                onClick={() => onChangeModality(m.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        {/* GPU Vendor Quick Pill Bar */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            GPU Vendor:
          </span>
          <div
            role="group"
            aria-label="GPU Vendor"
            className="flex flex-wrap items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-950"
          >
            {ACCELERATORS.map((acc) => {
              const active = hardware.accelerator === acc.id;
              return (
                <button
                  key={acc.id}
                  type="button"
                  data-testid={`vendor-pill-${acc.id}`}
                  onClick={() => updateAccelerator(acc.id)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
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
      </div>

      {/* Compact Top Row: Hardware Preset + Dynamic Workload Pills + Priority + Advanced Toggle */}
      <div className="flex flex-col gap-3.5 xl:flex-row xl:items-end xl:justify-between">
        {/* 1. Hardware Preset Dropdown */}
        <div className="w-full space-y-1.5 xl:w-[290px] xl:shrink-0">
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

        {/* 2. Dynamic Workload Pills */}
        <div className="min-w-0 flex-1 space-y-1.5">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            What do you want to do?
          </span>

          {modality === "text" && (
            <div className="flex flex-wrap items-center gap-1.5">
              {TEXT_USE_CASES.map((uc) => {
                const Icon = uc.icon;
                const active = textUseCase === uc.id;
                return (
                  <button
                    key={uc.id}
                    type="button"
                    onClick={() => onChangeTextUseCase(uc.id)}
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
          )}

          {modality === "image" && (
            <div className="flex flex-wrap items-center gap-1.5">
              {IMAGE_USE_CASES.map((uc) => {
                const Icon = uc.icon;
                const active = imageUseCase === uc.id;
                return (
                  <button
                    key={uc.id}
                    type="button"
                    data-testid={`image-usecase-${uc.id}`}
                    onClick={() => onChangeImageUseCase(uc.id)}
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
          )}

          {modality === "video" && (
            <div className="flex flex-wrap items-center gap-1.5">
              {VIDEO_USE_CASES.map((uc) => {
                const Icon = uc.icon;
                const active = videoUseCase === uc.id;
                return (
                  <button
                    key={uc.id}
                    type="button"
                    data-testid={`video-usecase-${uc.id}`}
                    onClick={() => onChangeVideoUseCase(uc.id)}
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
          )}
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
            {modality === "text" && (
              <>
                <span>·</span>
                <span>
                  {(hardware.contextLength / 1000).toFixed(0)}K ·{" "}
                  {hardware.kvCachePrecision.toUpperCase()}
                </span>
              </>
            )}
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
              {modality === "text" ? (
                <>
                  AMD Tip: Use <code className="font-semibold">ggml-vulkan</code>{" "}
                  on Windows (no ROCm SDK needed)
                </>
              ) : (
                <>
                  AMD Tip: Native Windows ROCm on RX 7000/9000 (ZLUDA fallback
                  for RX 5000/6000)
                </>
              )}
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
                GPU Vendor / Accelerator
              </span>
              <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800/90 dark:bg-zinc-950">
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

            {!isApple && hardware.accelerator !== "intel_cpu" && (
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

            {modality === "text" && (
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
            )}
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
                    System RAM (for CPU Offload)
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

          {/* Column 3: Text KV Controls OR Media Offloading Explainer */}
          {modality === "text" ? (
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
          ) : (
            <div className="space-y-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-600 dark:border-zinc-800/90 dark:bg-zinc-950/90 dark:text-zinc-400">
              <div className="font-semibold text-zinc-900 dark:text-zinc-200">
                Vendor Precision &amp; Offload Rules
              </div>
              <p className="text-[11px] leading-relaxed">
                {hardware.accelerator === "nvidia_cuda"
                  ? "NVIDIA uses FP8 / NVFP4 / BF16 with FlashAttention & SageAttention, plus WanGP/ComfyUI block offloading for 8–16GB video."
                  : hardware.accelerator === "amd_rocm"
                    ? "AMD Radeon maps to GGUF, SDNQ, or BF16—never CUDA-only NVFP4. RX 7000/9000 supports native Windows ROCm; RX 5000/6000 uses ZLUDA or Vulkan."
                    : hardware.accelerator === "apple_silicon"
                      ? "Apple Silicon runs via Draw Things, MLX, or ComfyUI (MPS) inside your shared Unified Memory pool."
                      : "Intel Arc / CPU mode recommends lightweight image models via OpenVINO/IPEX or sd.cpp and flags heavy video models as too slow."}
              </p>
            </div>
          )}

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
                  AMD RDNA Tip:
                </span>{" "}
                Native Windows ROCm works on RX 7000/9000; older RX 5000/6000
                cards can use ZLUDA or{" "}
                <code className="rounded bg-rose-100 px-1 font-mono dark:bg-rose-950/60">
                  ggml-vulkan
                </code>
                .
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
