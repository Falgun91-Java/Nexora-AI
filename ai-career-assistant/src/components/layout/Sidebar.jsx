import { NavLink, useNavigate } from "react-router-dom";
import { PanelLeftClose, PanelLeftOpen, Sparkles, MessageSquareText } from "lucide-react";
import { SIDEBAR_FEATURES, FEATURES } from "../../utils/features";
import { useConversations } from "../../context/ConversationContext";

function timeAgo(ts) {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

export default function Sidebar({ collapsed, onToggle, mobileOpen, onCloseMobile }) {
  const { listRecent } = useConversations();
  const navigate = useNavigate();
  const recent = listRecent(6);

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden animate-fade-in-up"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 flex h-full flex-col border-r border-(--color-border) bg-(--color-panel) transition-[width,transform] duration-200 ease-out
        ${collapsed ? "w-[76px]" : "w-[264px]"}
        ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between px-4 border-b border-(--color-border)">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-(--color-accent-1) to-(--color-accent-2) shadow-token-sm">
              <Sparkles size={16} className="text-white" />
            </div>
            {!collapsed && (
              <span className="brand-animate font-semibold tracking-tight whitespace-nowrap">Nexora AI</span>
            )}
          </div>
          <button
            onClick={onToggle}
            className="hidden lg:flex text-(--color-text-faint) hover:text-(--color-text) shrink-0 transition-colors"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {SIDEBAR_FEATURES.map((feature) => (
            <NavLink
              key={feature.key}
              to={feature.path}
              end={feature.path === "/"}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? "bg-(--color-panel-raised) text-(--color-text) border border-(--color-border)"
                    : "text-(--color-text-muted) hover:bg-(--color-panel-raised)/70 hover:text-(--color-text) hover:translate-x-0.5 border border-transparent"
                }`
              }
              title={collapsed ? feature.label : undefined}
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-full bg-gradient-to-b from-(--color-accent-1) to-(--color-accent-2) transition-all duration-200 ${
                      isActive ? "opacity-100 scale-y-100" : "opacity-0 scale-y-0"
                    }`}
                    aria-hidden="true"
                  />
                  <feature.icon
                    size={18}
                    className={`shrink-0 transition-transform duration-150 ${
                      isActive ? "" : "group-hover:scale-110"
                    }`}
                  />
                  {!collapsed && <span className="truncate">{feature.label}</span>}
                </>
              )}
            </NavLink>
          ))}

          {!collapsed && (
            <div className="pt-5">
              <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-(--color-text-faint)">
                Recent conversations
              </p>
              {recent.length === 0 ? (
                <p className="px-3 text-xs text-(--color-text-faint)">Nothing yet — start a conversation.</p>
              ) : (
                <div className="space-y-0.5">
                  {recent.map((c) => (
                    <button
                      key={c.key}
                      onClick={() => {
                        const feature = FEATURES[c.featureKey];
                        if (feature) navigate(feature.path);
                        onCloseMobile?.();
                      }}
                      className="group flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-(--color-text-muted) transition-all duration-150 hover:bg-(--color-panel-raised)/70 hover:text-(--color-text) hover:translate-x-0.5"
                    >
                      <MessageSquareText size={14} className="shrink-0 text-(--color-text-faint) transition-transform duration-150 group-hover:scale-110" />
                      <span className="min-w-0 flex-1 truncate">{c.title}</span>
                      <span className="shrink-0 text-[10px] text-(--color-text-faint)">{timeAgo(c.updatedAt)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </nav>

        {!collapsed && (
          <div className="border-t border-(--color-border) px-4 py-3">
            <p className="text-[11px] text-(--color-text-faint)">Nexora AI · v1.0</p>
          </div>
        )}
      </aside>
    </>
  );
}
