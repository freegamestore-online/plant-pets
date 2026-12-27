import type { ReactNode } from "react";
import { potOf } from "../game/pots";
import { WALLS } from "../game/room";

const LINES = {
  book: "M12 6.500C10 5 7 4.500 3.500 4.800v13.700c3.500-.3 6.500.2 8.500 1.700 2-1.500 5-2 8.500-1.700V4.800C17 4.500 14 5 12 6.500ZM12 6.500v13.700",
  water: "M12 3c4 5 6 7.7 6 10.500a6 6 0 0 1-12 0C6 10.7 8 8 12 3ZM9.500 14a2.700 2.700 0 0 0 2.500 2.700",
  light: "M12 7.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9ZM12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M4.900 4.900l1.800 1.800M17.300 17.300l1.800 1.800M4.900 19.100l1.800-1.800M17.300 6.700l1.800-1.800",
  food: "M9 3h6v4l2 3v11H7V10l2-3V3ZM9 7h6M12 12.500c2 1.500 2 4 0 5.500-2-1.500-2-4 0-5.500Z",
  tidy: "M6 15.500a2.700 2.700 0 1 0 0 5.400 2.700 2.700 0 0 0 0-5.400ZM18 15.500a2.700 2.700 0 1 0 0 5.400 2.700 2.700 0 0 0 0-5.400ZM7.500 16L16.500 3M16.500 16L7.500 3",
  pot: "M5 9h14v3.500H5V9ZM6.500 12.500h11L16 21H8l-1.500-8.500ZM12 9V6.500M12 6.500C12 4 10 3 7.500 3c0 2.500 2 3.500 4.500 3.500ZM12 6.500c0-1.500 1.500-2.700 4-2.700 0 1.900-1.500 2.700-4 2.700",
  play: "M12 3l2.700 5.600 6.100.8-4.500 4.200 1.100 6.100L12 16.800l-5.400 2.900 1.100-6.100L3.200 9.400l6.100-.8L12 3Z",
  check: "M12 20C5 15.500 3 12 3 8.800A4.600 4.600 0 0 1 12 7a4.600 4.600 0 0 1 9 1.800C21 12 19 15.500 12 20ZM7 12h2.500l1.500-3 2 5 1.200-2H17",
  shop: "M5 8h14l1 12H4L5 8ZM9 10V7a3 3 0 0 1 6 0v3",
  grow: "M12 21V11M12 13C12 8 8.500 5.500 3.500 5.500c0 5 3.500 7.500 8.500 7.500ZM12 11c0-4 3-6.500 8.500-6.500 0 4.500-3.500 6.500-8.500 6.500",
  help: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM9.500 9.500a2.500 2.500 0 1 1 3.700 2.200c-.8.400-1.200 1-1.200 1.900M12 16.800v.1",
  moon: "M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10ZM15 4.500h4l-4 4.500h4",
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4v-9Z",
  close: "M6 6l12 12M18 6L6 18",
} as const;
export type IconName = keyof typeof LINES;

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={LINES[name]} />
    </svg>
  );
}

const LOOK = {
  main: "bg-accent text-paper",
  plain: "bg-panel text-ink border border-line",
  quiet: "text-ink",
};

export function Btn({ look = "plain", className = "", ...rest }: { look?: keyof typeof LOOK } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={`min-h-[44px] min-w-[44px] rounded-xl px-3 text-[15px] font-bold leading-tight transition-transform active:scale-[.97] disabled:opacity-45 ${LOOK[look]} ${className}`} {...rest} />;
}

/** `good` is where the value should be. Without it, more is better. */
export function Bar({ value, label, good }: { value: number; label: string; good?: [number, number] }) {
  const v = Math.round(value);
  const colour = good ? (v < good[0] * 0.6 || v > good[1] + 12 ? "bg-danger" : v < good[0] || v > good[1] + 4 ? "bg-warning" : "bg-success") : v < 25 ? "bg-danger" : v < 50 ? "bg-warning" : "bg-success";
  return (
    <span className="block h-[6px] w-full overflow-hidden rounded-full bg-line" role="meter" aria-label={label} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
      {/* dynamic: the width is the value */}
      <span className={`block h-full rounded-full ${colour}`} style={{ width: `${v}%` }} />
    </span>
  );
}

/** Slides over the buttons, so the plant stays in view above it. */
export function Sheet({ title, onClose, extra, children }: { title: string; onClose: () => void; extra?: ReactNode; children: ReactNode }) {
  return (
    <section role="dialog" aria-label={title} className="absolute inset-x-0 bottom-0 z-20 flex max-h-full flex-col rounded-t-2xl border-t border-line bg-paper px-3 pb-3 shadow-[0_-8px_30px_rgba(0,0,0,.22)] landscape:inset-y-0 landscape:left-auto landscape:w-[332px] landscape:rounded-none landscape:border-l landscape:border-t-0">
      <header className="mx-auto flex h-[48px] w-full max-w-[560px] shrink-0 items-center gap-2">
        <h2 className="flex-1 font-display text-[19px] font-bold">{title}</h2>
        {extra}
        <Btn look="quiet" className="-mr-2 grid place-items-center !px-0" aria-label="Close" onClick={onClose}>
          <Icon name="close" />
        </Btn>
      </header>
      <div className="mx-auto flex min-h-0 w-full max-w-[560px] flex-1 flex-col overflow-y-auto overscroll-contain">{children}</div>
    </section>
  );
}

export const box = (on: boolean) => `min-w-0 rounded-xl border-2 bg-panel font-bold leading-tight ${on ? "border-accent" : "border-line"}`;

/** Small colour pictures of feeds, soils, things and games. */
const bottle = (fill: string, cap: string, mark: ReactNode) => <><path d="M14 9h10v5l4 5v14a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2V19l4-5Z" fill={fill} /><rect x="13" y="4" width="12" height="6" rx="1.500" fill={cap} /><rect x="12" y="20" width="14" height="11" rx="1.500" fill="#fffdf5" />{mark}</>;
const heap = (dark: string, light: string, big: boolean) => <><path d="M4 31c3-12 9-18 15-18s12 6 15 18Z" fill={dark} />{[[11, 27], [16, 20], [22, 24], [27, 28], [19, 29], [23, 18]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx={big ? 3.8 : 1.8} ry={big ? 2.4 : 1.400} fill={light} transform={`rotate(${i * 50} ${x} ${y})`} />)}</>;
const ART: Record<string, ReactNode> = {
  general: bottle("#4b8fbd", "#2f6489", <path d="M19 30v-5m0 2c-3 0-4-2-4-4 3 0 4 2 4 4Zm0-1c3 0 4-1.500 4-3.500-3 0-4 1.500-4 3.500Z" fill="#4f9a3f" stroke="#4f9a3f" />),
  "tomato feed": bottle("#c9402f", "#8d2a1e", <circle cx="19" cy="25.500" r="4" fill="#e2573d" />),
  "cactus feed": bottle("#5f9a55", "#3e6d38", <><rect x="17" y="21.500" width="4" height="9" rx="2" fill="#4f9a3f" /><path d="M15 26v-2M23 27v-3" stroke="#4f9a3f" strokeWidth="2" /></>),
  "orchid feed": bottle("#a567b5", "#74417f", <g fill="#e58fc0"><circle cx="16.500" cy="24" r="2.500" /><circle cx="21.500" cy="24" r="2.500" /><circle cx="19" cy="28" r="2.500" /></g>),
  "bonsai feed": bottle("#b98a4d", "#7d5a2c", <><path d="M19 30v-4" stroke="#7a5230" strokeWidth="2" /><ellipse cx="19" cy="24" rx="5" ry="2.500" fill="#4f9a3f" /></>),
  fly: <><ellipse cx="13" cy="15" rx="8" ry="4.500" fill="#cfe0e8" transform="rotate(30 13 15)" /><ellipse cx="25" cy="15" rx="8" ry="4.500" fill="#cfe0e8" transform="rotate(-30 25 15)" /><ellipse cx="19" cy="22" rx="5.500" ry="9" fill="#3b4048" /><circle cx="19" cy="12" r="4.500" fill="#4c525c" /><circle cx="16.500" cy="11" r="1.800" fill="#c2352b" /><circle cx="21.500" cy="11" r="1.800" fill="#c2352b" /></>,
  compost: <>{heap("#5b3f2b", "#8a6547", false)}<path d="M13 15c4-1 6-4 6-8-5 0-7 3-6 8Z" fill="#a7b84d" /><path d="M24 17c4 1 7-1 8-4-4-2-8 0-8 4Z" fill="#d98a3d" /></>,
  fizzy: <><path d="M11 9h16l-2 25H13Z" fill="#b8472f" /><rect x="10" y="6" width="18" height="4" rx="1.500" fill="#e8e2d6" /><path d="M21 6l3-5" stroke="#4b8fbd" strokeWidth="2.500" /><g fill="#f3d9c8"><circle cx="16" cy="17" r="1.800" /><circle cx="21" cy="22" r="1.500" /><circle cx="17" cy="27" r="1.500" /></g></>,
  burger: <><path d="M5 17C6 9 13 6 19 6s13 3 14 11Z" fill="#d99a4a" /><path d="M4 19q4 4 7.500 0t7.500 0 7.500 0 7.500 0v3H4Z" fill="#6fae4a" /><rect x="5" y="21" width="28" height="6" rx="3" fill="#7a4528" /><path d="M6 28h26c0 4-3 5-5 5H11c-2 0-5-1-5-5Z" fill="#cf8f40" /></>,
  multi: heap("#4b3324", "#7d5f47", false),
  gritty: heap("#6e5a45", "#cbb89a", false),
  bark: heap("#5a3823", "#9c6f4b", true),
  bog: heap("#5d5a34", "#a3a06c", false),
  bonsai: heap("#8a5a3a", "#d0a27c", false),
  rain: <><path d="M9 20h20l-2.500 14h-15Z" fill="#c9553d" /><path d="M9 20c1-9 19-9 20 0" fill="none" stroke="#8a8f94" strokeWidth="2" /><ellipse cx="19" cy="20" rx="10" ry="2.500" fill="#7ec0dd" /><g fill="#5aa9cf"><path d="M12 3c2 3 2.500 4 2.500 5a2.500 2.500 0 0 1-5 0c0-1 .500-2 2.500-5ZM26 5c2 3 2.500 4 2.500 5a2.500 2.500 0 0 1-5 0c0-1 .500-2 2.500-5Z" /></g></>,
  bugs: <><ellipse cx="19" cy="22" rx="9" ry="11" fill="#8dbb45" /><circle cx="19" cy="11" r="5" fill="#7aa838" /><path d="M10 18L5 15M10 23H4M11 28l-5 4M28 18l5-3M28 23h6M27 28l5 4M17 7l-3-5M21 7l3-5" stroke="#5c8428" strokeWidth="2" /><circle cx="17" cy="11" r="1.300" fill="#222" /><circle cx="21" cy="11" r="1.300" fill="#222" /></>,
  bee: <><ellipse cx="15" cy="12" rx="6" ry="9" fill="#d7e8ef" transform="rotate(-25 15 12)" /><ellipse cx="24" cy="12" rx="6" ry="9" fill="#e6f2f7" transform="rotate(20 24 12)" /><ellipse cx="19" cy="23" rx="13" ry="9" fill="#f3b62f" /><path d="M16 14.500v17M22 14.500v17" stroke="#3a2c1c" strokeWidth="3.500" /><circle cx="28" cy="21" r="1.500" fill="#222" /></>,
  doctor: <><rect x="6" y="12" width="26" height="20" rx="3" fill="#d8453a" /><path d="M14 12V8h10v4" fill="none" stroke="#8d2a1e" strokeWidth="2.500" /><path d="M19 17v10M14 22h10" stroke="#fff" strokeWidth="4" /></>,
  globe: <><path d="M17 20h4v15l-2 2-2-2Z" fill="#b7dbe8" /><circle cx="19" cy="13" r="10" fill="#7cc0de" /><ellipse cx="15.500" cy="9.500" rx="2.500" ry="3.500" fill="#fff" opacity=".8" /></>,
  lamp: <><path d="M10 34h18M19 34V15" stroke="#6b7680" strokeWidth="3" /><path d="M8 15C9 7 14 4 19 4s10 3 11 11Z" fill="#c77fd0" /><path d="M11 17l-3 9M19 17v0M27 17l3 9" stroke="#e8a9ef" strokeWidth="2" /></>,
  ladybird: <><ellipse cx="19" cy="21" rx="12" ry="12" fill="#d8392e" /><path d="M9 14a11 11 0 0 1 20 0Z" fill="#2c2628" /><path d="M19 10v23" stroke="#2c2628" strokeWidth="2" /><g fill="#2c2628"><circle cx="13.500" cy="20" r="2.300" /><circle cx="24.500" cy="20" r="2.300" /><circle cx="15" cy="27" r="2" /><circle cx="23" cy="27" r="2" /></g></>,
  lights: <><path d="M3 9q16 14 32 0" stroke="#5c6a52" strokeWidth="1.800" fill="none" />{[[8, 15, "#f3b62f"], [15, 19, "#d8453a"], [23, 19, "#4b8fbd"], [30, 15, "#6fae4a"]].map(([x, y, f]) => <ellipse key={x} cx={x} cy={y} rx="3" ry="4.500" fill={f as string} />)}</>,
  gnome: <><path d="M19 2l8 15H11Z" fill="#d8453a" /><circle cx="19" cy="18" r="5" fill="#f3c9a8" /><path d="M11 18c1 12 15 12 16 0l-3 1a5 5 0 0 1-10 0Z" fill="#f7f4ec" /><path d="M11 25h16v10H11Z" fill="#4b8fbd" /><path d="M14 22c1 6 9 6 10 0Z" fill="#f7f4ec" /></>,
  frog: <><ellipse cx="19" cy="25" rx="14" ry="9" fill="#5fae5a" /><circle cx="12" cy="14" r="5" fill="#5fae5a" /><circle cx="26" cy="14" r="5" fill="#5fae5a" /><circle cx="12" cy="13.500" r="2.200" fill="#222" /><circle cx="26" cy="13.500" r="2.200" fill="#222" /><path d="M11 25q8 5 16 0" stroke="#2f6e35" strokeWidth="2" fill="none" /></>,
};

export function Pic({ id, size = 38 }: { id: string; size?: number }) {
  const wall = WALLS[id];
  const art = ART[id];
  const pot = potOf(id);
  return (
    <svg width={size} height={size} viewBox="0 0 38 38" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {art ?? (wall ? (
        <><rect x="4" y="4" width="30" height="30" rx="5" fill={wall.top} stroke="#00000033" /><path d="M4.500 24h29v5a5 5 0 0 1-5 5h-19a5 5 0 0 1-5-5Z" fill={wall.low} /></>
      ) : (
        <>
          <path d={id === "tray" ? "M5 18h28l-3 10H8Z" : "M8 12h22l-3.500 21h-15Z"} fill={pot.base} stroke="#00000033" />
          <rect x={id === "tray" ? 3 : 6} y={id === "tray" ? 14 : 8} width={id === "tray" ? 32 : 26} height="6" rx="2" fill={pot.trim} stroke="#00000033" />
          {id === "dots" && <g fill={pot.trim}><circle cx="15" cy="19" r="2" /><circle cx="23" cy="19" r="2" /><circle cx="19" cy="26" r="2" /></g>}
          {id === "stripe" && <path d="M10.500 20h17M11.500 26h15" stroke={pot.trim} strokeWidth="3" />}
          {id === "drip" && <path d="M9 14h20l-2 6-3-3-3 7-4-7-3 5-3-3Z" fill={pot.trim} />}
          {(id === "face" || id === "cat") && <><path d="M13 21q2 2 4 0M21 21q2 2 4 0M17.500 26q1.500 1.500 3 0" stroke={id === "cat" ? "#f6efe0" : "#6b3a30"} strokeWidth="1.600" fill="none" />{id === "cat" && <path d="M7 9l2-7 5 6ZM31 9l-2-7-5 6Z" fill={pot.base} />}</>}
          {id === "stone" && <g fill="#8f897c"><circle cx="14" cy="18" r="1" /><circle cx="22" cy="20" r="1.300" /><circle cx="17" cy="25" r="1.200" /><circle cx="24" cy="28" r="1" /></g>}
        </>
      ))}
    </svg>
  );
}
