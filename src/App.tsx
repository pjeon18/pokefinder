import { AnimatePresence, motion } from "framer-motion";
import DebugPanel, { debugOn } from "./components/DebugPanel";
import Result from "./components/Result";
import RunScreen from "./components/RunScreen";
import { ForestStrip } from "./components/Scene";
import Start from "./components/Start";
import { HANG_IN, HANG_OUT } from "./lib/motion";
import { useGame } from "./store/useGame";

const DEBUG = debugOn();

export default function App() {
  const run = useGame((s) => s.run);
  const active = run && (run.status === "playing" || run.status === "reveal");
  // A run restored from storage reopens paused, with the hints hidden until you carry on.
  const screen = !run ? "start" : active ? "run" : "result";

  return (
    <div className="min-h-[100dvh] flex flex-col">
      <AnimatePresence mode="wait">
        <motion.div
          key={screen + (run?.mode ?? "")}
          className="flex-1"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: HANG_IN }}
          exit={{ opacity: 0, transition: HANG_OUT }}
        >
          {screen === "start" && <Start />}
          {screen === "run" && run && <RunScreen run={run} />}
          {screen === "result" && run && <Result run={run} />}
        </motion.div>
      </AnimatePresence>
      {screen !== "run" && (
        <footer>
          <ForestStrip />
          <p className="max-w-[1320px] mx-auto px-4 sm:px-8 py-8 text-[15px] leading-relaxed text-[var(--sq-text-3)]">
            This is a free, non-commercial fan project. Pokémon and all related names and images are © Nintendo,
            Game Freak and The Pokémon Company. Learnsets, stats and evolutions come from PokéAPI, and the sprites
            and item icons come from the PokéAPI sprite collection.
          </p>
        </footer>
      )}
      {DEBUG && <DebugPanel />}
    </div>
  );
}
