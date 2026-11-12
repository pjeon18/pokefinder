import { motion } from "framer-motion";
import type { ReactNode } from "react";
import {
  STAT_LABELS,
  TYPE_COLOR,
  ballIcon,
  itemIcon,
  spriteStatic,
  statColor,
  type EvoLink,
  type Pokemon,
} from "../lib/content";
import { hang } from "../lib/motion";
import { Grass } from "./Scene";

export const HINT_TITLES = ["Learnset", "Base stats", "Evolution", "Silhouette"];

/** Hint n is marked by the nth ball: Poké, Great, Ultra, Master. */
export function HintBall({ n, on, size = 36 }: { n: number; on: boolean; size?: number }) {
  return (
    <img
      src={ballIcon(n)}
      alt={`Hint ${n}`}
      width={size}
      height={size}
      className="pixel shrink-0 transition-[filter,opacity] duration-300"
      style={{ width: size, height: size, filter: on ? undefined : "grayscale(1)", opacity: on ? 1 : 0.35 }}
    />
  );
}

export function HintCard({
  n,
  shown,
  next,
  children,
  className = "",
}: {
  n: number;
  shown: boolean;
  next: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`card p-5 sm:p-6 flex flex-col ${className}`} aria-label={`Hint ${n}: ${HINT_TITLES[n - 1]}`}>
      <div className="flex items-center gap-3 mb-4">
        <HintBall n={n} on={shown} />
        <h2 className="text-[22px] font-black leading-none">{HINT_TITLES[n - 1]}</h2>
      </div>
      {shown ? (
        <motion.div {...hang} className="flex-1 flex flex-col">
          {children}
        </motion.div>
      ) : (
        <div
          className="flex-1 min-h-[120px] rounded-[var(--sq-radius-sm)] grid place-items-center text-center px-4 text-[16px] font-bold text-[var(--sq-text-3)]"
          style={{ background: "repeating-linear-gradient(135deg, var(--sq-well) 0 10px, #fff 10px 20px)" }}
        >
          {next ? "A wrong guess shows this hint." : "Not shown yet."}
        </div>
      )}
    </section>
  );
}

export function TypePill({ type }: { type: string }) {
  return (
    <span
      className="inline-flex items-center h-[22px] px-2 rounded-full text-[11px] font-bold tracking-[0.06em] uppercase text-white shrink-0"
      style={{ background: TYPE_COLOR[type] ?? "#888", fontFamily: "var(--sq-mono)" }}
    >
      {type}
    </span>
  );
}

export function Learnset({ p }: { p: Pokemon }) {
  const twoCol = p.learnset.length > 9;
  return (
    <>
      <p className="text-[15px] font-bold text-[var(--sq-text-3)] -mt-1 mb-2">
        Gen V level-up moves from Black 2 and White 2.
      </p>
      <ol className={`gap-x-6 ${twoCol ? "sm:columns-2" : ""}`}>
        {p.learnset.map(([lv, name, type], i) => (
          <li key={i} className="break-inside-avoid flex items-center gap-3 py-[7px] border-b border-[var(--sq-line)]">
            <span className="num w-[44px] shrink-0 text-[15px] font-bold text-[var(--sq-text-3)]">Lv {lv}</span>
            <span className="flex-1 min-w-0 truncate text-[18px] font-extrabold">{name}</span>
            <TypePill type={type} />
          </li>
        ))}
      </ol>
    </>
  );
}

const STAT_SCALE = 180;
export function Stats({ p }: { p: Pokemon }) {
  const total = p.stats.reduce((a, b) => a + b, 0);
  return (
    <div className="flex flex-col gap-[10px]">
      {p.stats.map((v, i) => (
        <div key={i} className="grid grid-cols-[78px_1fr_44px] items-center gap-3">
          <span className="text-[15px] font-bold text-[var(--sq-text-2)]">{STAT_LABELS[i]}</span>
          <div className="h-[16px] rounded-full bg-[var(--sq-well)] overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{ background: statColor(v) }}
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(1, v / STAT_SCALE) * 100}%` }}
              transition={{ duration: 0.6, delay: 0.1 + i * 0.05, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
          <span className="num text-right text-[20px] font-black">{v}</span>
        </div>
      ))}
      <div className="grid grid-cols-[78px_1fr_44px] items-center gap-3 pt-2 mt-1 border-t-2 border-[var(--sq-ink)]">
        <span className="text-[15px] font-bold text-[var(--sq-text-2)]">Total</span>
        <span />
        <span className="num text-right text-[20px] font-black">{total}</span>
      </div>
    </div>
  );
}

/**
 * One evolution step: how it happens, then the other Pokémon as a silhouette.
 * The relative is never named, because its name would give the answer away.
 */
function Relative({ link, dir }: { link: EvoLink; dir: "from" | "into" }) {
  return (
    <div className="flex items-center gap-3 py-1">
      <p className="flex-1 text-[17px] leading-snug">
        It evolves {link.how ? <strong className="font-black">{link.how}</strong> : null} {dir}
      </p>
      {link.item && (
        <img src={itemIcon(link.item)} alt="" className="pixel w-12 h-12 shrink-0 -my-2" title={link.item.replace(/-/g, " ")} />
      )}
      <img
        src={spriteStatic(link.id)}
        alt="A silhouette of a related Pokémon"
        width={72}
        height={72}
        draggable={false}
        className="pixel w-[72px] h-[72px] -my-3 shrink-0 select-none"
        style={{ filter: "brightness(0)" }}
      />
    </div>
  );
}

export function Evolution({ p }: { p: Pokemon }) {
  if (!p.from && p.into.length === 0) {
    return <p className="text-[24px] font-black leading-tight">It does not evolve.</p>;
  }
  return (
    <div className="flex flex-col gap-2">
      {p.from ? (
        <Relative link={p.from} dir="from" />
      ) : (
        <p className="text-[17px] text-[var(--sq-text-2)]">It does not evolve from another Pokémon.</p>
      )}
      {p.into.length > 1 && <p className="text-[17px] pt-1">It can evolve into {p.into.length} different Pokémon.</p>}
      {p.into.map((l) => (
        <Relative key={l.id} link={l} dir="into" />
      ))}
      {p.from && p.into.length === 0 && (
        <p className="text-[17px] text-[var(--sq-text-2)]">It does not evolve any further.</p>
      )}
    </div>
  );
}

/** A patch of grass with a battle base, like a wild encounter. */
export function Field({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-[var(--sq-radius-sm)] border-2 border-[var(--sq-ink)] ${className}`}>
      <Grass className="absolute inset-0" />
      <div
        aria-hidden
        className="absolute left-1/2 -translate-x-1/2 bottom-[14%] w-[72%] h-[22%] rounded-[50%]"
        style={{ background: "#b7e08f", boxShadow: "inset 0 -6px 0 #8cc461, 0 0 0 3px #6aa947" }}
      />
      <div className="relative h-full grid place-items-center">{children}</div>
    </div>
  );
}

export function Silhouette({ p }: { p: Pokemon }) {
  return (
    <Field className="flex-1 min-h-[220px] lg:min-h-[300px]">
      <img
        src={spriteStatic(p.id)}
        alt="A silhouette of the Pokémon"
        width={96}
        height={96}
        className="pixel w-[192px] h-[192px] lg:w-[260px] lg:h-[260px] select-none"
        style={{ filter: "brightness(0)" }}
        draggable={false}
      />
    </Field>
  );
}
