import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app";
import { doodles } from "./lib/doodle";
import "./styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("index.html is missing #root");

for (const [name, value] of Object.entries(doodles())) {
  document.documentElement.style.setProperty(name, value);
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
