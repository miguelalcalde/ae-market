import type { NutriScore } from "@/lib/catalog";

const SCORE_STYLES: Record<NutriScore, string> = {
  A: "bg-emerald-600 text-white",
  B: "bg-lime-600 text-white",
  C: "bg-amber-400 text-neutral-950",
  D: "bg-orange-500 text-white",
  E: "bg-rose-600 text-white",
};

export function NutriScoreBadge({ score }: { score: NutriScore }) {
  return (
    <span
      title={`Nutri-Score ${score}`}
      className={`inline-flex items-center rounded px-1.5 py-0.5 font-mono text-[11px] font-bold tracking-tight ${SCORE_STYLES[score]}`}
    >
      Nutri {score}
    </span>
  );
}
