import { Menu } from "lucide-react";
import ThemeToggle from "../ui/ThemeToggle";
import ProfileMenu from "./ProfileMenu";

export default function Topbar({ onOpenMobileNav, title }) {
  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between border-b border-(--color-border) bg-(--color-bg)/80 backdrop-blur px-4 lg:px-6 transition-colors duration-200">
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileNav}
          className="lg:hidden text-(--color-text-muted) hover:text-(--color-text) transition-colors"
          aria-label="Open navigation"
        >
          <Menu size={20} />
        </button>
        <h1 className="text-sm font-semibold text-(--color-text)">{title}</h1>
      </div>
      <div className="flex items-center gap-2 sm:gap-3">
        <ThemeToggle />
        <ProfileMenu />
      </div>
    </header>
  );
}
