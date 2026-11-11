import { useMemo, type CSSProperties } from "react";
import { scene, spriteAnimated } from "../lib/content";

/**
 * Overworld scenery built from the tile art Paul supplied for Pocket Tactics:
 * grass, a forest edge, a pond, and a few friendly Pokémon from the animated
 * Black and White set. Everything is drawn at 2× with pixelated scaling.
 * Purely decorative.
 */
const px = (n: number) => `${n}px`;

/** Friendly-looking Pokémon only, so the scene reads as a calm route. */
const CUTE_LAND = [
  1, 4, 25, 35, 37, 39, 133, 152, 155, 161, 172, 173, 174, 175, 216, 252, 255, 300, 311, 312, 333, 387, 390, 417,
  427, 446, 447, 495, 498, 572, 585, 587,
];
const CUTE_WATER = [7, 54, 158, 183, 194, 258, 298, 393, 501];

function pick(list: number[], n: number, exclude: number[]) {
  const pool = list.filter((id) => !exclude.includes(id));
  const out: number[] = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return out;
}

function Img({
  name,
  x,
  y,
  top,
  w,
  h,
  z = 1,
  flip = false,
}: {
  name: string;
  x: string;
  y?: number;
  top?: number;
  w: number;
  h: number;
  z?: number;
  flip?: boolean;
}) {
  return (
    <img
      src={scene(name)}
      alt=""
      aria-hidden
      draggable={false}
      className="pixel absolute select-none pointer-events-none"
      style={{
        left: x,
        ...(top != null ? { top: px(top) } : { bottom: px(y ?? 0) }),
        width: px(w * 2),
        height: px(h * 2),
        zIndex: z,
        transform: flip ? "scaleX(-1)" : undefined,
      }}
    />
  );
}

function Tree({ i, x, y, top, z = 0 }: { i: number; x: string; y?: number; top?: number; z?: number }) {
  return <Img name={i % 3 === 1 ? "pine" : "tree"} x={x} y={y} top={top} w={68} h={160} z={z} flip={i % 2 === 0} />;
}

function Pond({ x, y, w, h }: { x: string; y: number; w: number; h: number }) {
  return (
    <div
      aria-hidden
      className="absolute rounded-[50%]"
      style={{
        left: x,
        bottom: px(y),
        width: px(w),
        height: px(h),
        zIndex: 1,
        backgroundImage: `url(${scene("water")})`,
        backgroundSize: "32px 32px",
        imageRendering: "pixelated",
        boxShadow: "inset 0 6px 0 rgba(0,0,0,0.12), 0 0 0 6px #d9c98f, 0 0 0 9px #b8a46a",
      }}
    >
      <img src={scene("lily")} alt="" className="pixel absolute w-8 h-8" style={{ left: "22%", top: "30%" }} />
      <img src={scene("lily")} alt="" className="pixel absolute w-8 h-8" style={{ left: "64%", top: "48%" }} />
    </div>
  );
}

export function Grass({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <div
      aria-hidden
      className={className}
      style={{
        backgroundImage: `url(${scene("grass")})`,
        backgroundSize: "256px 256px",
        imageRendering: "pixelated",
        ...style,
      }}
    />
  );
}

/** An animated Black and White sprite at 2×, its bottom centre on the given spot. */
function Mon({ id, left, bottom, flip = false, z = 3 }: { id: number; left: string; bottom: number; flip?: boolean; z?: number }) {
  return (
    <img
      src={spriteAnimated(id)}
      alt=""
      aria-hidden
      className="pixel absolute pointer-events-none"
      style={{
        left,
        bottom: px(bottom),
        zIndex: z,
        transform: `translateX(-50%)${flip ? " scaleX(-1)" : ""}`,
        visibility: "hidden",
      }}
      onLoad={(e) => {
        const img = e.currentTarget;
        img.style.width = `${img.naturalWidth * 2}px`;
        img.style.height = `${img.naturalHeight * 2}px`;
        img.style.visibility = "visible";
      }}
    />
  );
}

/** A row of trees cut off by the top or bottom edge, like the border of a route. */
function TreeLine({ edge, offset = 0, count = 24, z = 0 }: { edge: "top" | "bottom"; offset?: number; count?: number; z?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) =>
        edge === "top" ? (
          <Tree key={i} i={i} x={px(i * 112 - 40 + offset)} top={-170 + (i % 2) * 18} z={z} />
        ) : (
          <Tree key={i} i={i + 1} x={px(i * 112 - 40 + offset)} y={-130 + (i % 2) * 22} z={z} />
        )
      )}
    </>
  );
}

/** The route on the start screen. */
export function RouteScene({ exclude = [] as number[] }) {
  const { land, water } = useMemo(
    () => ({ land: pick(CUTE_LAND, 3, exclude), water: pick(CUTE_WATER, 1, exclude)[0] }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  return (
    <div className="relative h-[260px] sm:h-[340px] overflow-hidden border-b-[2.5px] border-[var(--sq-ink)]">
      <Grass className="absolute inset-0" />
      <TreeLine edge="top" />
      <div className="hidden sm:block">
        <Tree i={0} x="-70px" y={-60} z={5} />
        <Tree i={1} x="calc(100% - 90px)" y={-50} z={5} />
        <Img name="flowers-red" x="16%" y={30} w={58} h={28} z={2} />
        <Pond x="58%" y={36} w={320} h={110} />
        <Mon id={land[0]} left="24%" bottom={46} />
        <Mon id={land[1]} left="41%" bottom={26} flip />
        <Mon id={land[2]} left="88%" bottom={58} flip />
        <Mon id={water} left="69%" bottom={64} z={2} />
      </div>
      <div className="sm:hidden">
        <Tree i={1} x="-80px" y={-70} z={5} />
        <Pond x="50%" y={26} w={210} h={80} />
        <Mon id={land[0]} left="30%" bottom={30} />
        <Mon id={water} left="72%" bottom={50} z={2} flip />
      </div>
    </div>
  );
}

/** The forest border at the foot of the start and result pages. */
export function ForestStrip() {
  return (
    <div className="relative h-[170px] overflow-hidden border-t-[2.5px] border-[var(--sq-ink)]">
      <Grass className="absolute inset-0" />
      <TreeLine edge="bottom" offset={56} z={0} />
      <TreeLine edge="bottom" z={1} />
      <Img name="flowers-red" x="22%" top={8} w={58} h={28} z={0} />
    </div>
  );
}

/**
 * The backdrop behind a round: a grass clearing with forest down both sides
 * and along the bottom. It is fixed, so it stays put while the hints scroll.
 */
export function ForestBackdrop() {
  const side = Array.from({ length: 8 }, (_, i) => i);
  return (
    <div aria-hidden className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
      <Grass className="absolute inset-0" />
      {side.map((i) => (
        <Tree key={`l${i}`} i={i} x={px(-96 + (i % 2) * 30)} top={i * 150 - 60} z={i} />
      ))}
      {side.map((i) => (
        <Tree key={`r${i}`} i={i + 1} x={`calc(100% - ${px(40 + (i % 2) * 30)})`} top={i * 150 - 20} z={i} />
      ))}
      <div className="absolute inset-x-0 bottom-0 h-[180px]">
        <TreeLine edge="bottom" offset={56} z={10} />
        <TreeLine edge="bottom" z={11} />
      </div>
    </div>
  );
}
