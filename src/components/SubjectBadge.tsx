import { subjectMeta } from "@/lib/constants";
import clsx from "clsx";

export default function SubjectBadge({
  subject,
  size = "md",
}: {
  subject: string;
  size?: "sm" | "md";
}) {
  const meta = subjectMeta(subject);
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full font-semibold",
        size === "sm" ? "px-2 py-1 text-[11px]" : "px-2.5 py-1 text-[12px]",
      )}
      style={{ backgroundColor: meta.soft, color: meta.color }}
    >
      <span
        className="inline-block h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: meta.color }}
      />
      {subject}
    </span>
  );
}
