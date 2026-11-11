import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource/m-plus-rounded-1c/500.css";
import "@fontsource/m-plus-rounded-1c/700.css";
import "@fontsource/m-plus-rounded-1c/800.css";
import "@fontsource/m-plus-rounded-1c/900.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./styles/index.css";
import App from "./App";
import { useGame } from "./store/useGame";

// Dev-only console handle for driving flows while testing.
if (import.meta.env.DEV) {
  (window as unknown as { quizStore: typeof useGame }).quizStore = useGame;
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
