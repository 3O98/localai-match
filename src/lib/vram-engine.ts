import {
  ContextLengthOption,
  EvaluatedModel,
  FitEvaluation,
  FitScoreBreakdown,
  FitStatus,
  HardwareProfile,
  ModelEntry,
  ModelRunCommands,
  QuantFitCandidate,
  QuantName,
  RankingPriority,
  UseCaseKey,
} from "@/types/models";

export interface QuantSpec {
  name: QuantName;
  bitsPerWeight: number;
  qualityPenalty: number;
  description: string;
}

export const QUANT_SPECS: QuantSpec[] = [
  {
    name: "Q8_0",
    bitsPerWeight: 8.5,
    qualityPenalty: 0,
    description: "Near-lossless 8-bit weights",
  },
  {
    name: "Q6_K",
    bitsPerWeight: 6.56,
    qualityPenalty: 1.5,
    description: "Virtually indistinguishable from FP16",
  },
  {
    name: "Q5_K_M",
    bitsPerWeight: 5.69,
    qualityPenalty: 3,
    description: "High precision sweet spot",
  },
  {
    name: "Q4_K_M",
    bitsPerWeight: 4.85,
    qualityPenalty: 5.5,
    description: "Standard 4-bit K-quant balance",
  },
  {
    name: "IQ4_XS",
    bitsPerWeight: 4.25,
    qualityPenalty: 6.5,
    description: "4-bit importance quant (16GB fit for 27B)",
  },
  {
    name: "IQ3_XS",
    bitsPerWeight: 3.3,
    qualityPenalty: 11,
    description: "Aggressive 3-bit importance quant",
  },
];

export const HARDWARE_PRESETS: Array<{
  id: string;
  label: string;
  subtitle: string;
  profile: Omit<HardwareProfile, "contextLength" | "kvCachePrecision">;
}> = [
  {
    id: "rtx_4080_super",
    label: "Desktop — NVIDIA RTX 4080 Super (16GB VRAM / 32GB RAM, 736 GB/s)",
    subtitle: "NVIDIA CUDA · 16GB GDDR6X · 736 GB/s",
    profile: {
      presetId: "rtx_4080_super",
      accelerator: "nvidia_cuda",
      vramGb: 16,
      multiGpu: false,
      gpuCount: 1,
      systemRamGb: 32,
      backend: "ollama",
      customBandwidthGbS: 736,
    },
  },
  {
    id: "amd_rx_7800_xt",
    label: "Desktop — AMD RX 7800 XT (16GB VRAM / 32GB RAM, 624 GB/s)",
    subtitle: "AMD Vulkan / ROCm · 16GB GDDR6 · 624 GB/s",
    profile: {
      presetId: "amd_rx_7800_xt",
      accelerator: "amd_rocm",
      vramGb: 16,
      multiGpu: false,
      gpuCount: 1,
      systemRamGb: 32,
      backend: "llama_cpp",
      customBandwidthGbS: 624,
    },
  },
  {
    id: "rtx_4090_24",
    label: "Desktop — NVIDIA RTX 4090 (24GB VRAM / 64GB RAM, 1,008 GB/s)",
    subtitle: "NVIDIA CUDA · 24GB GDDR6X · 1,008 GB/s",
    profile: {
      presetId: "rtx_4090_24",
      accelerator: "nvidia_cuda",
      vramGb: 24,
      multiGpu: false,
      gpuCount: 1,
      systemRamGb: 64,
      backend: "llama_cpp",
      customBandwidthGbS: 1008,
    },
  },
  {
    id: "rtx_5090_32",
    label: "Desktop — NVIDIA RTX 5090 (32GB VRAM / 64GB RAM, 1,792 GB/s)",
    subtitle: "NVIDIA CUDA · 32GB GDDR7 · 1,792 GB/s",
    profile: {
      presetId: "rtx_5090_32",
      accelerator: "nvidia_cuda",
      vramGb: 32,
      multiGpu: false,
      gpuCount: 1,
      systemRamGb: 64,
      backend: "llama_cpp",
      customBandwidthGbS: 1792,
    },
  },
  {
    id: "mbp_m4_max_64",
    label: "MacBook Pro — Apple M4 Max (64GB Unified, 546 GB/s)",
    subtitle: "Apple Silicon M4 Max · 64GB Unified · 546 GB/s",
    profile: {
      presetId: "mbp_m4_max_64",
      accelerator: "apple_silicon",
      vramGb: 64,
      multiGpu: false,
      gpuCount: 1,
      systemRamGb: 64,
      backend: "lm_studio",
      customBandwidthGbS: 546,
    },
  },
  {
    id: "mac_studio_192",
    label: "Mac Studio — Apple M-Ultra (192GB Unified, 800 GB/s)",
    subtitle: "Apple Silicon Ultra · 192GB Unified · 800 GB/s",
    profile: {
      presetId: "mac_studio_192",
      accelerator: "apple_silicon",
      vramGb: 192,
      multiGpu: false,
      gpuCount: 1,
      systemRamGb: 192,
      backend: "llama_cpp",
      customBandwidthGbS: 800,
    },
  },
  {
    id: "dual_3090_48",
    label: "Dual 24GB Rig (48GB VRAM / 128GB RAM)",
    subtitle: "2× NVIDIA CUDA · 48GB VRAM · 128GB RAM",
    profile: {
      presetId: "dual_3090_48",
      accelerator: "nvidia_cuda",
      vramGb: 24,
      multiGpu: true,
      gpuCount: 2,
      systemRamGb: 128,
      backend: "vllm",
    },
  },
  {
    id: "budget_8gb",
    label: "8GB Laptop (RTX 4060 / 16GB RAM)",
    subtitle: "NVIDIA CUDA · 8GB VRAM · 16GB RAM",
    profile: {
      presetId: "budget_8gb",
      accelerator: "nvidia_cuda",
      vramGb: 8,
      multiGpu: false,
      gpuCount: 1,
      systemRamGb: 16,
      backend: "ollama",
    },
  },
];

/**
 * Estimates available GPU/Unified memory budget and total system budget after OS/display & runtime overhead.
 */
export function getMemoryBudgets(hardware: HardwareProfile): {
  totalRawVramGb: number;
  osReservedVramGb: number;
  effectiveVramBudgetGb: number;
  effectiveTotalBudgetGb: number;
  memoryBandwidthGbS: number;
} {
  const isUnified = hardware.accelerator === "apple_silicon";
  const effectiveGpuCount = isUnified
    ? 1
    : hardware.multiGpu
      ? Math.max(2, hardware.gpuCount)
      : 1;

  if (isUnified) {
    // macOS reserves ~18% for system + Metal wired memory cap
    const totalUnified = hardware.vramGb;
    const osReserved = Math.max(4, Number((totalUnified * 0.18).toFixed(1)));
    const effectiveGpu = Number((totalUnified - osReserved).toFixed(2));
    const bandwidth =
      hardware.customBandwidthGbS ??
      (totalUnified >= 128 ? 800 : totalUnified >= 48 ? 546 : 220);

    return {
      totalRawVramGb: totalUnified,
      osReservedVramGb: osReserved,
      effectiveVramBudgetGb: effectiveGpu,
      effectiveTotalBudgetGb: effectiveGpu, // Unified memory shares pool between CPU and GPU
      memoryBandwidthGbS: bandwidth,
    };
  }

  const totalRawVram = hardware.vramGb * effectiveGpuCount;
  // Discrete GPU display/driver reservation (~0.72 GB on 16GB GPU + split overhead if multi-GPU)
  const osReserved =
    effectiveGpuCount > 1
      ? Number((0.9 + totalRawVram * 0.03).toFixed(2))
      : Number(Math.min(1.2, Math.max(0.5, totalRawVram * 0.045)).toFixed(2));

  const effectiveVramBudget = Number(
    Math.max(1, totalRawVram - osReserved).toFixed(2)
  );

  // Usable system RAM for CPU layer offload (leave ~18% or 4GB for OS + desktop apps)
  const osRamReserve = Math.max(4, hardware.systemRamGb * 0.18);
  const usableRam = Math.max(0, hardware.systemRamGb - osRamReserve);
  const effectiveTotalBudget = Number(
    (effectiveVramBudget + usableRam).toFixed(2)
  );

  let baseBandwidth =
    hardware.customBandwidthGbS ??
    (hardware.vramGb >= 48
      ? 1400
      : hardware.vramGb >= 32
        ? 1792
        : hardware.vramGb >= 24
          ? 1008
          : hardware.vramGb >= 16
            ? 736
            : hardware.vramGb >= 12
              ? 450
              : 270);

  if (!hardware.customBandwidthGbS && hardware.accelerator === "amd_rocm") {
    baseBandwidth *= 0.85;
  }
  if (!hardware.customBandwidthGbS && hardware.accelerator === "intel_cpu") {
    baseBandwidth = hardware.vramGb >= 12 ? 320 : 85;
  }
  if (effectiveGpuCount > 1) {
    baseBandwidth *= 1.35;
  }

  return {
    totalRawVramGb: totalRawVram,
    osReservedVramGb: osReserved,
    effectiveVramBudgetGb: effectiveVramBudget,
    effectiveTotalBudgetGb: effectiveTotalBudget,
    memoryBandwidthGbS: Math.round(baseBandwidth),
  };
}

/**
 * Calculates KV cache memory in GB for a given model, context length, and KV precision (FP16 vs Q8_0).
 * Formula: 2 (K+V) * layers * kvHeads * headDim * bytesPerElement * contextTokens
 */
export function calculateKvCacheGb(
  model: ModelEntry,
  requestedContext: ContextLengthOption,
  hardware: HardwareProfile
): { kvCacheGb: number; effectiveContextUsed: number; contextCapped: boolean } {
  const effectiveContextUsed = Math.min(requestedContext, model.contextWindow);
  const contextCapped = requestedContext > model.contextWindow;

  // FP16 = 2.0 bytes/elem; Q8_0 cuts KV cache VRAM by ~48% (1.04 bytes/elem including block scales)
  const bytesPerElem = hardware.kvCachePrecision === "q8_0" ? 1.04 : 2.0;

  const { layers, kvHeads, headDim } = model.kvSpecs;
  const bytesPerToken = 2 * layers * kvHeads * headDim * bytesPerElem;
  const totalBytes = bytesPerToken * effectiveContextUsed;
  const kvCacheGb = Number((totalBytes / 1024 ** 3).toFixed(2));

  return { kvCacheGb, effectiveContextUsed, contextCapped };
}

/**
 * Estimates backend scratch/compute buffer overhead in GB (accounting for Flash Attention -fa on).
 */
function calculateBackendOverheadGb(
  model: ModelEntry,
  hardware: HardwareProfile,
  effectiveContext: number
): number {
  const baseCompute =
    hardware.backend === "vllm"
      ? 1.15
      : hardware.backend === "lm_studio"
        ? 0.4
        : 0.2;
  const contextFactor =
    effectiveContext >= 131072 ? 0.35 : effectiveContext >= 32768 ? 0.1 : 0.05;
  const paramFactor = model.totalParamsB > 100 ? 0.45 : model.totalParamsB > 30 ? 0.2 : 0.05;
  return Number((baseCompute + contextFactor + paramFactor).toFixed(2));
}

export function evaluateModelFit(
  model: ModelEntry,
  hardware: HardwareProfile
): FitEvaluation {
  const budgets = getMemoryBudgets(hardware);
  const { kvCacheGb, effectiveContextUsed, contextCapped } = calculateKvCacheGb(
    model,
    hardware.contextLength,
    hardware
  );
  const overheadGb = calculateBackendOverheadGb(
    model,
    hardware,
    effectiveContextUsed
  );

  const quantBreakdown: QuantFitCandidate[] = QUANT_SPECS.map((spec) => {
    // Weights in GiB: totalParamsB * 1e9 * (bitsPerWeight / 8) / 1024^3
    const weightsGb = Number(
      ((model.totalParamsB * 1e9 * (spec.bitsPerWeight / 8)) / 1024 ** 3).toFixed(2)
    );
    const totalMemoryGb = Number((weightsGb + kvCacheGb + overheadGb).toFixed(2));
    const fitsVram = totalMemoryGb <= budgets.effectiveVramBudgetGb;
    const fitsTotalMemory = totalMemoryGb <= budgets.effectiveTotalBudgetGb;

    return {
      quant: spec.name,
      bitsPerWeight: spec.bitsPerWeight,
      qualityPenalty: spec.qualityPenalty,
      weightsGb,
      kvCacheGb,
      overheadGb,
      totalMemoryGb,
      fitsVram,
      fitsTotalMemory,
    };
  });

  // 1. Try highest quant that fits fully in VRAM (Full GPU Offload)
  const bestFullVram = quantBreakdown.find((q) => q.fitsVram);
  // 2. For partial CPU offload, prefer IQ4_XS if it achieves near-full (>=85%) VRAM fit, otherwise Q4_K_M / IQ4_XS / IQ3_XS
  const iq4Candidate = quantBreakdown.find(
    (q) => q.quant === "IQ4_XS" && q.fitsTotalMemory
  );
  const iq4OffloadPct = iq4Candidate
    ? Math.round(
        (Math.max(0, budgets.effectiveVramBudgetGb - iq4Candidate.kvCacheGb - iq4Candidate.overheadGb) /
          iq4Candidate.weightsGb) *
          100
      )
    : 0;

  const bestPartial =
    (iq4Candidate && iq4OffloadPct >= 82 ? iq4Candidate : undefined) ??
    quantBreakdown.find(
      (q) =>
        (q.quant === "Q4_K_M" || q.quant === "IQ4_XS" || q.quant === "IQ3_XS") &&
        q.fitsTotalMemory
    ) ??
    quantBreakdown.find((q) => q.fitsTotalMemory);

  const selected = bestFullVram ?? bestPartial ?? quantBreakdown[quantBreakdown.length - 1];

  let status: FitStatus;
  let statusLabel: string;
  let gpuOffloadPercent: number;

  if (bestFullVram) {
    status = "full_gpu";
    statusLabel = "Full GPU Offload (Fast)";
    gpuOffloadPercent = 100;
  } else if (
    hardware.accelerator !== "apple_silicon" &&
    selected.fitsTotalMemory
  ) {
    status = "partial_offload";
    statusLabel = "Partial CPU Offload (Slower)";
    const availableForWeights = Math.max(
      0,
      budgets.effectiveVramBudgetGb - selected.kvCacheGb - selected.overheadGb
    );
    gpuOffloadPercent = Math.max(
      5,
      Math.min(95, Math.round((availableForWeights / selected.weightsGb) * 100))
    );
  } else {
    status = "too_large";
    statusLabel = "Too Large";
    gpuOffloadPercent = 0;
  }

  // Estimate decode tokens/sec using activeParamsB (MoE advantage!) and offload penalty
  const activeWeightBytesGb =
    (model.activeParamsB * 1e9 * (selected.bitsPerWeight / 8)) / 1024 ** 3;
  // Typical real-world memory bandwidth utilization factor (~65% for llama.cpp/Ollama, ~72% vLLM)
  const bwEfficiency = hardware.backend === "vllm" ? 0.72 : 0.64;
  let rawGpuTokPerSec =
    (budgets.memoryBandwidthGbS * bwEfficiency) / Math.max(0.6, activeWeightBytesGb);

  // Context length slightly reduces decode speed due to KV attention bandwidth
  const kvPenalty =
    effectiveContextUsed >= 131072 ? 0.72 : effectiveContextUsed >= 32768 ? 0.88 : 1;
  rawGpuTokPerSec *= kvPenalty;

  let estimatedTokPerSec: number;
  if (status === "full_gpu") {
    estimatedTokPerSec = Math.max(2, Math.round(rawGpuTokPerSec));
  } else if (status === "partial_offload") {
    // CPU DDR4/DDR5 bandwidth (~50-85 GB/s) bottlenecks the offloaded fraction
    const cpuFrac = (100 - gpuOffloadPercent) / 100;
    const cpuBw = hardware.systemRamGb >= 64 ? 75 : 52;
    const effectiveBw =
      1 /
      ((gpuOffloadPercent / 100) / Math.max(100, budgets.memoryBandwidthGbS * bwEfficiency) +
        cpuFrac / (cpuBw * 0.7));
    estimatedTokPerSec = Math.max(
      1,
      Number((effectiveBw / Math.max(0.6, activeWeightBytesGb) * kvPenalty).toFixed(1))
    );
  } else {
    estimatedTokPerSec = 0;
  }

  const vramUtilizationPercent = Math.min(
    100,
    Math.round((selected.totalMemoryGb / budgets.effectiveVramBudgetGb) * 100)
  );

  const mathExplanation =
    model.architecture === "moe"
      ? `All ${model.totalParamsB}B weights (${selected.weightsGb} GB @ ${selected.quant}) + ${selected.kvCacheGb} GB KV cache (${(effectiveContextUsed / 1000).toFixed(0)}K ctx) + ${selected.overheadGb} GB runtime = ${selected.totalMemoryGb} GB. Only ${model.activeParamsB}B active params execute per token, yielding ~${estimatedTokPerSec} tok/s.`
      : `${model.totalParamsB}B dense weights (${selected.weightsGb} GB @ ${selected.quant}) + ${selected.kvCacheGb} GB KV cache (${(effectiveContextUsed / 1000).toFixed(0)}K ctx) + ${selected.overheadGb} GB runtime = ${selected.totalMemoryGb} GB against ${budgets.effectiveVramBudgetGb} GB usable ${hardware.accelerator === "apple_silicon" ? "Unified GPU" : "VRAM"} budget.`;

  return {
    status,
    statusLabel,
    recommendedQuant: selected.quant,
    weightsGb: selected.weightsGb,
    kvCacheGb: selected.kvCacheGb,
    overheadGb: selected.overheadGb,
    osReservedGb: budgets.osReservedVramGb,
    totalRequiredGb: selected.totalMemoryGb,
    effectiveVramBudgetGb: budgets.effectiveVramBudgetGb,
    effectiveTotalBudgetGb: budgets.effectiveTotalBudgetGb,
    effectiveContextUsed,
    contextCapped,
    gpuOffloadPercent,
    estimatedTokPerSec,
    vramUtilizationPercent,
    quantBreakdown,
    mathExplanation,
  };
}

export function scoreAndExplainModel(
  model: ModelEntry,
  hardware: HardwareProfile,
  useCase: UseCaseKey,
  priority: RankingPriority = "balanced"
): EvaluatedModel {
  const fit = evaluateModelFit(model, hardware);

  // Base capability score for selected use case
  let rawCapability = model.benchmarks[useCase === "fast" ? "general" : useCase];
  if (useCase === "fast") {
    rawCapability = Math.round(
      model.benchmarks.speedTier * 0.6 + model.benchmarks.general * 0.4
    );
  }

  const quantLookup: Record<
    RankingPriority,
    Record<QuantName, number>
  > = {
    max_intelligence: {
      Q8_0: 4,
      Q6_K: 3,
      Q5_K_M: 2,
      Q4_K_M: 0,
      IQ4_XS: -1,
      IQ3_XS: -3,
    },
    balanced: {
      Q8_0: 3,
      Q6_K: 2,
      Q5_K_M: 1,
      Q4_K_M: -1,
      IQ4_XS: -2,
      IQ3_XS: -4,
    },
    max_speed: {
      Q8_0: 2,
      Q6_K: 1,
      Q5_K_M: 1,
      Q4_K_M: 0,
      IQ4_XS: -1,
      IQ3_XS: -3,
    },
  };

  let capabilityPoints = 0;
  let speedPoints = 0;
  let fitPoints = 0;
  let headroomPoints = 0;
  let verifiedPoints = 0;
  const quantPoints = quantLookup[priority][fit.recommendedQuant];

  if (priority === "max_intelligence") {
    capabilityPoints = Math.round(rawCapability * 0.88);
    speedPoints =
      fit.estimatedTokPerSec > 0
        ? Math.min(4, Math.max(0, Math.round(fit.estimatedTokPerSec * 0.02)))
        : 0;
    fitPoints =
      fit.status === "full_gpu"
        ? 12
        : fit.status === "partial_offload"
          ? fit.gpuOffloadPercent >= 85
            ? 2
            : fit.gpuOffloadPercent >= 65
              ? -8
              : -20
          : -55;
    verifiedPoints = model.source === "hf_live" ? 0 : 2;
  } else if (priority === "max_speed") {
    capabilityPoints = Math.round(rawCapability * 0.48);
    speedPoints =
      fit.estimatedTokPerSec > 0
        ? Math.min(28, Math.round(Math.log2(1 + fit.estimatedTokPerSec) * 3.6))
        : 0;
    fitPoints =
      fit.status === "full_gpu"
        ? 14
        : fit.status === "partial_offload"
          ? -16
          : -60;
    if (fit.status === "full_gpu") {
      const headroomGb = Math.max(
        0,
        fit.effectiveVramBudgetGb - fit.totalRequiredGb
      );
      headroomPoints = Math.min(6, Math.round(headroomGb * 2.5));
    }
    verifiedPoints = model.source === "hf_live" ? 0 : 2;
  } else {
    // Balanced (Default): slight capability edge for Coding & Reasoning
    const capWeight =
      useCase === "coding" || useCase === "reasoning" ? 0.78 : 0.72;
    capabilityPoints = Math.round(rawCapability * capWeight);
    speedPoints =
      fit.estimatedTokPerSec > 0
        ? useCase === "fast"
          ? Math.min(18, Math.round(fit.estimatedTokPerSec * 0.22))
          : Math.min(10, Math.round(fit.estimatedTokPerSec * 0.08))
        : 0;
    fitPoints =
      fit.status === "full_gpu"
        ? 14
        : fit.status === "partial_offload"
          ? fit.gpuOffloadPercent >= 85
            ? 5
            : fit.gpuOffloadPercent >= 65
              ? -3
              : -14
          : -52;
    verifiedPoints = model.source === "hf_live" ? 0 : 3;
  }

  // Multimodal capability check when multimodal is selected
  const multimodalPoints =
    useCase === "multimodal"
      ? model.modalities.includes("vision") || model.modalities.includes("audio")
        ? 18
        : -45
      : 0;

  const rawTotal =
    capabilityPoints +
    quantPoints +
    speedPoints +
    fitPoints +
    headroomPoints +
    verifiedPoints +
    multimodalPoints;

  const matchScore = Math.max(1, Math.min(99, rawTotal));

  const scoreBreakdown: FitScoreBreakdown = {
    priority,
    rawCapability,
    capabilityPoints,
    quantPoints,
    quantLabel: fit.recommendedQuant,
    speedPoints,
    fitPoints,
    headroomPoints,
    verifiedPoints,
    multimodalPoints,
    total: matchScore,
  };

  // Build dynamic "Why this fits your rig" explanation
  const rigLabel =
    hardware.accelerator === "apple_silicon"
      ? `${hardware.vramGb}GB Unified Memory`
      : `${hardware.multiGpu ? `${hardware.gpuCount}×${hardware.vramGb}GB` : `${hardware.vramGb}GB`} VRAM`;

  const useCaseNames: Record<UseCaseKey, string> = {
    coding: "Coding & Agentic Work",
    reasoning: "Reasoning & Math",
    general: "General Chat & Writing",
    multimodal: "Multimodal (Vision / Audio)",
    fast: "Fast / Low-Latency",
  };

  let whyHeadline: string;
  if (fit.status === "full_gpu") {
    whyHeadline = `Runs fully in ${rigLabel} at ${fit.recommendedQuant} (${fit.totalRequiredGb} GB used) for ~${fit.estimatedTokPerSec} tok/s.`;
  } else if (fit.status === "partial_offload") {
    whyHeadline = `Spills ${100 - fit.gpuOffloadPercent}% of layers to ${hardware.systemRamGb}GB system RAM at ${fit.recommendedQuant} (~${fit.estimatedTokPerSec} tok/s).`;
  } else {
    whyHeadline = `Exceeds your ${fit.effectiveTotalBudgetGb} GB combined memory budget (${fit.totalRequiredGb} GB needed even at IQ3_XS).`;
  }

  const whyReasons: string[] = [];

  if (fit.status === "full_gpu") {
    const headroom = Number((fit.effectiveVramBudgetGb - fit.totalRequiredGb).toFixed(1));
    whyReasons.push(
      `Clean ${fit.recommendedQuant} fit with ${headroom} GB headroom left after reserving ${fit.kvCacheGb} GB for ${(fit.effectiveContextUsed / 1000).toFixed(0)}K KV cache.`
    );
  } else if (fit.status === "partial_offload") {
    whyReasons.push(
      `Only ${fit.gpuOffloadPercent}% of model weights fit on GPU alongside your ${(fit.effectiveContextUsed / 1000).toFixed(0)}K KV cache—lowering context or choosing a smaller quant restores speed.`
    );
  } else {
    whyReasons.push(
      `Requires ${fit.totalRequiredGb} GB total (${fit.weightsGb} GB weights + ${fit.kvCacheGb} GB KV cache), which exceeds your ${rigLabel} + ${hardware.systemRamGb}GB RAM setup.`
    );
  }

  if (model.architecture === "moe") {
    whyReasons.push(
      `MoE architecture loads all ${model.totalParamsB}B weights in memory but activates only ${model.activeParamsB}B per token—delivering small-model decode speed (~${fit.estimatedTokPerSec} tok/s) with large-model knowledge.`
    );
  } else {
    whyReasons.push(
      `Dense ${model.totalParamsB}B architecture ensures predictable per-token quality without expert routing variance.`
    );
  }

  const primaryBench =
    useCase === "fast" ? model.benchmarks.speedTier : model.benchmarks[useCase];
  whyReasons.push(
    `Scores ${primaryBench}/100 on ${useCaseNames[useCase]} benchmarks${fit.contextCapped ? ` (model context capped at ${(fit.effectiveContextUsed / 1000).toFixed(0)}K)` : ""}.`
  );

  if (
    model.id.includes("qwen3.8-27b") ||
    (model.totalParamsB >= 26 && model.totalParamsB <= 28 && !hardware.multiGpu && hardware.vramGb <= 16)
  ) {
    const qwenUpgrade = model.id.includes("qwen3.8-27b")
      ? "Qwen 3.8 27B upgrades over Qwen 3.6 with 262K native context, toggleable thinking mode, and stronger coding/multimodal accuracy. "
      : "";
    const offloadNote =
      fit.status === "full_gpu"
        ? `fits 100% on your 16GB GPU at ${fit.recommendedQuant} (or use IQ4_XS at 8K context / smart partial offload at 32K+)`
        : `runs smart partial GPU offload (${fit.gpuOffloadPercent}% GPU) at ${fit.recommendedQuant} (or fits 100% on GPU at 8K context with IQ4_XS)`;
    whyReasons.push(
      `${qwenUpgrade}On 16GB VRAM + ${hardware.systemRamGb}GB RAM, it ${offloadNote}—trading raw tok/s for frontier 27B intelligence.`
    );
  }

  if (model.isUncensored) {
    const kindText =
      model.uncensoredKind === "uncensored_finetune"
        ? "Uncensored fine-tune variant (retrained on unfiltered instruction/chat corpora)"
        : "Abliterated variant (refusal direction orthogonalized/removed while preserving base reasoning & coding weights)";
    whyReasons.push(
      `${kindText}. Tip: verify the GGUF chat template / stop tokens in llama.cpp or Ollama Modelfile on community uploads before running agentic tool loops.`
    );
  }

  if (hardware.accelerator === "amd_rocm") {
    whyReasons.push(
      "AMD RDNA tip: Vulkan (ggml-vulkan) offers the lowest-friction Windows setup and strong decode throughput on RDNA 3 GPUs without requiring the ROCm SDK."
    );
  }

  const runCommands = buildRunCommands(model, fit, hardware);

  return {
    model,
    fit,
    matchScore,
    scoreBreakdown,
    runCommands,
    whyHeadline,
    whyReasons,
  };
}

/**
 * Generates dynamic run commands bound to the active recommendedQuant, context, Flash Attention, and KV cache precision.
 */
export function buildRunCommands(
  model: ModelEntry,
  fit: FitEvaluation,
  hardware: HardwareProfile
): ModelRunCommands {
  const quant = fit.recommendedQuant;
  const baseOllama = model.runCommands.ollama.trim();
  let ollamaCmd: string;

  if (baseOllama.includes("hf.co/")) {
    // Replace or append :QUANT on hf.co/<owner>/<repo>
    const stripped = baseOllama.replace(/:[^:\s]+$/, "");
    ollamaCmd = `${stripped}:${quant}`;
  } else {
    // Official Ollama tag e.g. "ollama run qwen3.8:27b" or "ollama run deepseek-v4:671b-q4_K_M"
    const stripped = baseOllama.replace(/-(?:[iI]?[qQ][0-9][^:\s]*)$/, "");
    ollamaCmd = stripped.includes(":")
      ? `${stripped}-${quant}`
      : `${stripped}:${quant}`;
  }

  const nglFlag =
    fit.status === "full_gpu"
      ? "99"
      : String(
          Math.max(
            8,
            Math.round((fit.gpuOffloadPercent / 100) * model.kvSpecs.layers)
          )
        );
  const kvFlags =
    hardware.kvCachePrecision === "q8_0" ? " -ctk q8_0 -ctv q8_0" : "";
  const llamaCppCmd = `llama-cli -hf ${model.ggufRepoId}:${quant} -c ${fit.effectiveContextUsed} -ngl ${nglFlag} -fa on${kvFlags}`;

  return {
    ollama: ollamaCmd,
    llamaCpp: llamaCppCmd,
    lmStudio: model.runCommands.lmStudio,
    vllm: model.runCommands.vllm,
  };
}
