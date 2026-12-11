import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export default function PageHeader({
  title,
  subtitle,
  back,
  right,
}: {
  title: string;
  subtitle?: string;
  back?: string;
  right?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-30 bg-[rgba(246,243,236,0.88)] px-5 pb-3 pt-[calc(14px+env(safe-area-inset-top))] backdrop-blur-xl">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2">
          {back ? (
            <Link
              href={back}
              className="-ml-1 mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-soft transition active:bg-paper-deep"
              aria-label="返回"
            >
              <ChevronLeft size={22} />
            </Link>
          ) : null}
          <div className="min-w-0">
            <h1 className="truncate text-[21px] font-semibold tracking-tight text-ink">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-0.5 truncate text-[12.5px] text-muted">
                {subtitle}
              </p>
            ) : null}
          </div>
        </div>
        {right ? <div className="flex shrink-0 items-center gap-2">{right}</div> : null}
      </div>
    </header>
  );
}
