import { GameShell, GameTopbar, useSound } from "@freegamestore/games";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { dressPage, watch } from "./game/copy";
import { MINIS } from "./game/games";
import type { Topic } from "./game/guides";
import * as S from "./game/sim";
import { type Kind, SPECIES } from "./game/species";
import { type Snap, Stage } from "./game/stage";
import { Bar, Btn, Icon, type IconName } from "./ui/bits";
import { Choose, Farewell } from "./ui/choose";
import { GuideSheet } from "./ui/guide";
import { CheckSheet, FeedSheet, LightSheet, More, MoreSheet, PlaySheet, PotSheet, ShopSheet, StartOver } from "./ui/sheets";

type Open = "light" | "feed" | "pot" | "play" | "check" | "shop" | "more" | null;
const SHEETS = { light: LightSheet, feed: FeedSheet, pot: PotSheet, play: PlaySheet, check: CheckSheet, shop: ShopSheet, more: MoreSheet };

const Rules = ({ s, startOver }: { s: Snap; startOver: () => void }) => (
  <div className="grid gap-3 text-[16px] leading-snug">
    <p>Choose one plant and its variety, and grow it on your windowsill. It needs what the real one needs, so you'll know what to do when you get one.</p>
    <p><b>Water:</b> hold to pour, and let go in the green band. Too much is as bad as too little.</p>
    <p><b>Light:</b> choose a spot, and turn the pot so it grows straight.</p>
    <p><b>Feed:</b> some foods help it and some harm it.</p>
    <p><b>Tidy:</b> tap the marks to snip, wipe, pick fruit and remove pests.</p>
    <p><b>Repot:</b> give it fresh soil, and a bigger pot when the roots fill the old one.</p>
    <p><b>Check-up:</b> see what's wrong and how to fix it, and follow its diary.</p>
    <p><b>Next day:</b> skip to tomorrow morning. A day takes four minutes by itself, and ten days make a season.</p>
    <p>When the game is closed your plant lives in real time, so look in every few days. Without care it can die, and then you can try again.</p>
    <p><b>Care guide:</b> tap the book to learn about the real plant.</p>
    <p className="font-bold">More plants</p>
    <p className="text-[14px]">You can keep three of the same kind together. Open Check-up, then New plant.</p>
    <More name={s.g.adopted ? s.p.name : ""} />
    {s.g.adopted && <p className="font-bold">Start over</p>}
    <StartOver s={s} startOver={startOver} />
    <p>More free games at <a className="font-bold text-accent underline" href="https://freegamestore.online">freegamestore.online</a>.</p>
  </div>
);

/** `pick` is the plant this home screen copy was added for, `moved` says that the last one just moved to its own. */
export default function App({ pick = null, moved = false }: { pick?: Kind | null; moved?: boolean }) {
  const [stage] = useState(() => {
    const st = new Stage();
    if (pick && pick in SPECIES && pick !== st.read().g.kind) st.dress(pick);
    if (moved) st.say("It's on your home screen now. This page is free for a new plant.", 8);
    return st;
  });
  const s = useSyncExternalStore(stage.subscribe, stage.read);
  const { kind, adopted, coins, clock } = s.g;
  const { name } = s.p;
  const [begun, setBegun] = useState(0);
  /** Back to choosing. Only this copy's save is replaced; every other icon has a save of its own. */
  const startOver = () => {
    S.save(S.fresh(kind));
    stage.reload();
    stage.hideTip();
    stage.say("Choose your new plant.");
    setBegun(begun + 1);
  };

  useEffect(() => dressPage(kind, adopted ? name : `My ${SPECIES[kind].label}`), [kind, adopted, name]);
  useEffect(() => watch(() => location.replace("/?moved=1"), () => stage.reload()), [stage]);
  return (
    <GameShell
      topbar={
        <GameTopbar
          key={begun}
          title={adopted ? name : "Plant Pets"}
          stats={[{ label: "Coins", value: coins, accent: true }, { label: adopted ? S.seasonName(s.g) : "Day", value: adopted ? `Day ${Math.floor(clock) + 1}` : 1 }]}
          rules={<Rules s={s} startOver={startOver} />}
        />
      }
    >
      <Window key={begun} stage={stage} s={s} startOver={startOver} />
    </GameShell>
  );
}

function Window({ stage, s, startOver }: { stage: Stage; s: Snap; startOver: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { muted } = useSound();
  const [open, setOpen] = useState<Open>(null);
  const [page, setPage] = useState<Topic | null>(null);
  const { g, p } = s;

  useEffect(() => stage.attach(canvas.current!), [stage]);
  useEffect(() => stage.audio.setMuted(muted), [stage, muted]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const at = e.target as HTMLElement;
      const down = e.type === "keydown";
      if (e.key === "Escape" && down) {
        setOpen(null);
        setPage(null);
      }
      if (down && (e.key === "ArrowLeft" || e.key === "ArrowRight")) stage.nudge(e.key === "ArrowLeft" ? -1 : 1);
      if (e.key !== " " || e.repeat || /INPUT|BUTTON|A/.test(at.tagName)) return;
      e.preventDefault();
      stage.space(down);
    };
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
    };
  }, [stage]);

  const free = g.adopted && p.alive && s.mode === "home";
  const Panel = open && (free || open === "more") ? SHEETS[open] : null;
  const guide = (topic: Topic) => {
    stage.hideTip();
    setOpen(null);
    setPage(topic);
  };
  const words = s.toast || (free && !open && !page && !s.tip && s.plea ? `${s.plea}.` : "");
  const sp = SPECIES[g.kind];
  const round = "absolute right-2 flex h-[52px] w-[52px] flex-col items-center justify-center rounded-2xl border border-line bg-paper text-[12px] font-bold leading-tight shadow-md";
  return (
    <div className="relative flex h-full min-h-0 w-full flex-col overflow-hidden bg-paper text-ink landscape:flex-row">
      <div className="relative min-h-0 min-w-0 flex-1">
        <canvas ref={canvas} className="absolute inset-0 h-full w-full touch-none" role="img" aria-label={g.adopted ? `${p.name}, your ${sp.one}, on the windowsill` : `A grown ${sp.one}, ${sp.varieties[p.v]!.name}`} />
        <div className={`pointer-events-none absolute left-2 right-[66px] top-2 flex justify-center ${open || page ? "landscape:right-[104px]" : ""}`} aria-live="polite">
          {s.hazard ? (
            <Btn look="main" className="pointer-events-auto !bg-danger shadow-lg" onClick={() => stage.fixHazard()}>{s.hazard}</Btn>
          ) : words ? (
            <p className="max-w-[340px] rounded-2xl border border-line bg-paper px-4 py-2 text-center text-[15px] font-semibold leading-tight shadow-lg">{words}</p>
          ) : s.tip && !open && !page ? (
            <button type="button" onClick={() => guide(s.tip!.topic)} className="pointer-events-auto flex min-h-[44px] max-w-[340px] items-center gap-2.5 rounded-2xl border-2 border-accent bg-paper px-3 py-2 text-left text-[15px] font-semibold leading-tight shadow-lg">
              <span className="shrink-0 text-accent"><Icon name="book" /></span>
              <span><span className="block text-[13px] font-bold text-accent">Caring for a real {sp.one}</span>{s.tip.text}</span>
            </button>
          ) : null}
        </div>
        {(free || !g.adopted) && !open && !page && (
          <button type="button" onClick={() => guide("water")} className={`${round} top-2`}><Icon name="book" size={20} />Guide</button>
        )}
        {free && !open && !page && !s.hazard && (
          <button type="button" aria-label="Next day" onClick={() => stage.tomorrow()} className={`${round} top-[66px]`}><Icon name="moon" size={20} />Next</button>
        )}
      </div>
      <div className={`flex shrink-0 flex-col justify-center border-t border-line bg-paper p-2 ${g.adopted ? "h-[156px]" : "h-[216px] tall:h-[254px]"} landscape:h-auto landscape:w-[236px] landscape:border-l landscape:border-t-0`}>
        {!g.adopted ? <Choose stage={stage} s={s} more={() => setOpen("more")} /> : !p.alive ? <Farewell key={p.id} stage={stage} s={s} more={() => setOpen("more")} /> : s.mode === "home" ? <Care stage={stage} s={s} open={setOpen} /> : <Task stage={stage} s={s} />}
      </div>
      {page && <GuideSheet kind={g.kind} start={page} onClose={() => setPage(null)} />}
      {Panel && <Panel key={open === "check" ? "check" : p.id} stage={stage} s={s} onClose={() => setOpen(null)} startOver={startOver} />}
    </div>
  );
}

function Care({ stage, s, open }: { stage: Stage; s: Snap; open: (o: Open) => void }) {
  const { g, p } = s;
  const sp = SPECIES[g.kind];
  const todo = Object.values(s.jobs).reduce((a, b) => a + b, 0);
  const bad = S.troubles(g, p)[0];
  const stake = S.needsStake(g, p);
  const small = (t: string) => <span className="whitespace-nowrap text-[12px] font-semibold leading-none text-muted">{t}</span>;
  const list: { icon: IconName; label: string; under: React.ReactNode; warn?: boolean; dot?: boolean; go: () => void }[] = [
    { icon: "water", label: "Water", under: <Bar value={p.water} label="Water" good={sp.band} />, warn: p.water < sp.band[0] * 0.6, go: () => stage.startWater() },
    { icon: "light", label: "Light", under: <Bar value={S.light(g, p) * 100} label="Light" />, dot: Math.abs(p.lean) > 0.42, go: () => open("light") },
    { icon: "food", label: "Feed", under: <Bar value={p.food} label="Food" />, go: () => open("feed") },
    { icon: "tidy", label: "Tidy", under: small(todo ? `${todo} to do` : "All tidy"), dot: todo > 0, go: () => (todo ? stage.startTidy() : stage.say("Nothing to snip, pick or wipe today.", 2.6)) },
    { icon: "pot", label: "Repot", under: small(stake ? "Wobbly" : p.roots > 90 ? "Pot is full" : p.roots > 78 ? "Soon" : "Roomy"), dot: stake || p.roots > 90, go: () => open("pot") },
    { icon: "play", label: "Play", under: small("4 games"), go: () => open("play") },
    { icon: "check", label: "Check-up", under: <Bar value={p.health} label="Health" />, warn: p.health < 25, dot: (bad?.bad ?? 0) >= 22, go: () => open("check") },
    { icon: "shop", label: "Shop", under: small(`${g.coins} coins`), go: () => open("shop") },
  ];
  return (
    <div className="mx-auto grid h-full w-full max-w-[640px] grid-cols-4 grid-rows-2 gap-1.5 landscape:max-h-[380px] landscape:grid-cols-2 landscape:grid-rows-4">
      {list.map(({ icon, label, under, warn, dot, go }) => (
        <button key={icon} type="button" aria-label={dot ? `${label}, needs a look` : label} onClick={go} className={`flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-xl border bg-panel px-2 transition-transform active:scale-[.97] ${warn ? "border-danger text-danger" : "border-line"}`}>
          <span className="relative"><Icon name={icon} size={22} />{dot && <span className="absolute -right-2 -top-1 h-2.5 w-2.5 rounded-full bg-accent" />}</span>
          <span className="whitespace-nowrap text-[13px] font-bold leading-none">{label}</span>
          {under}
        </button>
      ))}
    </div>
  );
}

/** The panel while the watering can is out, while tidying and during the little games. */
function Task({ stage, s }: { stage: Stage; s: Snap }) {
  const { g, p, mini: m } = s;
  const sp = SPECIES[g.kind];
  const title = "font-display text-[19px] font-bold leading-tight";
  if (s.mode === "water")
    return (
      <div className="mx-auto grid w-full max-w-[420px] gap-1.5 text-center">
        <h2 className={title}>The soil is {s.soil}</h2>
        {sp.rain ? (
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-panel p-0.5" role="group" aria-label="Which water">
            {[false, true].map((r) => <button key={String(r)} type="button" aria-pressed={s.rain === r} onClick={() => stage.setRain(r)} className={`min-h-[44px] rounded-lg text-[14px] font-bold ${s.rain === r ? "bg-paper text-ink" : "text-muted"}`}>{r ? "Rainwater" : "Tap water"}</button>)}
          </div>
        ) : <p className="min-h-[36px] text-[15px] leading-tight">Hold to pour. Let go when the pointer is in the green band.</p>}
        <div className="flex gap-1.5 landscape:flex-col">
          <Btn look="main" className="flex-[2] touch-none text-[17px]" onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); stage.pour(true); }} onPointerUp={() => stage.pour(false)} onPointerCancel={() => stage.pour(false)} onKeyDown={(e) => (e.key === " " || e.key === "Enter") && !e.repeat && stage.pour(true)} onKeyUp={() => stage.pour(false)}>Hold to water</Btn>
          <Btn className="flex-1" onClick={() => stage.home()}>Done</Btn>
        </div>
      </div>
    );
  if (s.mode === "tidy")
    return (
      <div className="mx-auto grid w-full max-w-[420px] gap-1.5 text-center">
        <h2 className={title}>Tidy up {p.name}</h2>
        <p className="min-h-[36px] text-[15px] leading-tight">{s.jobs.shoot ? `Tap the marks. ${sp.shoot!.act} a ${sp.shoot!.name} only if you want to.` : "Tap the marks on the plant."}</p>
        <div className="flex gap-1.5 landscape:flex-col">
          <Btn className="flex-1" onClick={() => stage.tidyNext()}>Do the next one</Btn>
          {p.bugs > 0 && g.ladybirds > 0 && <Btn className="flex-1" onClick={() => stage.ladybirds()}>Ladybirds ({g.ladybirds})</Btn>}
          <Btn look="main" className="flex-1" onClick={() => stage.home()}>Done</Btn>
        </div>
      </div>
    );
  if (!m) return null;
  const def = MINIS.find((x) => x.id === m.id)!;
  if (m.over)
    return (
      <div className="mx-auto grid w-full max-w-[420px] gap-1.5 text-center">
        <h2 className={title}>{m.record ? `New best: ${m.got}!` : `${def.name}: ${m.got}`}</h2>
        <p className="min-h-[36px] text-[15px] leading-tight">{m.got ? `You won ${m.coins} ${m.coins === 1 ? "coin" : "coins"}. Your best is ${m.best}.` : "Have another go."}</p>
        <div className="flex gap-1.5 landscape:flex-col">
          <Btn look="main" className="flex-1" onClick={() => stage.start(m.id)}>Again</Btn>
          <Btn className="flex-1" onClick={() => stage.home()}>Done</Btn>
        </div>
      </div>
    );
  if (m.doctor) {
    const { round, clue, choices, said } = m.doctor;
    return (
      <div className="mx-auto grid w-full max-w-[420px] gap-1.5 text-center">
        <p className="grid min-h-[56px] place-items-center text-[15px] font-semibold leading-tight">{said ? said.text : `${round} of 5. ${clue} What does it need?`}</p>
        {said ? (
          <Btn look="main" onClick={() => stage.skip()}>{said.ok ? "Right! Next" : "Next"}</Btn>
        ) : (
          <div className="grid grid-cols-3 gap-1.5 landscape:grid-cols-1">{choices.map((c, i) => <Btn key={c} className="!px-1 !text-[14px]" onClick={() => stage.choose(i)}>{c}</Btn>)}</div>
        )}
        <button type="button" className="min-h-[44px] text-[14px] font-bold text-muted landscape:hidden" onClick={() => stage.home()}>Stop</button>
        <Btn className="hidden landscape:block" onClick={() => stage.home()}>Stop</Btn>
      </div>
    );
  }
  return (
    <div className="mx-auto grid w-full max-w-[420px] gap-1.5 text-center">
      <h2 className={title}>{def.name}: {m.got}</h2>
      <p className="min-h-[36px] text-[15px] leading-tight">{def.how} {m.left} s left.</p>
      <Btn onClick={() => stage.home()}>Stop</Btn>
    </div>
  );
}
