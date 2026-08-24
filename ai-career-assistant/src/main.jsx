import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { installMobileZoomGuard } from "./utils/mobileZoomGuard.js";

// Runs once, before the first render. Gated internally to touch/coarse-
// pointer devices only — a complete no-op on desktop, so this never
// touches desktop browser zoom (see mobileZoomGuard.js).
installMobileZoomGuard();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
