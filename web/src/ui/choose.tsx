import { useState } from "react";
import { atHome } from "../game/copy";
import { POTS } from "../game/pots";
import { potFor } from "../game/sim";
import { type Kind, KINDS, SPECIES } from "../game/species";
import type { Snap, Stage } from "../game/stage";
import { box, Btn, Icon, Pic } from "./bits";

const SHORT: Partial<Record<Kind, string>> = { orchid: "Orchid", monstera: "Cheese", flytrap: "Flytrap", spider: "Spider" };

export function Varieties({ kind, value, pick }: { kind: Kind; value: number; pick: (v: number) => void }) {
  return (
    <div className="grid grid-cols-2 gap-1" role="group" aria-label="Choose a variety">
      {SPECIES[kind].varieties.map((x, i) => (
        <button key={x.name} type="button" aria-pressed={value === i} onClick={() => pick(i)} className={`flex min-h-[46px] items-center gap-1.5 px-1.5 text-left text-[13px] ${box(value === i)}`}>
          {/* dynamic: the variety's own colours */}
          <span className="h-5 w-5 shrink-0 rounded-full border border-line" style={{ background: `linear-gradient(135deg, ${x.dot[0]} 50%, ${x.dot[1]} 52%)` }} />
          {x.name}
        </button>
      ))}
    </div>
  );
}

/** Choosing in three steps: the plant, its variety, then a pot and a name. */
export function Choose({ stage, s, more }: { stage: Stage; s: Snap; more: () => void }) {
  const [step, setStep] = useState(0);
  const { p } = s;
  const { kind } = s.g;
  const sp = SPECIES[kind];
  const [name, setName] = useState<string | null>(null);
  if (step === 0)
    return (
      <div className="mx-auto grid w-full max-w-[420px] gap-1.5">
        <div className="grid grid-cols-5 gap-1 landscape:grid-cols-3 landscape:tall:grid-cols-2" role="group" aria-label="Choose your plant">
          {KINDS.map((k) => (
            <button key={k} type="button" aria-label={SPECIES[k].label} aria-pressed={kind === k} onClick={() => stage.dress(k)} className={`flex min-h-[54px] tall:min-h-[73px] landscape:tall:min-h-[73px] flex-col items-center justify-center text-[min(11.5px,3vw)] landscape:text-[11.5px] landscape:min-h-[44px] ${box(kind === k)}`}>
              <img src={`/${k}.svg`} alt="" className="h-8 w-8 rounded-lg tall:h-[50px] tall:w-[50px]" />
              <span className="landscape:sr-only landscape:tall:not-sr-only">{SHORT[k] ?? SPECIES[k].label}</span>
            </button>
          ))}
        </div>
        <p className="grid min-h-[33px] place-items-center text-center text-[13px] font-medium leading-tight text-muted"><span><b className="text-ink">{sp.label}. {sp.level}.</b> {sp.about}</span></p>
        <div className="flex gap-1.5">
          {!atHome() && <Btn className="grid place-items-center" aria-label="Add it to your home screen" onClick={more}><Icon name="home" /></Btn>}
          <Btn look="main" className="flex-1 text-[16px]" onClick={() => setStep(1)}>Choose this one</Btn>
        </div>
      </div>
    );
  if (step === 1)
    return (
      <div className="mx-auto grid w-full max-w-[420px] gap-1.5">
        <Varieties kind={kind} value={p.v} pick={(v) => stage.dress(kind, { v })} />
        <p className="grid min-h-[34px] place-items-center text-center text-[13px] font-medium leading-tight text-muted">{sp.varieties[p.v]!.about}</p>
        <div className="flex gap-1.5">
          <Btn onClick={() => setStep(0)}>Back</Btn>
          <Btn look="main" className="flex-1 text-[16px]" onClick={() => setStep(2)}>Next</Btn>
        </div>
      </div>
    );
  const first = potFor(kind);
  const pots = [first, ...["clay", "white", "drip", "dots", "stripe", "face"].filter((x) => x !== first)].slice(0, 6);
  return (
    <form className="mx-auto grid w-full max-w-[420px] gap-1.5" onSubmit={(e) => { e.preventDefault(); stage.audio.wake(); stage.adopt(name ?? sp.names[0]!); }}>
      <div className="grid grid-cols-6 gap-1 landscape:grid-cols-3" role="group" aria-label="Choose a pot">
        {pots.map((id) => (
          <button key={id} type="button" aria-label={`${POTS.find((x) => x.id === id)!.name} pot`} aria-pressed={p.pot === id} onClick={() => stage.dress(kind, { pot: id })} className={`grid min-h-[48px] place-items-center ${box(p.pot === id)}`}><Pic id={id} size={34} /></button>
        ))}
      </div>
      <label className="flex items-center gap-2 text-[15px] font-semibold">
        Name
        <input value={name ?? sp.names[0]!} maxLength={12} onChange={(e) => setName(e.target.value)} className="h-[44px] min-w-0 flex-1 select-text rounded-xl border border-line bg-panel px-3 text-[16px]" />
      </label>
      <p className="text-center text-[13px] font-medium leading-tight text-muted">{sp.start ? `It comes home as ${sp.startAs}` : `It starts as ${sp.startAs}`}, and it's yours for good.</p>
      <div className="flex gap-1.5">
        <Btn onClick={() => setStep(1)}>Back</Btn>
        <button type="submit" className="min-h-[44px] flex-1 rounded-xl bg-accent text-[16px] font-bold text-paper">{sp.start ? "Bring it home" : "Sow it"}</button>
      </div>
    </form>
  );
}

/** A name that nobody on the windowsill has yet. */
export const freeName = (s: Snap) => {
  const used = new Set([...s.g.plants, ...s.g.past].map((x) => x.name));
  return SPECIES[s.g.kind].names.find((n) => !used.has(n)) ?? `${SPECIES[s.g.kind].names[0]} ${s.g.next}`;
};

/** When a plant has died or finished its year. */
export function Farewell({ stage, s, more }: { stage: Stage; s: Snap; more: () => void }) {
  const { g, p } = s;
  const [v, setV] = useState<number | null>(null);
  const days = Math.max(1, Math.round(p.age));
  const other = g.plants.findIndex((x) => x.alive);
  const seeds = g.seeds > 0;
  if (v !== null)
    return (
      <div className="mx-auto grid w-full max-w-[420px] gap-1.5">
        <Varieties kind={g.kind} value={v} pick={setV} />
        <div className="flex gap-1.5">
          <Btn onClick={() => setV(null)}>Back</Btn>
          <Btn look="main" className="flex-1" onClick={() => stage.again(v, freeName(s), false)}>Start with this one</Btn>
        </div>
      </div>
    );
  return (
    <div className="mx-auto grid w-full max-w-[420px] gap-1.5 text-center">
      <h2 className="font-display text-[19px] font-bold leading-tight">{p.ended ? `${p.name} lived a whole life` : `${p.name} has died`}</h2>
      <p className="text-[14px] leading-tight">{p.ended ? `${days} ${days === 1 ? "day" : "days"}, from seed to seed. This kind lives for one season, and ${p.name}'s seeds are ready to sow.` : `${p.cause} It happens to every gardener, and now you know what to look for.`}</p>
      <div className="flex gap-1.5 landscape:flex-col">
        {seeds ? <Btn look="main" className="flex-1" onClick={() => stage.again(p.v, freeName(s), true)}>Sow {p.ended ? "its" : "your"} seeds</Btn> : <Btn look="main" className="flex-1" onClick={() => setV(p.v)}>Try again</Btn>}
        {other >= 0 ? <Btn onClick={() => stage.clear()}>Back to {g.plants[other]!.name}</Btn> : seeds ? <Btn onClick={() => setV(p.v)}>New variety</Btn> : <Btn onClick={more}>Other plants</Btn>}
      </div>
    </div>
  );
}
