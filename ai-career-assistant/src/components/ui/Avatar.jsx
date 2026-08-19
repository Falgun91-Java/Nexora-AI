/**
 * Derives up to 2 initials from a username, e.g. "falgun_kadiya" -> "FK",
 * "alex" -> "AL". No backend avatar/photo URL exists in the profile
 * contract, so this is the one consistent, non-fake representation of the
 * authenticated user used everywhere in the app.
 */
export function initialsFor(username, email) {
  const source = (username || email || "").trim();
  if (!source) return "?";

  const words = source.split(/[\s._-]+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

const SIZES = {
  sm: "h-8 w-8 text-xs",
  md: "h-9 w-9 text-sm",
  lg: "h-11 w-11 text-base",
};

export default function Avatar({ username, email, size = "md", className = "" }) {
  const initials = initialsFor(username, email);
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-(--color-accent-1) to-(--color-accent-2) font-semibold text-white shadow-token-sm ${SIZES[size]} ${className}`}
      aria-hidden="true"
    >
      {initials}
    </div>
  );
}
