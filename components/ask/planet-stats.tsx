// Key numbers for a planet, shown above a planet analysis that was opened
// from the Orrery. The values come from the Orrery's own data table, so the
// two pages always agree.
import { DATA, PLANETS, statVals } from "@/components/orrery/orrery-data";

export function PlanetStats({ planet }: { planet: string }) {
  const i = PLANETS.findIndex((p) => p.name.toLowerCase() === planet.toLowerCase());
  if (i < 0) return null;
  const v = statVals(DATA[i], PLANETS[i].name === "Earth");
  const accent = `var(${PLANETS[i].accentVar})`;
  const cells = [
    { label: "Radius", value: `${v.r.big} ${v.r.unit}`, note: v.r.note },
    { label: "Gravity", value: `${v.g.big} ${v.g.unit}`, note: v.g.note },
    { label: "Temperature", value: `${v.temp.big} ${v.temp.unit}`, note: v.temp.note },
    { label: "Year", value: `${v.orbit.big} ${v.orbit.unit}`, note: v.orbit.note },
    { label: "Moons", value: v.moons.big, note: v.moons.note },
    { label: "Air", value: `${v.atm.big}${v.atm.unit ? ` ${v.atm.unit}` : ""}`, note: v.atm.note },
  ];

  return (
    <section aria-label={`${PLANETS[i].name} at a glance`} className="mb-6">
      <div className="mb-3 flex items-center gap-2 text-[13px] text-[var(--ask-muted)]">
        <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: accent }} />
        {PLANETS[i].name} at a glance, from the Orrery
      </div>
      <dl className="grid grid-cols-3 gap-2 max-sm:grid-cols-2">
        {cells.map((c) => (
          <div
            key={c.label}
            className="rounded-[var(--ask-radius-sm)] border border-[var(--ask-line)] bg-[var(--ask-surface)] px-3.5 py-3"
          >
            <dt className="text-[11px] tracking-[0.08em] text-[var(--ask-faint)] uppercase">{c.label}</dt>
            <dd className="mt-1 text-[17px] font-semibold text-[var(--starlight)]">{c.value}</dd>
            {c.note ? <dd className="mt-0.5 truncate text-[12px] text-[var(--ask-muted)]">{c.note}</dd> : null}
          </div>
        ))}
      </dl>
    </section>
  );
}
