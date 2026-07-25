import { notFound } from "next/navigation";
import { STEP_SLUGS, stepBySlug } from "@/lib/steps";
import { StepController } from "@/components/StepController";

// Pre-render the seven known step shells; the store fills them client-side.
export function generateStaticParams() {
  return STEP_SLUGS.map((step) => ({ step }));
}

export default async function StepPage({
  params,
}: {
  params: Promise<{ step: string }>;
}) {
  const { step } = await params; // Next 16: params is async
  if (!stepBySlug(step)) notFound();
  return <StepController slug={step} />;
}
