import type { NutriScore } from "@/lib/catalog";

// Token pairs from DESIGN.md §1; every one meets 4.5:1.
const SCORE_STYLES: Record<NutriScore, string> = {
  A: "bg-nutri-a text-white",
  B: "bg-nutri-b text-white",
  C: "bg-nutri-c text-ink",
  D: "bg-nutri-d text-white",
  E: "bg-nutri-e text-white",
};

export function NutriScoreBadge({ score }: { score: NutriScore }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[11px] font-bold tracking-tight ${SCORE_STYLES[score]}`}
    >
      <span className="sr-only">Nutri-Score</span>
      <span aria-hidden="true">Nutri</span>
      <span>{score}</span>
    </span>
  );
}
