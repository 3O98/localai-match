"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  Brain,
  Camera,
  CheckCircle2,
  Code2,
  Cpu,
  Eye,
  Film,
  HelpCircle,
  Image as ImageIcon,
  Laptop,
  Loader2,
  MessageSquare,
  Monitor,
  Moon,
  Palette,
  ShieldOff,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Type,
  Video,
  Volume2,
  Zap,
} from "lucide-react";
import {
  AcceleratorType,
  HardwareProfile,
  ImageUseCaseKey,
  ModalityMode,
  RankingPriority,
  UseCaseKey,
  VideoUseCaseKey,
} from "@/types/models";
import { HARDWARE_PRESETS } from "@/lib/vram-engine";

interface OnboardingWizardProps {
  initialModality: ModalityMode;
  initialHardware: HardwareProfile;
  initialTextUseCase: UseCaseKey;
  initialImageUseCase: ImageUseCaseKey;
  initialVideoUseCase: VideoUseCaseKey;
  initialPriority: RankingPriority;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  onComplete: (result: {
    modality: ModalityMode;
    hardware: HardwareProfile;
    textUseCase: UseCaseKey;
    imageUseCase: ImageUseCaseKey;
    videoUseCase: VideoUseCaseKey;
    rankingPriority: RankingPriority;
  }) => void;
  onSkip: () => void;
}

type HardwareCardId =
  | "mid_16gb"
  | "high_24gb"
  | "laptop_8gb"
  | "apple_mac"
  | "custom";

const MODALITY_TABS: Array<{
  id: ModalityMode;
  label: string;
  subtitle: string;
  icon: typeof MessageSquare;
}> = [
  {
    id: "text",
    label: "Text / LLMs",
    subtitle: "Coding, chat & reasoning",
    icon: MessageSquare,
  },
  {
    id: "image",
    label: "Image Gen",
    subtitle: "FLUX.2, Qwen-Image, SDXL",
    icon: ImageIcon,
  },
  {
    id: "video",
    label: "Video Gen",
    subtitle: "Wan 2.2, Hunyuan, LTX-2.5",
    icon: Video,
  },
];

const VENDOR_OPTIONS: Array<{
  id: AcceleratorType;
  label: string;
}> = [
  { id: "nvidia_cuda", label: "NVIDIA (CUDA)" },
  { id: "amd_rocm", label: "AMD Radeon (ROCm / Vulkan)" },
  { id: "apple_silicon", label: "Apple Silicon (Unified / MLX)" },
  { id: "intel_cpu", label: "Intel Arc / CPU Only" },
];

const HARDWARE_CARDS: Array<{
  id: HardwareCardId;
  title: string;
  subtitle: string;
  presetId?: string;
  icon: typeof Monitor;
}> = [
  {
    id: "mid_16gb",
    title: "Mid-Range Desktop — 16GB VRAM",
    subtitle: "RTX 4080 Super / RX 7800 XT · 32GB RAM",
    presetId: "rtx_4080_super",
    icon: Monitor,
  },
  {
    id: "high_24gb",
    title: "High-End Desktop — 24GB+ VRAM",
    subtitle: "RTX 4090 / 5090 · 64GB RAM",
    presetId: "rtx_4090_24",
    icon: Sparkles,
  },
  {
    id: "laptop_8gb",
    title: "Gaming Laptop — 8GB VRAM",
    subtitle: "RTX 4060 · 16GB RAM",
    presetId: "budget_8gb",
    icon: Laptop,
  },
  {
    id: "apple_mac",
    title: "Apple Silicon Mac",
    subtitle: "M4 Max · 64GB Unified Memory",
    presetId: "mbp_m4_max_64",
    icon: Cpu,
  },
  {
    id: "custom",
    title: "Custom Rig",
    subtitle: "Enter your exact GPU, VRAM & RAM",
    icon: SlidersHorizontal,
  },
];

const TEXT_WORKLOAD_CARDS: Array<{
  id: UseCaseKey;
  title: string;
  subtitle: string;
  icon: typeof Code2;
}> = [
  {
    id: "coding",
    title: "Coding & Agents",
    subtitle: "IDE refactoring, scripts, tool loops",
    icon: Code2,
  },
  {
    id: "reasoning",
    title: "Deep Reasoning & Math",
    subtitle: "Logic proofs, debugging, step-by-step",
    icon: Brain,
  },
  {
    id: "general",
    title: "Everyday Chat & Writing",
    subtitle: "Docs, brainstorming, Q&A",
    icon: MessageSquare,
  },
  {
    id: "multimodal",
    title: "Vision / Images",
    subtitle: "Screenshots, charts, PDF OCR",
    icon: Eye,
  },
  {
    id: "fast",
    title: "Lightweight & Fast",
    subtitle: "Instant replies & low RAM footprint",
    icon: Zap,
  },
];

const IMAGE_WORKLOAD_CARDS: Array<{
  id: ImageUseCaseKey;
  title: string;
  subtitle: string;
  icon: typeof Camera;
}> = [
  {
    id: "photorealism",
    title: "Photorealism",
    subtitle: "Portraits, lighting & studio shots",
    icon: Camera,
  },
  {
    id: "typography",
    title: "Typography & Design",
    subtitle: "Posters, branding & legible text",
    icon: Type,
  },
  {
    id: "anime",
    title: "Anime / Illustration",
    subtitle: "Stylized art & LoRA workflows",
    icon: Palette,
  },
  {
    id: "uncensored_creative",
    title: "Uncensored / Creative",
    subtitle: "Unrestricted artistic freedom",
    icon: ShieldOff,
  },
  {
    id: "fast_low_vram",
    title: "Fast / Low VRAM",
    subtitle: "Sub-6s renders on 6–12GB cards",
    icon: Zap,
  },
];

const VIDEO_WORKLOAD_CARDS: Array<{
  id: VideoUseCaseKey;
  title: string;
  subtitle: string;
  icon: typeof Film;
}> = [
  {
    id: "t2v",
    title: "Text-to-Video (T2V)",
    subtitle: "Cinematic clips from text prompts",
    icon: Film,
  },
  {
    id: "i2v",
    title: "Image-to-Video (I2V)",
    subtitle: "Animate reference frames cleanly",
    icon: ImageIcon,
  },
  {
    id: "synced_audio",
    title: "With Synced Audio",
    subtitle: "Native sound effects & stereo audio",
    icon: Volume2,
  },
  {
    id: "fast_low_vram",
    title: "Fast / 8–12GB VRAM",
    subtitle: "Efficient offloading & quicker clips",
    icon: Zap,
  },
];

const PRIORITY_CARDS: Array<{
  id: RankingPriority;
  title: string;
  subtitle: string;
}> = [
  {
    id: "balanced",
    title: "Balanced",
    subtitle: "Best mix of quality, quant & speed",
  },
  {
    id: "max_intelligence",
    title: "Max Intelligence",
    subtitle: "Highest quality your rig can fit",
  },
  {
    id: "max_speed",
    title: "Max Speed",
    subtitle: "Fastest generation & lowest wait",
  },
];

const ANALYZING_STEPS = [
  "Calculating VRAM & RAM offload headroom...",
  "Checking GPU vendor kernel & precision compatibility...",
  "Ranking top matches for your PC...",
];

function inferCardFromPreset(presetId: string): HardwareCardId {
  if (presetId === "rtx_4080_super" || presetId === "amd_rx_7800_xt") {
    return "mid_16gb";
  }
  if (presetId === "rtx_4090_24" || presetId === "rtx_5090_32") {
    return "high_24gb";
  }
  if (presetId === "budget_8gb") return "laptop_8gb";
  if (presetId === "mbp_m4_max_64" || presetId === "mac_studio_192") {
    return "apple_mac";
  }
  return "custom";
}

export function OnboardingWizard({
  initialModality,
  initialHardware,
  initialTextUseCase,
  initialImageUseCase,
  initialVideoUseCase,
  initialPriority,
  theme,
  onToggleTheme,
  onComplete,
  onSkip,
}: OnboardingWizardProps) {
  const [modality, setModality] = useState<ModalityMode>(initialModality);
  const [selectedCard, setSelectedCard] = useState<HardwareCardId>(() =>
    inferCardFromPreset(initialHardware.presetId)
  );
  const [hardware, setHardware] = useState<HardwareProfile>(initialHardware);
  const [textUseCase, setTextUseCase] =
    useState<UseCaseKey>(initialTextUseCase);
  const [imageUseCase, setImageUseCase] =
    useState<ImageUseCaseKey>(initialImageUseCase);
  const [videoUseCase, setVideoUseCase] =
    useState<VideoUseCaseKey>(initialVideoUseCase);
  const [rankingPriority, setRankingPriority] =
    useState<RankingPriority>(initialPriority);
  const [showVramHelp, setShowVramHelp] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeStepIndex, setAnalyzeStepIndex] = useState(0);

  function handleSelectHardwareCard(card: (typeof HARDWARE_CARDS)[number]) {
    setSelectedCard(card.id);
    if (card.presetId) {
      const preset = HARDWARE_PRESETS.find((p) => p.id === card.presetId);
      if (preset) {
        setHardware({
          ...preset.profile,
          contextLength: hardware.contextLength,
          kvCachePrecision: hardware.kvCachePrecision,
        });
      }
    } else {
      setHardware((prev) => ({
        ...prev,
        presetId: "custom",
        customBandwidthGbS: undefined,
      }));
    }
  }

  function handleVendorSelect(acc: AcceleratorType) {
    if (acc === "apple_silicon") {
      const unified = Math.max(16, hardware.vramGb < 16 ? 64 : hardware.vramGb);
      setHardware((prev) => ({
        ...prev,
        presetId: "custom",
        accelerator: acc,
        vramGb: unified,
        systemRamGb: unified,
        multiGpu: false,
        gpuCount: 1,
        customBandwidthGbS: undefined,
      }));
      setSelectedCard("apple_mac");
    } else if (acc === "intel_cpu") {
      setHardware((prev) => ({
        ...prev,
        presetId: "custom",
        accelerator: acc,
        vramGb: prev.vramGb > 16 ? 8 : prev.vramGb,
        multiGpu: false,
        gpuCount: 1,
        customBandwidthGbS: undefined,
      }));
      setSelectedCard("custom");
    } else {
      setHardware((prev) => ({
        ...prev,
        presetId:
          acc === "amd_rocm" && prev.vramGb === 16
            ? "amd_rx_7800_xt"
            : acc === "nvidia_cuda" && prev.vramGb === 16
              ? "rtx_4080_super"
              : "custom",
        accelerator: acc,
        vramGb: prev.vramGb > 96 ? 16 : prev.vramGb,
        customBandwidthGbS:
          acc === "amd_rocm" && prev.vramGb === 16
            ? 624
            : acc === "nvidia_cuda" && prev.vramGb === 16
              ? 736
              : undefined,
      }));
    }
  }

  useEffect(() => {
    if (!isAnalyzing) return;
    setAnalyzeStepIndex(0);
    const t1 = setTimeout(() => setAnalyzeStepIndex(1), 400);
    const t2 = setTimeout(() => setAnalyzeStepIndex(2), 800);
    const t3 = setTimeout(() => {
      onComplete({
        modality,
        hardware,
        textUseCase,
        imageUseCase,
        videoUseCase,
        rankingPriority,
      });
    }, 1250);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [
    isAnalyzing,
    modality,
    hardware,
    textUseCase,
    imageUseCase,
    videoUseCase,
    rankingPriority,
    onComplete,
  ]);

  if (isAnalyzing) {
    return (
      <div
        data-testid="analyzing-transition"
        className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 bg-tech-grid px-4 transition-colors dark:bg-[#09090b]"
      >
        <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-7 shadow-xl dark:border-zinc-800 dark:bg-[#111114] dark:shadow-black/50">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-500/40 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
                Matching{" "}
                {modality === "image"
                  ? "Image Gen"
                  : modality === "video"
                    ? "Video Gen"
                    : "Local LLM"}{" "}
                Models
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Running hardware &amp; vendor compatibility solver
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {ANALYZING_STEPS.map((label, idx) => {
              const done = idx < analyzeStepIndex;
              const current = idx === analyzeStepIndex;
              return (
                <div
                  key={label}
                  className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-xs transition-all ${
                    done
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : current
                        ? "border-indigo-500/40 bg-indigo-500/10 text-indigo-700 dark:text-indigo-200"
                        : "border-zinc-200 bg-zinc-50 text-zinc-400 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-500"
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  ) : current ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-indigo-500" />
                  ) : (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                  )}
                  <span className="font-medium">{label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="onboarding-start-screen"
      className="min-h-screen bg-zinc-50 bg-tech-grid transition-colors dark:bg-[#09090b]"
    >
      {/* Top Bar */}
      <header className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
            <Cpu className="h-5 w-5" />
          </div>
          <div>
            <span className="text-base font-semibold tracking-tight text-zinc-900 dark:text-white">
              LocalAI Match
            </span>
            <span className="ml-2 hidden rounded-full border border-zinc-200 bg-white px-2 py-0.5 font-mono text-[10px] text-zinc-500 sm:inline-block dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
              Guided Setup
            </span>
          </div>
        </div>

        <button
          type="button"
          data-testid="theme-toggle-btn"
          onClick={onToggleTheme}
          aria-label={
            theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"
          }
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 shadow-sm transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          {theme === "dark" ? (
            <>
              <Sun className="h-3.5 w-3.5 text-amber-400" />
              <span>Light</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5 text-indigo-600" />
              <span>Dark</span>
            </>
          )}
        </button>
      </header>

      {/* Centered Wizard Container */}
      <main className="mx-auto max-w-4xl px-4 pt-2 pb-12 sm:px-6">
        <div className="mb-5 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-white">
            Find the Best Local AI Model for Your PC
          </h1>
          <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
            Pick text, image, or video AI—we match exact VRAM, GPU vendor
            support, and real speeds.
          </p>
        </div>

        {/* 3-Way Modality Switcher (First Quick Choice) */}
        <div
          role="tablist"
          aria-label="AI Modality"
          className="mx-auto mb-5 grid max-w-2xl grid-cols-3 gap-2 rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-sm dark:border-zinc-800 dark:bg-[#111114]"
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
                data-testid={`wizard-modality-${m.id}`}
                onClick={() => setModality(m.id)}
                className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-2.5 text-center transition sm:flex-row sm:justify-center sm:gap-2.5 sm:text-left ${
                  active
                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <div>
                  <div className="text-xs font-semibold">{m.label}</div>
                  <div
                    className={`hidden text-[10px] sm:block ${
                      active
                        ? "text-indigo-100"
                        : "text-zinc-500 dark:text-zinc-500"
                    }`}
                  >
                    {m.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="space-y-6 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xl shadow-zinc-200/50 sm:p-7 dark:border-zinc-800/90 dark:bg-[#111114] dark:shadow-black/40">
          {/* Step 1: Hardware & GPU Vendor */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 font-mono text-xs font-bold text-white">
                  1
                </span>
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Your PC / Hardware &amp; GPU Vendor
                </h2>
              </div>

              <div className="relative">
                <button
                  type="button"
                  data-testid="vram-help-toggle"
                  onClick={() => setShowVramHelp((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  How to check my VRAM
                </button>
                {showVramHelp && (
                  <div
                    data-testid="vram-help-popover"
                    className="absolute right-0 z-20 mt-2 w-72 rounded-xl border border-zinc-200 bg-white p-3.5 text-xs text-zinc-600 shadow-xl dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300"
                  >
                    <p className="font-semibold text-zinc-900 dark:text-white">
                      Finding your GPU memory:
                    </p>
                    <ul className="mt-1.5 space-y-1">
                      <li>
                        <strong>Windows:</strong> Press{" "}
                        <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">
                          Ctrl+Shift+Esc
                        </code>{" "}
                        → Performance → GPU → <em>Dedicated GPU memory</em>.
                      </li>
                      <li>
                        <strong>Mac:</strong> Apple menu → About This Mac →{" "}
                        <em>Memory</em> (Apple Silicon shares Unified Memory).
                      </li>
                      <li>
                        <strong>Linux:</strong> Run{" "}
                        <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">
                          nvidia-smi
                        </code>{" "}
                        or{" "}
                        <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">
                          rocm-smi
                        </code>
                        .
                      </li>
                    </ul>
                  </div>
                )}
              </div>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {HARDWARE_CARDS.map((card) => {
                const Icon = card.icon;
                const active = selectedCard === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    data-testid={`wizard-hw-${card.id}`}
                    onClick={() => handleSelectHardwareCard(card)}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                      active
                        ? "border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/40 dark:bg-indigo-500/15"
                        : "border-zinc-200 bg-zinc-50/60 hover:border-zinc-300 hover:bg-zinc-100/70 dark:border-zinc-800 dark:bg-zinc-950/70 dark:hover:border-zinc-700"
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        active
                          ? "bg-indigo-600 text-white"
                          : "bg-zinc-200/80 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                        {card.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                        {card.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Explicit GPU Vendor Selector */}
            <div className="space-y-1.5 pt-1">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                GPU Vendor
              </span>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {VENDOR_OPTIONS.map((v) => {
                  const active = hardware.accelerator === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      data-testid={`wizard-vendor-${v.id}`}
                      onClick={() => handleVendorSelect(v.id)}
                      className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition ${
                        active
                          ? "border-indigo-500 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-200"
                          : "border-zinc-200 bg-zinc-50 text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:border-zinc-700"
                      }`}
                    >
                      {v.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Inline Custom Rig Inputs */}
            {selectedCard === "custom" && (
              <div
                data-testid="wizard-custom-inputs"
                className="grid gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 sm:grid-cols-2 dark:border-zinc-800 dark:bg-zinc-950/80"
              >
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                    {hardware.accelerator === "apple_silicon"
                      ? "Unified Memory (GB)"
                      : "GPU VRAM (GB)"}
                  </label>
                  <input
                    type="number"
                    min={4}
                    max={512}
                    value={hardware.vramGb}
                    onChange={(e) => {
                      const val = Math.max(4, Number(e.target.value) || 8);
                      setHardware((prev) => ({
                        ...prev,
                        vramGb: val,
                        systemRamGb:
                          prev.accelerator === "apple_silicon"
                            ? val
                            : prev.systemRamGb,
                        customBandwidthGbS: undefined,
                      }));
                    }}
                    className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 font-mono text-xs text-zinc-900 outline-none focus:border-indigo-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                  />
                </div>
                {hardware.accelerator !== "apple_silicon" && (
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                      System RAM (GB)
                    </label>
                    <input
                      type="number"
                      min={8}
                      max={1024}
                      value={hardware.systemRamGb}
                      onChange={(e) =>
                        setHardware((prev) => ({
                          ...prev,
                          systemRamGb: Math.max(
                            8,
                            Number(e.target.value) || 16
                          ),
                        }))
                      }
                      className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 font-mono text-xs text-zinc-900 outline-none focus:border-indigo-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Step 2: Workload (Dynamic by Modality) */}
          <section className="space-y-3 border-t border-zinc-200 pt-5 dark:border-zinc-800/80">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 font-mono text-xs font-bold text-white">
                2
              </span>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                What are you using it for?
              </h2>
            </div>

            {modality === "text" && (
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                {TEXT_WORKLOAD_CARDS.map((card) => {
                  const Icon = card.icon;
                  const active = textUseCase === card.id;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      data-testid={`wizard-usecase-${card.id}`}
                      onClick={() => setTextUseCase(card.id)}
                      className={`flex flex-col gap-1.5 rounded-xl border p-3 text-left transition ${
                        active
                          ? "border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/40 dark:bg-indigo-500/15"
                          : "border-zinc-200 bg-zinc-50/60 hover:border-zinc-300 hover:bg-zinc-100/70 dark:border-zinc-800 dark:bg-zinc-950/70 dark:hover:border-zinc-700"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 ${
                          active
                            ? "text-indigo-600 dark:text-indigo-400"
                            : "text-zinc-500 dark:text-zinc-400"
                        }`}
                      />
                      <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                        {card.title}
                      </div>
                      <div className="text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">
                        {card.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {modality === "image" && (
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                {IMAGE_WORKLOAD_CARDS.map((card) => {
                  const Icon = card.icon;
                  const active = imageUseCase === card.id;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      data-testid={`wizard-image-usecase-${card.id}`}
                      onClick={() => setImageUseCase(card.id)}
                      className={`flex flex-col gap-1.5 rounded-xl border p-3 text-left transition ${
                        active
                          ? "border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/40 dark:bg-indigo-500/15"
                          : "border-zinc-200 bg-zinc-50/60 hover:border-zinc-300 hover:bg-zinc-100/70 dark:border-zinc-800 dark:bg-zinc-950/70 dark:hover:border-zinc-700"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 ${
                          active
                            ? "text-indigo-600 dark:text-indigo-400"
                            : "text-zinc-500 dark:text-zinc-400"
                        }`}
                      />
                      <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                        {card.title}
                      </div>
                      <div className="text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">
                        {card.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {modality === "video" && (
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {VIDEO_WORKLOAD_CARDS.map((card) => {
                  const Icon = card.icon;
                  const active = videoUseCase === card.id;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      data-testid={`wizard-video-usecase-${card.id}`}
                      onClick={() => setVideoUseCase(card.id)}
                      className={`flex flex-col gap-1.5 rounded-xl border p-3 text-left transition ${
                        active
                          ? "border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/40 dark:bg-indigo-500/15"
                          : "border-zinc-200 bg-zinc-50/60 hover:border-zinc-300 hover:bg-zinc-100/70 dark:border-zinc-800 dark:bg-zinc-950/70 dark:hover:border-zinc-700"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 ${
                          active
                            ? "text-indigo-600 dark:text-indigo-400"
                            : "text-zinc-500 dark:text-zinc-400"
                        }`}
                      />
                      <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                        {card.title}
                      </div>
                      <div className="text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">
                        {card.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Step 3: Priority */}
          <section className="space-y-3 border-t border-zinc-200 pt-5 dark:border-zinc-800/80">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 font-mono text-xs font-bold text-white">
                3
              </span>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                What matters most?
              </h2>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-3">
              {PRIORITY_CARDS.map((p) => {
                const active = rankingPriority === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    data-testid={`wizard-priority-${p.id}`}
                    onClick={() => setRankingPriority(p.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      active
                        ? "border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/40 dark:bg-indigo-500/15"
                        : "border-zinc-200 bg-zinc-50/60 hover:border-zinc-300 hover:bg-zinc-100/70 dark:border-zinc-800 dark:bg-zinc-950/70 dark:hover:border-zinc-700"
                    }`}
                  >
                    <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      {p.title}
                    </div>
                    <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                      {p.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Primary CTA + Skip */}
          <div className="flex flex-col items-center gap-3 border-t border-zinc-200 pt-6 dark:border-zinc-800/80">
            <button
              type="button"
              data-testid="find-best-models-btn"
              onClick={() => setIsAnalyzing(true)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 sm:w-auto sm:min-w-[280px]"
            >
              <span>Find Best Models for My PC</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              data-testid="skip-onboarding-btn"
              onClick={onSkip}
              className="text-xs font-medium text-zinc-500 transition hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
            >
              Skip to full dashboard →
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
