import { MediaModelEntry } from "@/types/models";

export const MEDIA_MODELS: MediaModelEntry[] = [
  // ========================
  // IMAGE GENERATION MODELS
  // ========================
  {
    id: "flux-2-dev",
    name: "FLUX.2 Dev",
    modality: "image",
    provider: "Black Forest Labs",
    hfRepoId: "black-forest-labs/FLUX.2-dev",
    license: "FLUX Non-Commercial",
    archLabel: "DiT Flow (32B / Mistral text enc)",
    totalParamsB: 32,
    specs: {
      defaultRes: "1024×1024",
      maxRes: "2048×2048",
    },
    vramProfiles: {
      fp16Gb: 23.5,
      fp8Gb: 14.2,
      q4Gb: 9.8,
      activationPeakGb: 2.2,
      minRamOffloadTotalGb: 22,
    },
    benchmarks: {
      photorealism: 96,
      typography: 91,
      anime: 84,
      uncensored_creative: 68,
      quality: 96,
      speedTier: 64,
    },
    baseSecPerUnit: 16,
    tradeoffs: {
      summary:
        "Cinematic flagship image generator with exceptional lighting, anatomy, and prompt adherence across 1024–2048px.",
      bestFor: [
        "Cinematic photorealism, complex multi-subject scenes, and 24GB FP8/BF16 rigs",
        "12–16GB GPUs using GGUF Q4_K_M / FP8 with ComfyUI text-encoder offloading",
      ],
      losesWhen: [
        "Strict commercial licensing is required without a BFL license",
        "8GB GPUs where heavy CPU offloading slows iterations",
      ],
    },
    tags: ["image", "photorealism", "flux", "dit", "gguf", "fp8"],
  },
  {
    id: "flux-2-klein",
    name: "FLUX.2 Klein (Distilled)",
    modality: "image",
    provider: "Black Forest Labs",
    hfRepoId: "black-forest-labs/FLUX.2-klein-9b",
    license: "Apache-2.0",
    archLabel: "Distilled DiT (4–8 steps)",
    totalParamsB: 9,
    specs: {
      defaultRes: "1024×1024",
      maxRes: "1536×1536",
    },
    vramProfiles: {
      fp16Gb: 13.8,
      fp8Gb: 8.6,
      q4Gb: 6.1,
      activationPeakGb: 1.5,
      minRamOffloadTotalGb: 14,
    },
    benchmarks: {
      photorealism: 89,
      typography: 85,
      anime: 82,
      uncensored_creative: 70,
      quality: 88,
      speedTier: 92,
    },
    baseSecPerUnit: 5,
    tradeoffs: {
      summary:
        "Apache-2.0 distilled FLUX.2 variant generating crisp 1024px images in 4–8 steps on 8–12GB VRAM.",
      bestFor: [
        "8–12GB gaming laptops & 16GB desktops needing sub-6s iteration",
        "Commercial projects needing Apache-2.0 clearance",
      ],
      losesWhen: [
        "Micro-detail texture richness vs full FLUX.2 Dev or Hunyuan Image 3.0",
      ],
    },
    tags: ["image", "fast", "flux", "apache-2.0", "8gb-fit"],
  },
  {
    id: "qwen-image-2-1",
    name: "Qwen-Image 2.1",
    modality: "image",
    provider: "Alibaba Qwen",
    hfRepoId: "Qwen/Qwen-Image-2.1",
    license: "Apache-2.0",
    archLabel: "MMDiT (20B + Qwen-VL enc)",
    totalParamsB: 20,
    specs: {
      defaultRes: "1024×1024",
      maxRes: "2048×2048",
    },
    vramProfiles: {
      fp16Gb: 22.0,
      fp8Gb: 13.4,
      q4Gb: 9.2,
      activationPeakGb: 2.0,
      minRamOffloadTotalGb: 20,
    },
    benchmarks: {
      photorealism: 91,
      typography: 95,
      anime: 87,
      uncensored_creative: 66,
      quality: 93,
      speedTier: 70,
    },
    baseSecPerUnit: 13,
    tradeoffs: {
      summary:
        "Apache-2.0 generalist with top-tier bilingual typography, instruction-driven editing, and clean 12–16GB quantized fit.",
      bestFor: [
        "Commercial design, multilingual posters, and precision image editing",
        "16GB GPUs via FP8 / GGUF Q4_K_M without sacrificing text accuracy",
      ],
      losesWhen: [
        "Uncensored artistic exploration (stock safety filters apply)",
      ],
    },
    tags: ["image", "typography", "editing", "apache-2.0", "qwen"],
  },
  {
    id: "ideogram-4-0-open",
    name: "Ideogram 4.0 Quality (Open)",
    modality: "image",
    provider: "Ideogram Open",
    hfRepoId: "ideogram-ai/ideogram-4.0-quality-open",
    license: "Apache-2.0",
    archLabel: "Layout-Aware DiT (24B)",
    totalParamsB: 24,
    specs: {
      defaultRes: "1024×1024",
      maxRes: "2048×2048",
    },
    vramProfiles: {
      fp16Gb: 24.5,
      fp8Gb: 15.2,
      q4Gb: 10.6,
      activationPeakGb: 2.2,
      minRamOffloadTotalGb: 24,
    },
    benchmarks: {
      photorealism: 90,
      typography: 99,
      anime: 83,
      uncensored_creative: 62,
      quality: 94,
      speedTier: 66,
    },
    baseSecPerUnit: 15,
    tradeoffs: {
      summary:
        "Unrivaled local typography, logo kerning, and graphic-design layout fidelity—built for posters and branding.",
      bestFor: [
        "Posters, UI mockups, product labels, and multi-line clean typography",
        "16GB–24GB+ rigs running FP8 or GGUF Q4_K_M",
      ],
      losesWhen: [
        "8GB GPUs or ultra-fast batching workflows",
      ],
    },
    tags: ["image", "typography", "design", "branding", "apache-2.0"],
  },
  {
    id: "hunyuan-image-3-0",
    name: "Hunyuan Image 3.0",
    modality: "image",
    provider: "Tencent Hunyuan",
    hfRepoId: "tencent/HunyuanImage-3.0",
    license: "Tencent Community",
    archLabel: "High-Res DiT (26B)",
    totalParamsB: 26,
    specs: {
      defaultRes: "1024×1024",
      maxRes: "2048×2048",
    },
    vramProfiles: {
      fp16Gb: 26.0,
      fp8Gb: 16.0,
      q4Gb: 11.2,
      activationPeakGb: 2.3,
      minRamOffloadTotalGb: 24,
    },
    benchmarks: {
      photorealism: 97,
      typography: 88,
      anime: 85,
      uncensored_creative: 64,
      quality: 96,
      speedTier: 60,
    },
    baseSecPerUnit: 18,
    tradeoffs: {
      summary:
        "Studio-grade photorealism leader with rich skin textures, natural depth-of-field, and strong Asian & global aesthetics.",
      bestFor: [
        "Portrait photography, editorial realism, and 24GB+ GPUs (or 16GB w/ GGUF + RAM offload)",
      ],
      losesWhen: [
        "Low-VRAM 8GB–12GB cards where large DiT weights spill heavily to RAM",
      ],
    },
    tags: ["image", "photorealism", "hunyuan", "24gb-ideal"],
  },
  {
    id: "hidream-o1-image",
    name: "HiDream O1 Image",
    modality: "image",
    provider: "HiDream AI",
    hfRepoId: "HiDream-ai/HiDream-O1-Full",
    license: "MIT",
    archLabel: "Sparse MoE DiT (17B)",
    totalParamsB: 17,
    specs: {
      defaultRes: "1024×1024",
      maxRes: "2048×2048",
    },
    vramProfiles: {
      fp16Gb: 21.0,
      fp8Gb: 12.8,
      q4Gb: 8.8,
      activationPeakGb: 1.9,
      minRamOffloadTotalGb: 18,
    },
    benchmarks: {
      photorealism: 94,
      typography: 90,
      anime: 86,
      uncensored_creative: 70,
      quality: 93,
      speedTier: 74,
    },
    baseSecPerUnit: 12,
    tradeoffs: {
      summary:
        "MIT-licensed studio & product photography specialist that fits cleanly inside 12–16GB GPUs via FP8 or GGUF.",
      bestFor: [
        "E-commerce product shots, studio lighting, and permissive MIT commercial apps",
        "16GB GPUs running cleanly in VRAM without heavy RAM spillover",
      ],
      losesWhen: [
        "Ultra-niche anime LoRA ecosystems compared to SDXL / Illustrious",
      ],
    },
    tags: ["image", "photorealism", "product", "mit", "16gb-fit"],
  },
  {
    id: "chroma1-radiance",
    name: "Chroma1 Radiance",
    modality: "image",
    provider: "Lodestones / Community",
    hfRepoId: "lodestones/Chroma1-Radiance",
    license: "Apache-2.0",
    isUncensored: true,
    archLabel: "Uncensored DiT (8.9B)",
    totalParamsB: 8.9,
    specs: {
      defaultRes: "1024×1024",
      maxRes: "1536×1536",
    },
    vramProfiles: {
      fp16Gb: 14.0,
      fp8Gb: 9.0,
      q4Gb: 6.4,
      activationPeakGb: 1.5,
      minRamOffloadTotalGb: 14,
    },
    benchmarks: {
      photorealism: 87,
      typography: 74,
      anime: 91,
      uncensored_creative: 97,
      quality: 89,
      speedTier: 85,
    },
    baseSecPerUnit: 8,
    tradeoffs: {
      summary:
        "Fully uncensored, Apache-2.0 8.9B model engineered for creative freedom, fine-tuning, and smooth AMD ROCm / 8–16GB execution.",
      bestFor: [
        "Uncensored artistic & stylized generation without guardrails",
        "AMD Radeon (ROCm / GGUF) and 8–16GB VRAM desktops",
      ],
      losesWhen: [
        "Dense multi-line graphic design typography vs Ideogram 4.0 / Qwen-Image",
      ],
    },
    tags: ["image", "uncensored", "rocm-friendly", "anime", "apache-2.0"],
  },
  {
    id: "z-image-turbo",
    name: "Z-Image",
    modality: "image",
    provider: "Tongyi / Z-Image Team",
    hfRepoId: "Tongyi-MAI/Z-Image-Turbo",
    license: "Apache-2.0",
    archLabel: "Single-Stream DiT (6B)",
    totalParamsB: 6,
    specs: {
      defaultRes: "1024×1024",
      maxRes: "1536×1536",
    },
    vramProfiles: {
      fp16Gb: 10.5,
      fp8Gb: 6.4,
      q4Gb: 4.6,
      activationPeakGb: 1.2,
      minRamOffloadTotalGb: 10,
    },
    benchmarks: {
      photorealism: 88,
      typography: 84,
      anime: 84,
      uncensored_creative: 72,
      quality: 87,
      speedTier: 98,
    },
    baseSecPerUnit: 3.5,
    tradeoffs: {
      summary:
        "Sub-4-second 6B single-stream generator that runs completely inside 6–8GB VRAM with impressive photorealism.",
      bestFor: [
        "6–8GB laptops, Intel Arc / CPU fallback, and real-time rapid prototyping",
        "Interactive sketching & high-volume batch runs",
      ],
      losesWhen: [
        "Complex composition nuance compared to 20B–32B DiT flagships",
      ],
    },
    tags: ["image", "fast", "6gb-fit", "8gb-fit", "apache-2.0"],
  },
  {
    id: "sdxl-illustrious",
    name: "SDXL / Illustrious XL",
    modality: "image",
    provider: "Stability / OnomaAI",
    hfRepoId: "OnomaAIResearch/Illustrious-xl-early-release-v0",
    license: "Fair AI Public License",
    isUncensored: true,
    archLabel: "Latent UNet (3.5B)",
    totalParamsB: 3.5,
    specs: {
      defaultRes: "1024×1024",
      maxRes: "1536×1536",
    },
    vramProfiles: {
      fp16Gb: 6.8,
      fp8Gb: 4.4,
      q4Gb: 3.3,
      activationPeakGb: 1.1,
      minRamOffloadTotalGb: 8,
    },
    benchmarks: {
      photorealism: 78,
      typography: 48,
      anime: 97,
      uncensored_creative: 93,
      quality: 84,
      speedTier: 97,
    },
    baseSecPerUnit: 3.2,
    tradeoffs: {
      summary:
        "Proven 3.5B UNet powerhouse dominating anime/illustration styles, massive LoRA support, and effortless 6–8GB VRAM speed.",
      bestFor: [
        "Anime, cel-shaded illustration, uncensored character art, and 10,000+ community LoRAs",
        "Low-VRAM 6–8GB GPUs, Intel Arc OpenVINO, and fast AMD Vulkan rendering",
      ],
      losesWhen: [
        "Rendered text/typography or complex multi-subject natural-language prompts",
      ],
    },
    tags: ["image", "anime", "uncensored", "low-vram", "sdxl", "lora"],
  },

  // ========================
  // VIDEO GENERATION MODELS
  // ========================
  {
    id: "wan-2-2-ti2v-5b",
    name: "Wan 2.2 TI2V-5B",
    modality: "video",
    provider: "Alibaba Wan",
    hfRepoId: "Wan-AI/Wan2.2-TI2V-5B",
    license: "Apache-2.0",
    archLabel: "Unified T2V + I2V DiT (5B)",
    totalParamsB: 5,
    specs: {
      defaultRes: "1280×704",
      maxRes: "1280×704",
      maxFps: 24,
      hasAudio: false,
      supportsT2v: true,
      supportsI2v: true,
    },
    vramProfiles: {
      fp16Gb: 16.5,
      fp8Gb: 10.2,
      q4Gb: 7.4,
      activationPeakGb: 2.8,
      minRamOffloadTotalGb: 16,
    },
    benchmarks: {
      t2v: 89,
      i2v: 91,
      synced_audio: 0,
      quality: 90,
      speedTier: 92,
    },
    baseSecPerUnit: 75,
    tradeoffs: {
      summary:
        "Best consumer video workhorse: Apache-2.0 unified Text-to-Video & Image-to-Video at 720p24 that runs on 8–12GB VRAM with ComfyUI offload or full-precision on 24GB.",
      bestFor: [
        "8–16GB GPUs wanting crisp 1280×704 @ 24fps T2V and I2V clips locally",
        "Permissive Apache-2.0 commercial pipelines",
      ],
      losesWhen: [
        "You need native synchronized audio generation out of the box",
      ],
    },
    tags: ["video", "t2v", "i2v", "fast", "apache-2.0", "wan"],
  },
  {
    id: "wan-2-2-a14b-moe",
    name: "Wan 2.2 A14B (MoE)",
    modality: "video",
    provider: "Alibaba Wan",
    hfRepoId: "Wan-AI/Wan2.2-T2V-A14B",
    license: "Apache-2.0",
    archLabel: "27B MoE (14B active / FP8)",
    totalParamsB: 27,
    specs: {
      defaultRes: "1280×720",
      maxRes: "1280×720",
      maxFps: 24,
      hasAudio: false,
      supportsT2v: true,
      supportsI2v: true,
    },
    vramProfiles: {
      fp16Gb: 32.0,
      fp8Gb: 14.3,
      q4Gb: 10.8,
      activationPeakGb: 3.4,
      minRamOffloadTotalGb: 32,
    },
    benchmarks: {
      t2v: 96,
      i2v: 96,
      synced_audio: 0,
      quality: 96,
      speedTier: 66,
    },
    baseSecPerUnit: 170,
    tradeoffs: {
      summary:
        "Dual-expert MoE video flagship (27B total / 14B active, ~14.3GB per expert in FP8); excels on 16–24GB GPUs with 32GB+ RAM offloading.",
      bestFor: [
        "Cinematic motion physics, complex camera tracking, and 720p I2V/T2V coherence",
        "16–24GB VRAM + 32–64GB RAM desktops using expert-level offloading",
      ],
      losesWhen: [
        "8GB VRAM or 16GB total system RAM (insufficient RAM to swap 27B MoE experts)",
      ],
    },
    tags: ["video", "moe", "t2v", "i2v", "apache-2.0", "wan"],
  },
  {
    id: "hunyuan-video-1-5",
    name: "HunyuanVideo 1.5",
    modality: "video",
    provider: "Tencent Hunyuan",
    hfRepoId: "tencent/HunyuanVideo-1.5",
    license: "Tencent Community",
    archLabel: "DiT Video (8.3B)",
    totalParamsB: 8.3,
    specs: {
      defaultRes: "1280×720",
      maxRes: "1280×720",
      maxFps: 24,
      hasAudio: false,
      supportsT2v: true,
      supportsI2v: true,
    },
    vramProfiles: {
      fp16Gb: 20.5,
      fp8Gb: 12.6,
      q4Gb: 8.9,
      activationPeakGb: 3.0,
      minRamOffloadTotalGb: 20,
    },
    benchmarks: {
      t2v: 94,
      i2v: 92,
      synced_audio: 0,
      quality: 94,
      speedTier: 72,
    },
    baseSecPerUnit: 135,
    tradeoffs: {
      summary:
        "8.3B temporal-coherence standout delivering smooth 720p physics on 14–16GB GPUs with offloading and effortless speed on 24GB.",
      bestFor: [
        "Realistic human motion, lighting consistency, and 16–24GB workstations",
      ],
      losesWhen: [
        "Native synced audio or 50fps 4K upscaling",
      ],
    },
    tags: ["video", "t2v", "i2v", "720p", "hunyuan"],
  },
  {
    id: "kandinsky-6-0-lite",
    name: "Kandinsky 6.0 Lite (Audio)",
    modality: "video",
    provider: "Kandinsky Lab",
    hfRepoId: "ai-forever/Kandinsky-6.0-Lite",
    license: "MIT",
    archLabel: "Audio-Video DiT (3B + Audio)",
    totalParamsB: 3,
    specs: {
      defaultRes: "960×544",
      maxRes: "1280×720",
      maxFps: 24,
      hasAudio: true,
      supportsT2v: true,
      supportsI2v: true,
    },
    vramProfiles: {
      fp16Gb: 13.5,
      fp8Gb: 9.2,
      q4Gb: 6.8,
      activationPeakGb: 2.2,
      minRamOffloadTotalGb: 16,
    },
    benchmarks: {
      t2v: 85,
      i2v: 84,
      synced_audio: 92,
      quality: 86,
      speedTier: 88,
    },
    baseSecPerUnit: 85,
    tradeoffs: {
      summary:
        "MIT-licensed 3B audio-video generator producing synchronized foley/ambience on 12GB+ VRAM with CPU offload.",
      bestFor: [
        "Synced sound effects & dialogue ambience on 12–16GB GPUs",
        "Commercial MIT apps needing lightweight video + audio",
      ],
      losesWhen: [
        "High-bitrate 4K/50fps fidelity compared to LTX-2.5",
      ],
    },
    tags: ["video", "audio", "mit", "fast", "12gb-fit"],
  },
  {
    id: "minimax-h3",
    name: "MiniMax H3 (Stereo Audio)",
    modality: "video",
    provider: "MiniMax Open",
    hfRepoId: "MiniMaxAI/MiniMax-H3-Open",
    license: "MiniMax Regional License",
    licenseNote:
      "Note: MiniMax H3 uses regional open-weight license terms—review commercial & geographic clauses before deploying in production.",
    archLabel: "AV-DiT (12B Stereo Audio)",
    totalParamsB: 12,
    specs: {
      defaultRes: "1280×720",
      maxRes: "1280×720",
      maxFps: 24,
      hasAudio: true,
      supportsT2v: true,
      supportsI2v: true,
    },
    vramProfiles: {
      fp16Gb: 24.0,
      fp8Gb: 14.5,
      q4Gb: 9.4,
      activationPeakGb: 2.8,
      minRamOffloadTotalGb: 20,
    },
    benchmarks: {
      t2v: 93,
      i2v: 92,
      synced_audio: 96,
      quality: 93,
      speedTier: 74,
    },
    baseSecPerUnit: 130,
    tradeoffs: {
      summary:
        "Rich stereo audio + video generator runnable on 8–16GB via WanGP / GGUF Q4_K or smooth 24GB INT8.",
      bestFor: [
        "Expressive stereo audio-video scenes on 12–24GB GPUs via WanGP / GGUF Q4_K",
      ],
      losesWhen: [
        "Strict Apache/MIT commercial licensing is mandatory (regional license restrictions apply)",
      ],
    },
    tags: ["video", "audio", "stereo", "wangp", "gguf"],
  },
  {
    id: "ltx-2-5",
    name: "LTX-2.5 (Audio + 4K50)",
    modality: "video",
    provider: "Lightricks",
    hfRepoId: "Lightricks/LTX-2.5",
    license: "LTX Community License",
    archLabel: "22B AV-DiT + 4K Upscaler",
    totalParamsB: 22,
    specs: {
      defaultRes: "1920×1080",
      maxRes: "3840×2160",
      maxFps: 50,
      hasAudio: true,
      supportsT2v: true,
      supportsI2v: true,
    },
    vramProfiles: {
      fp16Gb: 36.0,
      fp8Gb: 21.5,
      q4Gb: 14.8,
      activationPeakGb: 4.2,
      minRamOffloadTotalGb: 32,
    },
    benchmarks: {
      t2v: 97,
      i2v: 95,
      synced_audio: 97,
      quality: 97,
      speedTier: 58,
    },
    baseSecPerUnit: 195,
    tradeoffs: {
      summary:
        "22B powerhouse with synchronized audio and native 4K upscaling up to 50fps—built for 24–32GB+ VRAM rigs.",
      bestFor: [
        "RTX 4090 / RTX 5090 / 64GB+ Unified Memory workflows needing 50fps + synced audio",
        "High-resolution 1080p–4K production clips",
      ],
      losesWhen: [
        "8–12GB GPUs (requires massive RAM offloading and heavy slowdown)",
      ],
    },
    tags: ["video", "audio", "4k", "50fps", "24gb-plus"],
  },
];
