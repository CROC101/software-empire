import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { applyMod, loadMod } from "@/game/mod";
import { App } from "@/ui/app";
import "./styles.css";

applyMod(loadMod());

const root = document.getElementById("root");
if (!root) throw new Error("index.html is missing #root");

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
