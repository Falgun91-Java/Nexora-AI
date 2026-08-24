export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6">
      {Icon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-(--color-panel-raised) border border-(--color-border) text-(--color-text-muted)">
          <Icon size={22} />
        </div>
      )}
      <h3 className="text-base font-semibold text-(--color-text)">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-(--color-text-muted)">{description}</p>}
      {action && <div className="mt-5 w-full min-w-0">{action}</div>}
    </div>
  );
}
