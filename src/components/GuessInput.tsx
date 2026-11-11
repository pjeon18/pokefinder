import { motion, useAnimationControls } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { suggest } from "../lib/match";
import { useGame } from "../store/useGame";

/**
 * Type-ahead guessing. The top suggestion autofills as grey text: Tab or the
 * right arrow accepts it, Enter guesses whatever is highlighted. Spelling is
 * forgiven, and text that matches no Pokémon never costs time.
 */
export default function GuessInput({ disabled }: { disabled: boolean }) {
  const guess = useGame((s) => s.guess);
  const wrong = useGame((s) => s.run?.wrong ?? []);
  const index = useGame((s) => s.run?.index ?? 0);
  const [q, setQ] = useState("");
  const [hi, setHi] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const shake = useAnimationControls();

  const list = useMemo(() => suggest(q), [q]);
  const usable = list.filter((s) => !wrong.includes(s.p.id));
  const top = usable[hi] ?? usable[0];

  useEffect(() => setHi(0), [q]);
  // A new Pokémon starts with an empty field that is ready to type into.
  useEffect(() => {
    setQ("");
    if (!disabled) inputRef.current?.focus({ preventScroll: true });
  }, [index, disabled]);

  const ghost =
    top && q && top.p.name.toLowerCase().startsWith(q.toLowerCase()) ? top.p.name.slice(q.length) : "";

  function submit(id?: number) {
    const target = id ?? top?.p.id;
    if (!target) {
      if (q.trim()) shake.start({ x: [0, -8, 8, -5, 5, 0], transition: { duration: 0.32 } });
      return;
    }
    const res = guess(target);
    if (res === "wrong") {
      shake.start({ x: [0, -10, 10, -6, 6, 0], transition: { duration: 0.32 } });
      setQ("");
    } else if (res === "correct") setQ("");
    inputRef.current?.focus({ preventScroll: true });
  }

  return (
    <div className="relative w-full">
      <motion.div animate={shake} className="relative">
        <div
          aria-hidden
          className="absolute inset-0 flex items-center px-6 pointer-events-none text-[20px] font-extrabold whitespace-pre overflow-hidden"
        >
          <span className="invisible">{q}</span>
          <span className="text-[var(--sq-text-3)] opacity-70">{ghost}</span>
        </div>
        <input
          ref={inputRef}
          value={q}
          disabled={disabled}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              submit();
            } else if ((e.key === "Tab" || e.key === "ArrowRight") && ghost) {
              const atEnd = e.currentTarget.selectionStart === q.length;
              if (e.key === "Tab" || atEnd) {
                e.preventDefault();
                setQ(top!.p.name);
              }
            } else if (e.key === "ArrowDown") {
              e.preventDefault();
              setHi((h) => Math.min(h + 1, usable.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setHi((h) => Math.max(h - 1, 0));
            } else if (e.key === "Escape") setQ("");
          }}
          placeholder="Name the Pokémon"
          aria-label="Guess a Pokémon by name"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="go"
          className="relative w-full h-[64px] px-6 rounded-full border-[2.5px] border-[var(--sq-ink)] bg-transparent text-[20px] font-extrabold placeholder:font-bold placeholder:text-[var(--sq-text-3)] shadow-[var(--sq-shadow)] outline-none focus:border-[var(--sq-accent)] disabled:opacity-50"
        />
      </motion.div>

      {q && list.length > 0 && !disabled && (
        <ul className="absolute z-30 left-0 right-0 mt-3 card overflow-hidden" role="listbox">
          {list.map((s) => {
            const done = wrong.includes(s.p.id);
            const active = !done && top?.p.id === s.p.id;
            return (
              <li key={s.p.id} role="option" aria-selected={active}>
                <button
                  disabled={done}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => submit(s.p.id)}
                  className={`w-full flex items-center gap-4 px-5 h-[54px] text-left text-[19px] font-extrabold border-b border-[var(--sq-line)] last:border-b-0 disabled:opacity-35 disabled:line-through ${
                    active ? "bg-[var(--sq-well)]" : "hover:bg-[var(--sq-well)]"
                  }`}
                >
                  <span className="flex-1">{s.p.name}</span>
                  {done ? (
                    <span className="label">Wrong</span>
                  ) : active ? (
                    <span className="label">Enter</span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
