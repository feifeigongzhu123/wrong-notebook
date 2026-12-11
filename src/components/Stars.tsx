import { Star } from "lucide-react";
import clsx from "clsx";

export default function Stars({
  value,
  size = 12,
  className,
}: {
  value: number;
  size?: number;
  className?: string;
}) {
  return (
    <span className={clsx("inline-flex items-center gap-[1px]", className)}>
      {Array.from({ length: 5 }).map((_, index) => (
        <Star
          key={index}
          size={size}
          strokeWidth={1.6}
          className={
            index < value
              ? "fill-amber text-amber"
              : "fill-transparent text-line-strong"
          }
        />
      ))}
    </span>
  );
}
