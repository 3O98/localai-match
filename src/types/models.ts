export type AcceleratorType = "nvidia_cuda" | "amd_rocm" | "apple_silicon";

export type BackendType = "llama_cpp" | "ollama" | "lm_studio" | "vllm";

export type ContextLengthOption = 8192 | 16384 | 32768 | 131072;

export type UseCaseKey =
  | "coding"
  | "reasoning"
  | "general"
  | "multimodal"
  | "fast";

export type ArchitectureType = "dense" | "moe";

export type UncensoredFilter = "all" | "standard" | "uncensored";

export type RankingPriority = "max_intelligence" | "balanced" | "max_speed";

export type KvCachePrecision = "fp16" | "q8_0";

export type QuantName =
  | "Q8_0"
  | "Q6_K"
  | "Q5_K_M"
  | "Q4_K_M"
  | "IQ4_XS"
  | "IQ3_XS";

export type FitStatus = "full_gpu" | "partial_offload" | "too_large";

export interface HardwareProfile {
  presetId: string;
  accelerator: AcceleratorType;
  /** For discrete GPUs: VRAM per GPU in GB. For Apple Silicon: total Unified Memory in GB. */
  vramGb: number;
  multiGpu: boolean;
  gpuCount: number;
  systemRamGb: number;
  backend: BackendType;
  contextLength: ContextLengthOption;
  kvCachePrecision: KvCachePrecision;
  customBandwidthGbS?: number;
}

export interface KvCacheSpecs {
  layers: number;
  kvHeads: number;
  headDim: number;
}

export interface ModelBenchmarks {
  coding: number;
  reasoning: number;
  general: number;
  multimodal: number;
  /** Relative baseline quality retention / efficiency score */
  speedTier: number;
}

export interface ModelTradeoffs {
  summary: string;
  bestFor: string[];
  losesWhen: string[];
}

export interface ModelRunCommands {
  ollama: string;
  llamaCpp: string;
  lmStudio: string;
  vllm: string;
}

export interface ModelEntry {
  id: string;
  name: string;
  family: string;
  provider: string;
  hfRepoId: string;
  ggufRepoId: string;
  architecture: ArchitectureType;
  totalParamsB: number;
  activeParamsB: number;
  contextWindow: number;
  license: string;
  releaseDate: string;
  source: "curated" | "hf_live" | "merged";
  isNewRelease?: boolean;
  downloads?: number;
  likes?: number;
  modalities: ("text" | "code" | "vision" | "audio" | "tools")[];
  isUncensored?: boolean;
  uncensoredKind?: "abliterated" | "uncensored_finetune";
  thinkingToggleable?: boolean;
  benchmarks: ModelBenchmarks;
  kvSpecs: KvCacheSpecs;
  tradeoffs: ModelTradeoffs;
  runCommands: ModelRunCommands;
  tags: string[];
}

export interface QuantFitCandidate {
  quant: QuantName;
  bitsPerWeight: number;
  qualityPenalty: number;
  weightsGb: number;
  kvCacheGb: number;
  overheadGb: number;
  totalMemoryGb: number;
  fitsVram: boolean;
  fitsTotalMemory: boolean;
}

export interface FitEvaluation {
  status: FitStatus;
  statusLabel: string;
  recommendedQuant: QuantName;
  weightsGb: number;
  kvCacheGb: number;
  overheadGb: number;
  osReservedGb: number;
  totalRequiredGb: number;
  effectiveVramBudgetGb: number;
  effectiveTotalBudgetGb: number;
  effectiveContextUsed: number;
  contextCapped: boolean;
  gpuOffloadPercent: number;
  estimatedTokPerSec: number;
  vramUtilizationPercent: number;
  quantBreakdown: QuantFitCandidate[];
  mathExplanation: string;
}

export interface FitScoreBreakdown {
  priority: RankingPriority;
  rawCapability: number;
  capabilityPoints: number;
  quantPoints: number;
  quantLabel: QuantName;
  speedPoints: number;
  fitPoints: number;
  headroomPoints: number;
  verifiedPoints: number;
  multimodalPoints: number;
  total: number;
}

export interface EvaluatedModel {
  model: ModelEntry;
  fit: FitEvaluation;
  matchScore: number;
  scoreBreakdown: FitScoreBreakdown;
  runCommands: ModelRunCommands;
  whyHeadline: string;
  whyReasons: string[];
}

export interface SyncMetadata {
  lastSyncedAt: string | null;
  sourceStatus: "live" | "cached" | "baseline_fallback";
  hfFetchedCount: number;
  totalModels: number;
  error?: string;
}
