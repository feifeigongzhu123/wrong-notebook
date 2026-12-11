import Link from "next/link";
import { BookX } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-8 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-paper-deep text-muted">
        <BookX size={26} />
      </div>
      <h1 className="mt-4 text-[17px] font-semibold text-ink">页面不存在</h1>
      <p className="mt-1.5 text-[12.5px] text-muted">
        这道题可能已经被删除了。
      </p>
      <Link href="/" className="btn btn-primary btn-sm mt-5">
        回到首页
      </Link>
    </main>
  );
}
