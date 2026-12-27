import { useState } from "react";
import { GUIDES, SOURCES, type Topic, TOPICS } from "../game/guides";
import { FEEDS, type Kind, SOILS, SPECIES, SPOTS, type Spot } from "../game/species";
import { Icon, type IconName, Sheet } from "./bits";

const PICTURE: Record<Topic, IconName> = { water: "water", light: "light", food: "food", pot: "pot", grow: "grow", help: "help" };

/** How to look after the real plant: six short pages. */
export function GuideSheet({ kind, start, onClose }: { kind: Kind; start: Topic; onClose: () => void }) {
  const [topic, setTopic] = useState(start);
  const g = GUIDES[kind];
  const sp = SPECIES[kind];
  const spot = (Object.keys(sp.light) as Spot[]).filter((k) => !(k === "sun" && sp.burns)).sort((a, b) => sp.light[b] - sp.light[a])[0]!;
  const best = Object.entries(sp.feeds).find(([, v]) => v === "best")?.[0] as keyof typeof FEEDS;
  const short: Partial<Record<Topic, string>> = { light: `Best spot: ${SPOTS[spot].name.toLowerCase()}.`, food: `Best food: ${FEEDS[best].name.toLowerCase()}, ${sp.feedDays}.`, pot: `Best soil: ${SOILS[sp.soil].name.toLowerCase()}.` };
  return (
    <Sheet title={`${sp.label} care guide`} onClose={onClose}>
      <div className="mb-2 grid shrink-0 grid-cols-6 gap-1 rounded-xl bg-panel p-0.5" role="group" aria-label="Pages">
        {TOPICS.map((t) => (
          <button key={t.id} type="button" aria-pressed={topic === t.id} onClick={() => setTopic(t.id)} className={`flex min-h-[48px] flex-col items-center justify-center rounded-lg text-[12px] font-bold leading-tight ${topic === t.id ? "bg-accent text-paper" : "text-ink"}`}>
            <Icon name={PICTURE[t.id]} size={20} />
            {t.label}
          </button>
        ))}
      </div>
      <div key={topic} className="grid h-[236px] min-h-0 content-start gap-1.5 overflow-y-auto overscroll-contain text-[15px] leading-snug landscape:h-auto landscape:flex-1" tabIndex={0} role="region" aria-label={TOPICS.find((t) => t.id === topic)!.label}>
        {short[topic] && <p className="font-bold">{short[topic]}</p>}
        <ul className="grid gap-1.5">
          {g[topic].map((line) => (
            <li key={line} className="flex gap-2"><span aria-hidden="true" className="mt-[7px] h-2 w-2 shrink-0 rounded-full bg-accent" />{line}</li>
          ))}
        </ul>
        {(topic === "help" || topic === "water") && <p className="rounded-xl border-2 border-danger px-2.5 py-1.5"><b>Never</b> {g.never}</p>}
        {topic === "help" && <p className="text-[14px]"><b>Pets and people:</b> {g.safety}</p>}
        {topic === "help" && <p className="text-[13px] text-muted">Facts from {SOURCES}.</p>}
      </div>
    </Sheet>
  );
}
