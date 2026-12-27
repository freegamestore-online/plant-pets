import { type ReactNode, useState, useSyncExternalStore } from "react";
import { atHome, movesOut } from "../game/copy";
import { MINIS } from "../game/games";
import { offlineReady, onOffline } from "../game/offline";
import { POT_CM, POTS } from "../game/pots";
import { WALLS } from "../game/room";
import { THINGS } from "../game/shop";
import * as S from "../game/sim";
import { type Feed, FEEDS, type Soil, SOILS, SPECIES, SPOTS, type Spot } from "../game/species";
import { STAGES } from "../game/stages";
import type { Snap, Stage } from "../game/stage";
import { Bar, box, Btn, Pic, Sheet } from "./bits";
import { freeName, Varieties } from "./choose";

export interface Props {
  stage: Stage;
  s: Snap;
  onClose: () => void;
  startOver: () => void;
}
const TILE = "flex min-h-[66px] flex-col items-center justify-center gap-0.5 rounded-xl border border-line bg-panel px-1 py-1.5 text-center text-[13px] font-semibold leading-tight active:scale-[.97] transition-transform";
const NOTE = "pt-2 text-[14px] leading-tight text-muted";
const keys = <T extends string>(o: Record<T, unknown>) => Object.keys(o) as T[];

export function LightSheet({ stage, s, onClose }: Props) {
  const { g, p } = s;
  const lean = Math.abs(p.lean) > 0.25;
  return (
    <Sheet title={`Where will ${p.name} stand?`} onClose={onClose}>
      <div className="grid gap-1.5" role="group" aria-label="Places">
        {keys(SPOTS).map((k: Spot) => (
          <button key={k} type="button" aria-pressed={p.spot === k} onClick={() => { stage.place(k); onClose(); }} className={`flex min-h-[54px] items-center gap-3 px-3 text-left text-[15px] ${box(p.spot === k)}`}>
            <span className="flex gap-1" aria-hidden="true">{[1, 2, 3].map((n) => <span key={n} className={`h-3 w-3 rounded-full ${n <= { sun: 3, bright: 2, shade: 1 }[k] ? "bg-warning" : "bg-line"}`} />)}</span>
            <span>{SPOTS[k].name}<span className="block text-[13px] font-medium text-muted">{SPOTS[k].about}</span></span>
          </button>
        ))}
      </div>
      <Btn look={lean ? "main" : "plain"} className="mt-1.5 shrink-0" onClick={() => { stage.turn(); onClose(); }}>{lean ? "Turn it round, it's leaning" : "Give it a quarter turn"}</Btn>
      <p className={NOTE}>It's {S.seasonName(g).toLowerCase()}. {["Days are getting longer.", "The midday sun is strong.", "Days are getting shorter.", "Days are short, and the glass is cold at night."][S.season(g)]}</p>
    </Sheet>
  );
}

export function FeedSheet({ stage, s, onClose }: Props) {
  const { p } = s;
  const pic = (f: Feed) => (["tomato", "cactus", "orchid", "bonsai"].includes(f) ? `${f} feed` : f);
  return (
    <Sheet title={`Feed ${p.name}`} onClose={onClose}>
      <div className="grid grid-cols-3 gap-1.5">
        {keys(FEEDS).map((f) => (
          <button key={f} type="button" className={TILE} onClick={() => { stage.feed(f); onClose(); }}>
            <Pic id={pic(f)} size={34} />
            {FEEDS[f].name}
          </button>
        ))}
      </div>
      <p className={NOTE}>{p.food > 72 ? "It isn't hungry at the moment. Too much food burns the roots." : "Some of these are bad for it. The guide knows which."}</p>
    </Sheet>
  );
}

export function PotSheet({ stage, s, onClose }: Props) {
  const { g, p } = s;
  const sp = SPECIES[g.kind];
  const [soil, setSoil] = useState<Soil>(p.soil);
  const [big, setBig] = useState(p.roots > 78 && p.size < 3 && g.kind !== "bonsai");
  const stake = S.needsStake(g, p);
  return (
    <Sheet title={`Repot ${p.name}`} onClose={onClose}>
      <p className="pb-2 text-[14px] leading-tight">{p.roots > 90 ? "The roots are poking out of the bottom. It needs more room." : p.roots > 78 ? "The roots fill the pot, so it's a good time to repot." : p.roots > 45 ? "The roots still have some room." : "The roots have plenty of room. It doesn't need repotting yet."}</p>
      <div className="grid grid-cols-5 gap-1" role="group" aria-label="Soil">
        {keys(SOILS).map((k) => (
          <button key={k} type="button" aria-pressed={soil === k} onClick={() => setSoil(k)} className={`flex min-h-[72px] flex-col items-center justify-center gap-0.5 px-0.5 text-center text-[11.500px] ${box(soil === k)}`}><Pic id={k} size={30} />{SOILS[k].name}</button>
        ))}
      </div>
      <p className="min-h-[20px] py-1.5 text-[13px] text-muted">{SOILS[soil].about}.</p>
      <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Pot size">
        <button type="button" aria-pressed={!big} onClick={() => setBig(false)} className={`min-h-[44px] px-1 text-[14px] ${box(!big)}`}>Same size, {POT_CM[p.size]} cm</button>
        <button type="button" aria-pressed={big} disabled={p.size >= 3} onClick={() => setBig(true)} className={`min-h-[44px] px-1 text-[14px] disabled:opacity-45 ${box(big)}`}>{p.size < 3 ? `Bigger, ${POT_CM[p.size + 1]} cm` : "Biggest already"}</button>
      </div>
      <div className="mt-1.5 flex shrink-0 gap-1.5">
        {stake && <Btn className="flex-1" onClick={() => { stage.support(); onClose(); }}>Add a {sp.prop!.name.toLowerCase()}</Btn>}
        <Btn look="main" className="flex-1" onClick={() => { stage.repot(soil, big); onClose(); }}>Repot it</Btn>
      </div>
    </Sheet>
  );
}

export function PlaySheet({ stage, s, onClose }: Props) {
  return (
    <Sheet title="Garden games" onClose={onClose}>
      <div className="grid grid-cols-2 gap-2">
        {MINIS.map((x) => (
          <button key={x.id} type="button" className={`${TILE} min-h-[96px]`} onClick={() => { onClose(); stage.start(x.id); }}>
            <Pic id={x.id} size={42} />
            <span className="text-[15px] font-bold">{x.name}</span>
            <span className="text-[12px] font-medium text-muted">{s.g.best[x.id] ? `Best: ${s.g.best[x.id]}` : x.text}</span>
          </button>
        ))}
      </div>
      <p className={NOTE}>Time stands still for your plant while you play.</p>
    </Sheet>
  );
}

type Tab = "health" | "diary" | "album" | "new";
export function CheckSheet({ stage, s, onClose }: Props) {
  const [tab, setTab] = useState<Tab>("health");
  const { g, p } = s;
  const [name, setName] = useState(p.name);
  const sp = SPECIES[g.kind];
  const list = S.troubles(g, p);
  return (
    <Sheet title="Check-up" onClose={onClose}>
      <div className="mb-1.5 grid shrink-0 grid-cols-4 gap-1 rounded-xl bg-panel p-0.5">
        {([["health", "Health"], ["diary", "Diary"], ["album", "Album"], ["new", "New plant"]] as const).map(([k, l]) => (
          <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={`min-h-[44px] rounded-lg text-[min(14px,4vw)] font-bold ${tab === k ? "bg-paper text-ink" : "text-muted"}`}>{l}</button>
        ))}
      </div>
      <div className="h-[238px] min-h-0 overflow-y-auto overscroll-contain landscape:h-auto landscape:flex-1" tabIndex={0} role="region" aria-label="Page">
        {tab === "health" && (
          <div className="grid gap-2 text-[14px] leading-snug">
            <div className="grid grid-cols-[56px_1fr_56px_1fr] items-center gap-x-2 gap-y-1.5 text-[13px] font-semibold">
              Health <Bar value={p.health} label="Health" /> Water <Bar value={p.water} label="Water" good={sp.band} />
              Light <Bar value={S.light(g, p) * 100} label="Light" /> Food <Bar value={p.food} label="Food" />
            </div>
            {!list.length && <p><b>{p.name} is healthy.</b> {S.seedling(g, p) ? "Keep the soil just damp and wait. Seeds do their work in the dark." : "Strong stems, good colour and no pests. Look again tomorrow."}</p>}
            {list.slice(0, 3).map((t) => (
              <p key={t.id} className={`rounded-xl border-2 px-2.5 py-1.5 ${t.bad > 45 ? "border-danger" : "border-line"}`}><b>{t.sign}.</b> {t.cause} <span className="block font-semibold text-accent">{t.fix}</span></p>
            ))}
          </div>
        )}
        {tab === "diary" && (
          <ol className="grid gap-1.5 text-[14px] leading-tight">
            {STAGES[g.kind].map((m) => {
              const got = p.done.includes(m.id);
              return (
                <li key={m.id} className={`flex gap-2 ${got ? "" : "text-muted"}`}>
                  <span aria-hidden="true" className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[12px] font-bold ${got ? "bg-accent text-paper" : "border-2 border-line"}`}>{got ? "✓" : ""}</span>
                  <span><b>{m.title}</b> {m.real}</span>
                </li>
              );
            })}
          </ol>
        )}
        {tab === "album" && (
          <div className="grid gap-2 text-[14px]">
            <label className="flex items-center gap-2 font-semibold">
              Name
              <input value={name} maxLength={12} onChange={(e) => setName(e.target.value)} onBlur={() => stage.rename(name)} className="h-[44px] min-w-0 flex-1 select-text rounded-xl border border-line bg-panel px-3 text-[16px]" />
            </label>
            <p className="text-muted">{sp.varieties[p.v]!.name}. On day {Math.floor(p.age) + 1}{p.picked > 0 && sp.fruit !== "seed head" && sp.fruit ? `, ${p.picked} picked` : ""}{p.gen > 1 ? ", grown by you" : ""}.</p>
            {g.plants.length > 1 && (
              <div className="flex gap-1" role="group" aria-label="Your plants">
                {g.plants.map((x, i) => <button key={x.id} type="button" aria-pressed={i === g.at} onClick={() => { stage.select(i); setName(x.name); }} className={`min-h-[44px] flex-1 truncate px-1 text-[14px] ${box(i === g.at)}`}>{x.name}</button>)}
              </div>
            )}
            {g.past.length > 0 && (
              <ul className="grid gap-1" aria-label="Plants you remember">
                {g.past.slice(0, 5).map((x, i) => <li key={`${x.name}${i}`}><b>{x.name}</b>, {SPECIES[x.kind].varieties[x.v]!.name}, {x.days} {x.days === 1 ? "day" : "days"}{x.ended ? ", a whole life" : ""}</li>)}
              </ul>
            )}
          </div>
        )}
        {tab === "new" && <NewPlant stage={stage} s={s} onClose={onClose} />}
      </div>
    </Sheet>
  );
}

const PRICE = 40;
function NewPlant({ stage, s, onClose }: Pick<Props, "stage" | "s" | "onClose">) {
  const { g, p } = s;
  const sp = SPECIES[g.kind];
  const [v, setV] = useState((p.v + 1) % 4);
  const [name, setName] = useState(freeName(s));
  const can = S.canMake(g, p);
  const full = g.plants.length >= S.MOST;
  return (
    <div className="grid gap-2 text-[14px] leading-snug">
      {full ? <p>This windowsill is full. Three plants is the most it holds.</p> : (
        <>
          <label className="flex items-center gap-2 font-semibold">
            Name
            <input value={name} maxLength={12} onChange={(e) => setName(e.target.value)} className="h-[44px] min-w-0 flex-1 select-text rounded-xl border border-line bg-panel px-3 text-[16px]" />
          </label>
          <div className="rounded-xl border border-line p-2">
            <p className="pb-1.5"><b>Grow one from {p.name}, free.</b> {can.text}</p>
            <Btn look={can.ok ? "main" : "plain"} disabled={!can.ok} className="w-full" onClick={() => { stage.propagate(name); onClose(); }}>{sp.young?.act ?? "Sow a seed"}</Btn>
          </div>
          <div className="grid gap-1.5 rounded-xl border border-line p-2">
            <p><b>Or buy another {sp.one}.</b></p>
            <Varieties kind={g.kind} value={v} pick={setV} />
            <Btn disabled={g.coins < PRICE} onClick={() => { stage.buyPlant(v, name, PRICE); onClose(); }}>Buy it for {PRICE} coins</Btn>
          </div>
        </>
      )}
      <p className="font-bold">Want a different kind?</p>
      <More name={p.name} brief />
    </div>
  );
}

const Steps = ({ children }: { children: ReactNode }) => <ol className="grid list-decimal gap-1 pl-5">{children}</ol>;

/** How to keep another kind: one home screen icon each. */
export function More({ name, brief = false }: { name: string; brief?: boolean }) {
  const site = <a className="font-bold text-accent underline" href="/" target="_blank" rel="noreferrer">plant-pets.freegamestore.online</a>;
  return (
    <div className="grid gap-2 text-[14px] leading-snug">
      <p>Each app grows one kind of plant. For another kind, add Plant Pets to your home screen again. Every icon has its own windowsill.</p>
      {movesOut() ? (
        <Steps>
          {atHome() ? <li>Open {site} in your browser.</li> : null}
          {atHome() || !name ? <li>Choose your new plant there.</li> : null}
          <li>In the browser menu, tap <b>Add to Home screen</b> or <b>Install</b>.</li>
          {!atHome() && name ? <li>{name} moves to its own icon, and this page is free for a new plant.</li> : null}
        </Steps>
      ) : (
        <Steps>
          <li>{atHome() ? <>Open {site} in Safari.</> : "Stay on this page in your browser."}</li>
          <li>Tap <b>Share</b>, then <b>Add to Home Screen</b>.</li>
          <li>Give it a new name, open the new icon and choose a plant.</li>
        </Steps>
      )}
      {!brief && <Offline />}
    </div>
  );
}
function Offline() {
  const ok = useSyncExternalStore(onOffline, offlineReady);
  return <p>{ok ? <b>Ready to play without internet.</b> : "Getting ready to play without internet."} Open each new icon once while you're online.</p>;
}
export function MoreSheet({ s, onClose, startOver }: Props) {
  return (
    <Sheet title="More plants" onClose={onClose}>
      <div className="grid gap-3">
        <More name={s.g.adopted ? s.p.name : ""} />
        <StartOver s={s} startOver={startOver} />
      </div>
    </Sheet>
  );
}

/** Back to choosing, for this icon only. It asks twice, and the safe answer always comes first. */
export function StartOver({ s, startOver }: Pick<Props, "s" | "startOver">) {
  const [asked, setAsked] = useState(0);
  if (!s.g.adopted) return null;
  const all = s.g.plants.map((x) => x.name).join(" and ");
  if (!asked)
    return (
      <div className="grid gap-2 text-[14px] leading-snug">
        <p>Want a different kind of plant on this icon? You can start over from the beginning.</p>
        <Btn onClick={() => setAsked(1)}>Start over</Btn>
      </div>
    );
  return (
    <div role="group" aria-label="Start over" className="grid gap-2 rounded-2xl border-2 border-danger p-3 text-[15px] leading-snug" aria-live="polite">
      <p className="font-display text-[18px] font-bold leading-tight">{asked === 1 ? `Say goodbye to ${all}?` : "Are you really sure?"}</p>
      <p>{asked === 1 ? `Your plants, your ${s.g.coins} coins, your pots and the album will all be gone from this icon.` : `This can't be undone. ${all} won't come back.`}</p>
      <Btn look="main" onClick={() => setAsked(0)}>Keep growing</Btn>
      <Btn className="!text-danger" onClick={() => (asked === 1 ? setAsked(2) : startOver())}>{asked === 1 ? "Yes, start over" : "Yes, delete everything"}</Btn>
      <p className="text-[13px] text-muted">Plants on your other home screen icons stay as they are.</p>
    </div>
  );
}

export function ShopSheet({ stage, s, onClose }: Props) {
  const { g, p } = s;
  const [tab, setTab] = useState<"pots" | "things" | "walls">("pots");
  const list = tab === "pots" ? POTS : tab === "things" ? THINGS : Object.entries(WALLS).map(([id, w]) => ({ id, name: w.name, cost: w.cost }));
  return (
    <Sheet title="Shop" onClose={onClose} extra={<span className="text-[15px] font-bold">{g.coins} coins</span>}>
      <div className="mb-1.5 grid shrink-0 grid-cols-3 gap-1 rounded-xl bg-panel p-0.5">
        {([["pots", "Pots"], ["things", "Things"], ["walls", "Walls"]] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={`min-h-[44px] rounded-lg text-[min(14px,4vw)] font-bold ${tab === k ? "bg-paper text-ink" : "text-muted"}`}>{l}</button>)}
      </div>
      <div className="grid min-h-[222px] grid-cols-4 content-start gap-1.5 landscape:min-h-0">
        {list.map((x) => {
          const own = x.id !== "ladybird" && (x.cost === 0 || g.owned.includes(x.id));
          const used = tab === "pots" ? p.pot === x.id : tab === "walls" ? g.wall === x.id : g.out.includes(x.id);
          const word = x.id === "ladybird" && g.ladybirds ? `${x.cost} (have ${g.ladybirds})` : used ? "In use" : own ? "Use" : String(x.cost);
          return (
            <button key={x.id} type="button" className={`${TILE} ${used ? "!border-accent" : ""} ${!own && g.coins < x.cost ? "opacity-55" : ""}`} onClick={() => stage.buy(x.id)}>
              <Pic id={x.id} size={30} />
              {x.name}
              <span className="text-[12px] font-bold text-accent">{word}</span>
            </button>
          );
        })}
      </div>
      <p className={NOTE}>{tab === "things" ? "The globe and the lamp really help. The rest are for fun." : "Good care, new diary pages and games earn coins."}</p>
    </Sheet>
  );
}
