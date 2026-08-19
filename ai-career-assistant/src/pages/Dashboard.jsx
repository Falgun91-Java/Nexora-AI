import { useNavigate } from "react-router-dom";
import { ArrowRight, MessageSquareText, Sparkles } from "lucide-react";
import { CHAT_FEATURES, FEATURES } from "../utils/features";
import { useConversations } from "../context/ConversationContext";
import Card from "../components/ui/Card";
import EmptyState from "../components/ui/EmptyState";

function timeAgo(ts) {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { listRecent } = useConversations();
  const recent = listRecent(5);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 lg:px-6">
      <div className="mb-8 animate-fade-in-up">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-(--color-accent-1)">
          <Sparkles size={13} /> <span className="brand-animate">Nexora AI</span>
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-(--color-text)">Welcome back</h1>
        <p className="mt-1.5 text-sm text-(--color-text-muted)">
          Pick a tool below to get roadmap guidance, prep for interviews, review your code, and more.
        </p>
      </div>

      <div className="mb-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CHAT_FEATURES.map((feature, i) => (
          <Card
            key={feature.key}
            as="button"
            onClick={() => navigate(feature.path)}
            className="feature-card group flex h-full flex-col items-start gap-3 p-5 text-left animate-fade-in-up"
            style={{ animationDelay: `${i * 40}ms`, "--accent-rgb": feature.accentRgb }}
          >
            <div
              className={`feature-icon flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br ${feature.accent} text-white shadow-token-sm`}
            >
              <feature.icon size={18} />
            </div>
            <div>
              <p className="text-sm font-semibold text-(--color-text)">{feature.label}</p>
              <p className="mt-1 text-xs leading-relaxed text-(--color-text-muted)">{feature.description}</p>
            </div>
            <span
              className="mt-auto flex items-center gap-1 text-xs font-medium opacity-0 transition-all duration-200 group-hover:opacity-100 group-hover:gap-1.5"
              style={{ color: `rgb(${feature.accentRgb})` }}
            >
              Open <ArrowRight size={13} />
            </span>
          </Card>
        ))}
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold text-(--color-text)">Recent conversations</h2>
        {recent.length === 0 ? (
          <Card>
            <EmptyState
              icon={MessageSquareText}
              title="No conversations yet"
              description="Start with any tool above — your conversations will show up here so you can pick up where you left off."
            />
          </Card>
        ) : (
          <div className="space-y-2">
            {recent.map((c, i) => {
              const feature = FEATURES[c.featureKey];
              if (!feature) return null;
              return (
                <Card
                  key={c.id}
                  as="button"
                  onClick={() => navigate(feature.path)}
                  className="elevate flex w-full items-center gap-3 p-3.5 text-left hover:border-(--color-accent-1)/30 hover:bg-(--color-panel-raised) animate-fade-in-up"
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-gradient-to-br ${feature.accent} text-white`}>
                    <feature.icon size={14} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-(--color-text)">{c.title}</p>
                    <p className="text-xs text-(--color-text-faint)">{feature.label}</p>
                  </div>
                  <span className="shrink-0 text-xs text-(--color-text-faint)">{timeAgo(c.updatedAt)}</span>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
