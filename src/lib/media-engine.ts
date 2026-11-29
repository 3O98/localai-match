import {
  EvaluatedMediaModel,
  HardwareProfile,
  ImageUseCaseKey,
  MediaAppTab,
  MediaFitStatus,
  MediaModelEntry,
  MediaPrecision,
  MediaScoreBreakdown,
  RankingPriority,
  VideoUseCaseKey,
} from "@/types/models";
import { getMemoryBudgets } from "./vram-engine";

function formatDurationRange(seconds: number, modality: "image" | "video"): {
  label: string;
  plain: string;
} {
  if (seconds <= 0) {
    return {
      label: "Too Slow / OOM",
      plain: "Not practical on this hardware",
    };
  }
  if (modality === "image") {
    const low = Math.max(1, Math.round(seconds * 0.85));
    const high = Math.max(low + 1, Math.round(seconds * 1.2));
    return {
      label: `~${low}–${high} sec / image`,
      plain: `~${Math.round(seconds)} sec per 1024px image`,
    };
  }
  // Video (5s clip)
  if (seconds < 90) {
    const low = Math.max(15, Math.round(seconds * 0.85));
    const high = Math.round(seconds * 1.2);
    return {
      label: `~${low}–${high} sec / 5s clip`,
      plain: `~${Math.round(seconds)} sec per 5s clip`,
    };
  }
  const minsLow = Math.max(1, Number(((seconds * 0.85) / 60).toFixed(1)));
  const minsHigh = Number(((seconds * 1.2) / 60).toFixed(1));
  return {
    label: `~${minsLow}–${minsHigh} min / 5s clip`,
    plain: `~${Number((seconds / 60).toFixed(1))} min per 5s clip`,
  };
}

function buildMediaAppsAndQuickstart(
  model: MediaModelEntry,
  hardware: HardwareProfile,
  precision: MediaPrecision,
  status: MediaFitStatus
): {
  appTabs: MediaAppTab[];
  quickstartSteps: EvaluatedMediaModel["quickstartSteps"];
} {
  const repoSlug = model.hfRepoId.split("/")[1] || model.hfRepoId;

  if (hardware.accelerator === "amd_rocm") {
    const appTabs: MediaAppTab[] = [
      {
        id: "comfyui_rocm",
        label: "ComfyUI (ROCm)",
        command: `comfyui --use-pytorch-cross-attention # load ${model.hfRepoId} (${precision})`,
      },
      {
        id: "sd_next",
        label: "SD.Next",
        command: `sdnext --use-rocm --sdnq # pull ${model.hfRepoId}`,
      },
      {
        id: "sd_cpp",
        label: "sd.cpp (Vulkan)",
        command: `sd -m ${repoSlug}-${precision.replace(/\s+/g, "_")}.gguf --vulkan -p "cinematic lighting"`,
      },
    ];
    return {
      appTabs,
      quickstartSteps: {
        title: `How to Run ${model.name} on AMD Radeon`,
        appSummary: "ComfyUI Desktop (Native ROCm), SD.Next (ROCm + SDNQ), or stable-diffusion.cpp (Vulkan)",
        steps: [
          {
            title: "Pick your AMD runtime",
            detail:
              "For RX 7000/9000 cards, install ComfyUI Desktop (Native Windows ROCm) or SD.Next with ROCm/SDNQ. On older RX 5000/6000 GPUs, use ZLUDA or stable-diffusion.cpp with Vulkan.",
          },
          {
            title: `Download the ${precision} weights`,
            detail: `Fetch ${model.hfRepoId} (${precision} / GGUF) from Hugging Face into your models/diffusion_models or models/unet folder.`,
          },
          {
            title:
              status === "ram_offload"
                ? "Enable low-VRAM CPU offloading"
                : "Generate locally with zero CUDA dependencies",
            detail:
              status === "ram_offload"
                ? "Keep text encoders in system RAM (--lowvram) so diffusion weights stay on GPU."
                : "Your GPU fits the active weights directly—load the workflow template and click Queue Prompt.",
          },
        ],
      },
    };
  }

  if (hardware.accelerator === "apple_silicon") {
    const isVideo = model.modality === "video";
    const appTabs: MediaAppTab[] = isVideo
      ? [
          {
            id: "draw_things",
            label: "Draw Things",
            command: `open drawthings://import?model=${model.hfRepoId}`,
          },
          {
            id: "mlx_video",
            label: "mlx-video",
            command: `mlx-video --model ${model.hfRepoId} --quant ${precision === "FP16" ? "fp16" : "4bit"}`,
          },
          {
            id: "comfyui_mps",
            label: "ComfyUI (MPS)",
            command: `python main.py --force-fp16 # ${model.hfRepoId} (${precision})`,
          },
        ]
      : [
          {
            id: "draw_things",
            label: "Draw Things",
            command: `open drawthings://import?model=${model.hfRepoId}`,
          },
          {
            id: "mochi_diffusion",
            label: "Mochi Diffusion",
            command: `# Import CoreML / MLX bundle for ${model.hfRepoId} in Mochi Diffusion`,
          },
          {
            id: "comfyui_mps",
            label: "ComfyUI (MPS)",
            command: `python main.py --force-fp16 # ${model.hfRepoId} (${precision})`,
          },
        ];

    return {
      appTabs,
      quickstartSteps: {
        title: `How to Run ${model.name} on Apple Silicon`,
        appSummary: isVideo
          ? "Draw Things (macOS App Store), mlx-video, or ComfyUI (MPS)"
          : "Draw Things (easiest native Mac UI), Mochi Diffusion, or ComfyUI (MPS)",
        steps: [
          {
            title: "Install Draw Things or MLX runtime",
            detail:
              "For one-click setup on macOS, download Draw Things (free on the Mac App Store). Power users can run mlx-video or ComfyUI with Metal (MPS).",
          },
          {
            title: "Select the model inside the app",
            detail: `Search for ${model.name} (${model.hfRepoId}) in Draw Things' built-in Model Downloader at ${precision}.`,
          },
          {
            title: "Generate using Unified Memory",
            detail:
              "macOS automatically shares your Unified Memory pool between GPU and CPU—close memory-heavy browser tabs before rendering large video clips.",
          },
        ],
      },
    };
  }

  if (hardware.accelerator === "intel_cpu") {
    const appTabs: MediaAppTab[] = [
      {
        id: "sd_next_ov",
        label: "SD.Next (OpenVINO)",
        command: `sdnext --use-openvino # load ${model.hfRepoId} (${precision})`,
      },
      {
        id: "sd_cpp_cpu",
        label: "sd.cpp",
        command: `sd -m ${repoSlug}-${precision.replace(/\s+/g, "_")}.gguf -t 8 -p "studio photo"`,
      },
      {
        id: "comfy_cpu",
        label: "ComfyUI (IPEX)",
        command: `python main.py --cpu # or Intel IPEX for Arc GPUs (${model.hfRepoId})`,
      },
    ];
    return {
      appTabs,
      quickstartSteps: {
        title: `How to Run ${model.name} on Intel Arc / CPU`,
        appSummary: "SD.Next (OpenVINO / IPEX) or stable-diffusion.cpp",
        steps: [
          {
            title: "Use OpenVINO / IPEX or sd.cpp",
            detail:
              "Install SD.Next with Intel OpenVINO/IPEX enabled, or download stable-diffusion.cpp for quantized GGUF execution.",
          },
          {
            title: "Stick to lightweight quantized models",
            detail: `Use ${precision} weights (${model.hfRepoId}) and keep image resolution at 768–1024px for reasonable wait times.`,
          },
          {
            title: "Avoid heavy multi-billion video models on CPU",
            detail:
              "Large DiT video generation takes orders of magnitude longer without high-bandwidth GPU VRAM—use lightweight image models locally.",
          },
        ],
      },
    };
  }

  // NVIDIA CUDA
  const isLowVramVideo =
    model.modality === "video" &&
    (hardware.vramGb <= 16 || status === "ram_offload");
  const appTabs: MediaAppTab[] =
    model.modality === "video"
      ? [
          {
            id: "comfyui_cuda",
            label: "ComfyUI",
            command: `comfyui --fast fp8_matrix_mult # ${model.hfRepoId} (${precision})`,
          },
          {
            id: "wangp",
            label: isLowVramVideo ? "WanGP (Low VRAM)" : "WanGP",
            command: `python wgp.py --profile ${hardware.vramGb <= 12 ? "4" : "3"} # ${model.hfRepoId} (${precision})`,
          },
          {
            id: "swarmui",
            label: "SwarmUI",
            command: `swarmui --model ${repoSlug} --precision ${precision}`,
          },
        ]
      : [
          {
            id: "comfyui_cuda",
            label: "ComfyUI",
            command: `comfyui --fast fp8_matrix_mult # ${model.hfRepoId} (${precision})`,
          },
          {
            id: "forge_neo",
            label: "Forge Neo",
            command: `forge --cuda-malloc --fp8 # ${model.hfRepoId} (${precision})`,
          },
          {
            id: "swarmui",
            label: "SwarmUI",
            command: `swarmui --model ${repoSlug} --precision ${precision}`,
          },
        ];

  return {
    appTabs,
    quickstartSteps: {
      title: `How to Run ${model.name} on NVIDIA CUDA`,
      appSummary:
        model.modality === "video"
          ? "ComfyUI, WanGP (for 8–16GB video offloading), or SwarmUI"
          : "ComfyUI, Forge Neo, or SwarmUI with FP8 / SageAttention",
      steps: [
        {
          title:
            model.modality === "video" && hardware.vramGb <= 16
              ? "Install ComfyUI or WanGP"
              : "Install ComfyUI, Forge Neo, or SwarmUI",
          detail:
            model.modality === "video" && hardware.vramGb <= 16
              ? "WanGP or ComfyUI with block-swapping enables smooth 720p video generation on 8–16GB NVIDIA cards."
              : "Install ComfyUI Desktop (or Forge Neo / SwarmUI) with PyTorch CUDA and FlashAttention/SageAttention enabled.",
        },
        {
          title: `Grab ${precision} weights from Hugging Face`,
          detail: `Download ${model.hfRepoId} (${precision}) into models/diffusion_models and pair with the matching text encoder & VAE.`,
        },
        {
          title: "Run with CUDA acceleration",
          detail:
            "Select the built-in workflow template, verify precision matches your card, and click Generate.",
        },
      ],
    },
  };
}

export function evaluateMediaModel(
  model: MediaModelEntry,
  hardware: HardwareProfile,
  useCase: ImageUseCaseKey | VideoUseCaseKey,
  priority: RankingPriority = "balanced"
): EvaluatedMediaModel {
  const budgets = getMemoryBudgets(hardware);
  const vramBudget = budgets.effectiveVramBudgetGb;
  const totalBudget = budgets.effectiveTotalBudgetGb;
  const isApple = hardware.accelerator === "apple_silicon";
  const isAmd = hardware.accelerator === "amd_rocm";
  const isIntelCpu = hardware.accelerator === "intel_cpu";
  const isNvidia = hardware.accelerator === "nvidia_cuda";

  // Select best vendor-compatible precision and footprint
  const { fp16Gb, fp8Gb, q4Gb, activationPeakGb, minRamOffloadTotalGb } =
    model.vramProfiles;

  let recommendedPrecision: MediaPrecision;
  let activeModelGb: number;
  let precisionPenalty = 0;

  if (isNvidia) {
    if (fp16Gb + activationPeakGb <= vramBudget) {
      recommendedPrecision = "BF16";
      activeModelGb = fp16Gb;
      precisionPenalty = 0;
    } else if (fp8Gb + activationPeakGb <= vramBudget) {
      recommendedPrecision = "FP8";
      activeModelGb = fp8Gb;
      precisionPenalty = 1;
    } else if (q4Gb + activationPeakGb <= vramBudget) {
      recommendedPrecision = hardware.vramGb >= 16 ? "NVFP4" : "GGUF Q4_K_M";
      activeModelGb = q4Gb;
      precisionPenalty = 3;
    } else if (fp8Gb + activationPeakGb <= totalBudget) {
      recommendedPrecision = "FP8";
      activeModelGb = fp8Gb;
      precisionPenalty = 2;
    } else {
      recommendedPrecision = "GGUF Q4_K_M";
      activeModelGb = q4Gb;
      precisionPenalty = 4;
    }
  } else if (isAmd) {
    // AMD NEVER recommends NVFP4 or CUDA-exclusive kernels
    if (fp16Gb + activationPeakGb <= vramBudget) {
      recommendedPrecision = "BF16";
      activeModelGb = fp16Gb;
      precisionPenalty = 0;
    } else if (fp8Gb + activationPeakGb <= vramBudget) {
      recommendedPrecision = "GGUF Q8_0";
      activeModelGb = fp8Gb;
      precisionPenalty = 1.5;
    } else if (q4Gb + activationPeakGb <= vramBudget) {
      recommendedPrecision = model.modality === "image" ? "SDNQ" : "GGUF Q4_K_M";
      activeModelGb = q4Gb;
      precisionPenalty = 3.5;
    } else {
      recommendedPrecision = "GGUF Q4_K_M";
      activeModelGb = q4Gb;
      precisionPenalty = 4;
    }
  } else if (isApple) {
    if (fp16Gb + activationPeakGb <= vramBudget) {
      recommendedPrecision = "FP16";
      activeModelGb = fp16Gb;
      precisionPenalty = 0;
    } else if (fp8Gb + activationPeakGb <= vramBudget) {
      recommendedPrecision = "FP8";
      activeModelGb = fp8Gb;
      precisionPenalty = 1.5;
    } else {
      recommendedPrecision = "GGUF Q4_K_M";
      activeModelGb = q4Gb;
      precisionPenalty = 4;
    }
  } else {
    // Intel Arc / CPU Only
    if (q4Gb + activationPeakGb <= vramBudget && hardware.vramGb >= 8) {
      recommendedPrecision = "SDNQ";
      activeModelGb = q4Gb;
      precisionPenalty = 3;
    } else {
      recommendedPrecision = "GGUF Q4_K_M";
      activeModelGb = q4Gb;
      precisionPenalty = 5;
    }
  }

  const totalNeeded = Number((activeModelGb + activationPeakGb).toFixed(1));
  const heavyVideoOnIntel =
    isIntelCpu &&
    model.modality === "video" &&
    (model.totalParamsB >= 8 || model.baseSecPerUnit >= 90 || q4Gb >= 8);

  let status: MediaFitStatus;
  let statusLabel: string;
  let vramUsedGb: number;
  let ramOffloadGb: number;

  if (heavyVideoOnIntel) {
    status = "too_heavy";
    statusLabel = "Not Recommended (Too Slow)";
    vramUsedGb = Math.min(vramBudget, totalNeeded);
    ramOffloadGb = Number(Math.max(0, totalNeeded - vramBudget).toFixed(1));
  } else if (totalNeeded <= vramBudget * 0.92) {
    status = "fits_vram";
    statusLabel = "Fits in VRAM";
    vramUsedGb = totalNeeded;
    ramOffloadGb = 0;
  } else if (totalNeeded <= vramBudget) {
    status = "tight_fit";
    statusLabel = "Tight Fit";
    vramUsedGb = totalNeeded;
    ramOffloadGb = 0;
  } else if (
    !isApple &&
    totalNeeded <= totalBudget &&
    hardware.systemRamGb >= minRamOffloadTotalGb * 0.72
  ) {
    status = "ram_offload";
    statusLabel = "GPU + RAM Offload";
    vramUsedGb = Number((vramBudget * 0.94).toFixed(1));
    ramOffloadGb = Number(Math.max(0.5, totalNeeded - vramUsedGb).toFixed(1));
  } else {
    status = "too_heavy";
    statusLabel = "Too Heavy";
    vramUsedGb = Number(Math.min(vramBudget, totalNeeded).toFixed(1));
    ramOffloadGb = Number(Math.max(0, totalNeeded - vramUsedGb).toFixed(1));
  }

  // Realistic vendor & offload time multiplier
  const bandwidthFactor = Math.max(
    0.55,
    Math.min(2.2, 736 / Math.max(120, budgets.memoryBandwidthGbS))
  );
  let vendorMultiplier = 1.0;
  if (isAmd) {
    vendorMultiplier = model.modality === "video" ? 1.45 : 1.28;
  } else if (isApple) {
    vendorMultiplier = model.modality === "video" ? 2.15 : 1.85;
  } else if (isIntelCpu) {
    vendorMultiplier = model.modality === "video" ? 8.5 : 3.2;
  }

  const offloadPenalty =
    status === "ram_offload"
      ? model.modality === "video"
        ? 1.75
        : 1.55
      : status === "tight_fit"
        ? 1.15
        : status === "too_heavy"
          ? 4.0
          : 1.0;

  const estimatedSec =
    status === "too_heavy" && (heavyVideoOnIntel || totalNeeded > totalBudget)
      ? 0
      : Number(
          (
            model.baseSecPerUnit *
            bandwidthFactor *
            vendorMultiplier *
            offloadPenalty
          ).toFixed(1)
        );

  const { label: estimatedTimeLabel, plain: estimatedTimePlain } =
    formatDurationRange(estimatedSec, model.modality);

  // Vendor Compatibility Badge
  let vendorBadge: string;
  let vendorCompatible = true;
  if (isNvidia) {
    vendorBadge =
      recommendedPrecision === "FP8"
        ? "CUDA FP8 Optimal"
        : recommendedPrecision === "NVFP4"
          ? "CUDA NVFP4 Fast"
          : status === "ram_offload"
            ? "CUDA + WanGP Offload"
            : "CUDA BF16 Ready";
  } else if (isAmd) {
    vendorBadge =
      recommendedPrecision === "SDNQ"
        ? "AMD ROCm + SDNQ"
        : "AMD ROCm Ready";
  } else if (isApple) {
    vendorBadge = "Mac MLX / Draw Things";
  } else {
    if (heavyVideoOnIntel || status === "too_heavy") {
      vendorBadge = "Not Recommended (Too Slow)";
      vendorCompatible = false;
    } else {
      vendorBadge = "OpenVINO / CPU Mode";
    }
  }

  // Capability score for selected use case
  let rawCapability = model.benchmarks.quality;
  if (model.modality === "image") {
    const imgKey = useCase as ImageUseCaseKey;
    if (imgKey === "fast_low_vram") {
      rawCapability = Math.round(
        model.benchmarks.speedTier * 0.6 + model.benchmarks.quality * 0.4
      );
    } else if (typeof model.benchmarks[imgKey] === "number") {
      rawCapability = model.benchmarks[imgKey]!;
    }
  } else {
    const vidKey = useCase as VideoUseCaseKey;
    if (vidKey === "fast_low_vram") {
      rawCapability = Math.round(
        model.benchmarks.speedTier * 0.65 + model.benchmarks.quality * 0.35
      );
    } else if (vidKey === "synced_audio") {
      rawCapability = model.specs.hasAudio
        ? model.benchmarks.synced_audio ?? 90
        : 20;
    } else if (typeof model.benchmarks[vidKey] === "number") {
      rawCapability = model.benchmarks[vidKey]!;
    }
  }

  // Priority-aware score calculation
  let capabilityPoints = 0;
  let speedPoints = 0;
  let fitPoints = 0;
  const precisionPoints = Math.round(2 - precisionPenalty);
  const vendorPoints = vendorCompatible ? 2 : -18;

  if (priority === "max_intelligence") {
    capabilityPoints = Math.round(rawCapability * 0.85);
    speedPoints =
      estimatedSec > 0
        ? Math.min(4, Math.round((model.benchmarks.speedTier / 100) * 4))
        : 0;
    fitPoints =
      status === "fits_vram"
        ? 12
        : status === "tight_fit"
          ? 8
          : status === "ram_offload"
            ? 2
            : -48;
  } else if (priority === "max_speed") {
    capabilityPoints = Math.round(rawCapability * 0.48);
    const speedFactor =
      estimatedSec > 0
        ? model.modality === "image"
          ? Math.max(0, Math.min(28, Math.round(30 - estimatedSec * 0.75)))
          : Math.max(0, Math.min(28, Math.round(30 - estimatedSec / 12)))
        : 0;
    speedPoints = speedFactor;
    fitPoints =
      status === "fits_vram"
        ? 18
        : status === "tight_fit"
          ? 12
          : status === "ram_offload"
            ? -12
            : -55;
  } else {
    capabilityPoints = Math.round(rawCapability * 0.76);
    speedPoints =
      estimatedSec > 0
        ? Math.min(10, Math.round((model.benchmarks.speedTier / 100) * 10))
        : 0;
    fitPoints =
      status === "fits_vram"
        ? 14
        : status === "tight_fit"
          ? 10
          : status === "ram_offload"
            ? 1
            : -50;
  }

  const matchScore = Math.max(
    1,
    Math.min(
      99,
      capabilityPoints + precisionPoints + fitPoints + speedPoints + vendorPoints
    )
  );

  const scoreBreakdown: MediaScoreBreakdown = {
    priority,
    rawCapability,
    capabilityPoints,
    precisionPoints,
    precisionLabel: recommendedPrecision,
    fitPoints,
    speedPoints,
    vendorPoints,
    total: matchScore,
  };

  // Dynamic "Why this fits your rig"
  const rigLabel = isApple
    ? `${hardware.vramGb}GB Unified Memory`
    : `${hardware.multiGpu ? `${hardware.gpuCount}×${hardware.vramGb}GB` : `${hardware.vramGb}GB`} VRAM`;

  let whyHeadline: string;
  if (heavyVideoOnIntel) {
    whyHeadline = `Not recommended on Intel Arc / CPU Only—requires ${totalNeeded} GB and takes orders of magnitude longer without high-bandwidth VRAM.`;
  } else if (status === "fits_vram" || status === "tight_fit") {
    whyHeadline = `Fits cleanly in ${rigLabel} at ${recommendedPrecision} (${vramUsedGb} GB used) for ${estimatedTimePlain}.`;
  } else if (status === "ram_offload") {
    whyHeadline = `Runs via GPU + ${hardware.systemRamGb}GB system RAM offloading (${vramUsedGb} GB VRAM + ${ramOffloadGb} GB RAM) at ${recommendedPrecision}.`;
  } else {
    whyHeadline = `Exceeds your ${totalBudget} GB combined memory budget (${totalNeeded} GB needed even at ${recommendedPrecision}).`;
  }

  const whyReasons: string[] = [];
  if (status === "fits_vram" || status === "tight_fit") {
    whyReasons.push(
      `Loads active ${recommendedPrecision} weights (${activeModelGb} GB + ${activationPeakGb} GB activation buffer) within your ${vramBudget} GB usable GPU memory.`
    );
  } else if (status === "ram_offload") {
    whyReasons.push(
      `Streams ${ramOffloadGb} GB of text encoders / inactive blocks from your ${hardware.systemRamGb}GB system RAM so diffusion layers stay GPU-resident.`
    );
  } else {
    whyReasons.push(
      `Requires ${totalNeeded} GB total (${activeModelGb} GB weights + ${activationPeakGb} GB activation headroom), exceeding available memory.`
    );
  }

  if (isAmd) {
    whyReasons.push(
      "AMD Radeon note: Avoids CUDA-only NVFP4 kernels—uses GGUF / SDNQ / BF16. RX 7000/9000 cards run native Windows ROCm cleanly; older RX 5000/6000 cards can use ZLUDA or Vulkan."
    );
  } else if (isApple) {
    whyReasons.push(
      `Apple Silicon Unified Memory handles ${model.totalParamsB}B weights via Draw Things or MLX without discrete VRAM ceilings (~${estimatedTimePlain}).`
    );
  } else if (isIntelCpu) {
    whyReasons.push(
      model.modality === "video"
        ? "Intel Arc / CPU mode is heavily bottlenecked on multi-frame temporal attention—switch to an image model or 12GB+ NVIDIA/AMD GPU for video."
        : "Configured for OpenVINO / IPEX (SD.Next) or quantized GGUF via stable-diffusion.cpp."
    );
  } else {
    whyReasons.push(
      `Optimal CUDA path (${recommendedPrecision}) with FlashAttention / SageAttention support${model.modality === "video" && hardware.vramGb <= 16 ? " and WanGP / ComfyUI block offloading" : ""}.`
    );
  }

  if (model.licenseNote) {
    whyReasons.push(model.licenseNote);
  }

  const { appTabs, quickstartSteps } = buildMediaAppsAndQuickstart(
    model,
    hardware,
    recommendedPrecision,
    status
  );

  return {
    model,
    status,
    statusLabel,
    recommendedPrecision,
    vramUsedGb,
    ramOffloadGb,
    effectiveVramBudgetGb: vramBudget,
    estimatedTimeLabel,
    estimatedTimePlain,
    estimatedSec,
    vendorBadge,
    vendorCompatible,
    matchScore,
    scoreBreakdown,
    whyHeadline,
    whyReasons,
    appTabs,
    quickstartSteps,
  };
}
