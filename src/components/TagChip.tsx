import clsx from "clsx";

export default function TagChip({
  name,
  onClick,
  active,
  tone = "plain",
}: {
  name: string;
  onClick?: () => void;
  active?: boolean;
  tone?: "plain" | "jade";
}) {
  const classes = clsx(
    "inline-flex items-center rounded-full px-2.5 py-1 text-[11.5px] font-medium",
    tone === "jade"
      ? "bg-jade-soft text-jade"
      : "bg-paper-deep text-ink-soft",
    onClick && "transition active:scale-95",
    active && "ring-1 ring-jade",
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={classes}>
        {name}
      </button>
    );
  }
  return <span className={classes}>{name}</span>;
}
