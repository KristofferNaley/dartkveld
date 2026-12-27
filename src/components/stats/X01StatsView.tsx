import Link from "next/link";
import type { HeadToHead } from "@/lib/stats/compute";
import type { X01PlayerStats, X01Visit } from "@/lib/stats/x01";
import { fmtPct, FormChart, HeadToHeadSection, Section, type StatGame, Tile } from "./StatsViews";

const num1 = new Intl.NumberFormat("nb-NO", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const fmtAvg = (x: number) => num1.format(x);

function VisitLink({ visit }: { visit: X01Visit | null }) {
  if (!visit) return "–";
  return (
    <Link href={`/kamp/${visit.matchId}`} className="hover:text-accent">
      {visit.points}
    </Link>
  );
}

/** Statistikk for én spiller i 501 eller 301. */
export function X01StatsView({ stats, h2h, game }: { stats: X01PlayerStats; h2h: HeadToHead[]; game: StatGame }) {
  if (stats.visits === 0 && stats.matches === 0) {
    return (
      <p className="rounded-2xl border border-line bg-panel p-6 text-center text-muted">
        Ingen kast registrert i {game} ennå. Statistikken fylles ut når du spiller kamper som innlogget spiller.
      </p>
    );
  }
  const facts: { label: string; value: React.ReactNode }[] = [
    { label: "Høyeste runde", value: <VisitLink visit={stats.best} /> },
    { label: "Høyeste utsjekk", value: <VisitLink visit={stats.bestCheckout} /> },
    { label: "180", value: stats.max180 },
    { label: "140 til 179", value: stats.over140 },
    { label: "100 til 139", value: stats.over100 },
    { label: "Bust", value: fmtPct(stats.bustRate) },
    { label: "Runder spilt", value: stats.visits },
  ];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <Tile label="Snitt" value={fmtAvg(stats.average)} hint="Poeng per tre piler" />
        <Tile label="Første 9 piler" value={fmtAvg(stats.firstNine)} hint="Snitt i de tre første rundene" />
        <Tile label="Seiersandel" value={stats.matches ? fmtPct(stats.winRate) : "–"} hint={`${stats.wins} seire av ${stats.matches} kamper`} />
      </div>
      <Section title="Runder">
        <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          {facts.map((f) => (
            <div key={f.label}>
              <dt className="text-muted">{f.label}</dt>
              <dd className="tabular text-lg font-bold">{f.value}</dd>
            </div>
          ))}
        </dl>
      </Section>
      <Section title="Form" sub={`Snitt i de ${stats.form.length} siste kampene`}>
        <FormChart points={stats.form.map((p) => ({ ...p, value: p.average }))} unit="i snitt" step={30} min={90} format={fmtAvg} />
      </Section>
      <HeadToHeadSection h2h={h2h} game={game} />
    </div>
  );
}
