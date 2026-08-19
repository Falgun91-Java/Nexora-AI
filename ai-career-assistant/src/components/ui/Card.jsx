export default function Card({ className = "", children, as: Tag = "div", ...props }) {
  return (
    <Tag
      className={`rounded-xl border border-(--color-border) bg-(--color-panel) transition-colors duration-150 ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}
