import { getCachedModels } from "@/lib/model-sync";
import { LocalAiDashboard } from "@/components/LocalAiDashboard";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const { models, meta } = getCachedModels();

  return <LocalAiDashboard initialModels={models} initialMeta={meta} />;
}
