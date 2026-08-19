import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { SIDEBAR_FEATURES } from "../../utils/features";

export default function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const current = SIDEBAR_FEATURES.find((f) => (f.path === "/" ? location.pathname === "/" : location.pathname.startsWith(f.path)));

  return (
    // h-dvh (not h-screen/100vh) — on mobile browsers 100vh includes the
    // area hidden behind the address bar, so the bottom of the app
    // (the prompt composer, including the "Recording… speak now" status
    // row) was rendered partly below the actually-visible viewport.
    // h-dvh tracks the real visible viewport and resizes as browser
    // chrome shows/hides, so the composer stays fully on-screen. This is
    // a layout-only change — no voice/transcription logic is touched.
    <div className="flex h-dvh w-full overflow-hidden bg-(--color-bg)">
      <Sidebar
        collapsed={collapsed}
        onToggle={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMobileNav={() => setMobileOpen(true)} title={current?.label || "Nexora AI"} />
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
