import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { atHome, settle } from "./game/copy";
import { goOffline } from "./game/offline";
import "./index.css";

const moved = location.search.includes("moved");
const { pick } = settle();
goOffline(atHome());

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App pick={pick} moved={moved} />
  </StrictMode>,
);
