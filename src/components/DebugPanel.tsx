import { useState } from "react";
import { byId } from "../lib/content";
import { todayPuzzle, useGame } from "../store/useGame";

/** ?debug demo controls (sticky for the browser session). */
export function debugOn(): boolean {
  try {
    if (new URLSearchParams(location.search).has("debug")) sessionStorage.setItem("speed-quiz-debug", "1");
    return sessionStorage.getItem("speed-quiz-debug") === "1";
  } catch {
    return false;
  }
}

export default function DebugPanel() {
  const s = useGame();
  const [open, setOpen] = useState(false);
  const r = s.run;
  const answer = r ? byId.get(r.queue[r.index]) : null;
  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-2">
      {open && (
        <div className="card p-4 w-[260px] text-[15px] flex flex-col gap-3">
          <div className="label">Debug</div>
          <div className="flex items-center justify-between">
            <span>
              Day offset {s.debug.dayOffset} (#{todayPuzzle(s.debug.dayOffset)})
            </span>
            <span className="flex gap-1">
              <button className="btn h-8 px-3 text-[14px]" onClick={() => s.setDayOffset(s.debug.dayOffset - 1)}>
                −
              </button>
              <button className="btn h-8 px-3 text-[14px]" onClick={() => s.setDayOffset(s.debug.dayOffset + 1)}>
                +
              </button>
            </span>
          </div>
          {answer && (
            <>
              <div>
                Answer: <strong>{answer.name}</strong>
              </div>
              <div className="flex gap-1">
                <button className="btn h-8 px-3 text-[14px]" onClick={() => s.guess(answer.id)}>
                  Solve
                </button>
                <button className="btn h-8 px-3 text-[14px]" onClick={() => s.setClock(5_000)}>
                  Clock 5s
                </button>
                <button className="btn h-8 px-3 text-[14px]" onClick={() => s.setClock(60_000)}>
                  60s
                </button>
              </div>
            </>
          )}
          <button
            className="btn h-8 px-3 text-[14px]"
            onClick={() => {
              const d = { ...s.daily };
              delete d[todayPuzzle(s.debug.dayOffset)];
              useGame.setState({ daily: d, run: null });
            }}
          >
            Clear today's Daily
          </button>
          <button className="btn h-8 px-3 text-[14px]" onClick={s.resetAll}>
            Reset everything
          </button>
        </div>
      )}
      <button className="btn h-11 w-11 p-0 text-[18px]" aria-label="Debug controls" onClick={() => setOpen(!open)}>
        ⚙
      </button>
    </div>
  );
}
