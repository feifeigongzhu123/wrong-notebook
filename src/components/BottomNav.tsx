"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Camera, House, RefreshCw, Settings } from "lucide-react";
import clsx from "clsx";

const items = [
  { href: "/", label: "首页", icon: House },
  { href: "/questions", label: "错题本", icon: BookOpen },
  { href: "/capture", label: "拍题", icon: Camera, center: true },
  { href: "/review", label: "复习", icon: RefreshCw },
  { href: "/settings", label: "设置", icon: Settings },
];

export default function BottomNav() {
  const pathname = usePathname();

  if (pathname.startsWith("/review/session")) return null;

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40">
      <div className="mx-auto w-full max-w-[520px] border-t border-line bg-[rgba(252,250,245,0.92)] backdrop-blur-xl safe-bottom md:max-w-[760px]">
        <div className="grid h-[68px] grid-cols-5">
          {items.map((item) => {
            const Icon = item.icon;
            if (item.center) {
              return (
                <div key={item.href} className="relative flex justify-center">
                  <Link
                    href={item.href}
                    aria-label="拍题"
                    className="absolute -top-6 flex h-[58px] w-[58px] items-center justify-center rounded-full bg-jade text-white shadow-float ring-4 ring-paper transition active:scale-95"
                  >
                    <Icon size={25} strokeWidth={2.1} />
                  </Link>
                </div>
              );
            }
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  "flex flex-col items-center justify-center gap-1 pb-1 pt-1 transition",
                  active ? "text-jade" : "text-muted",
                )}
              >
                <Icon size={21} strokeWidth={active ? 2.2 : 1.8} />
                <span
                  className={clsx(
                    "text-[10.5px]",
                    active ? "font-semibold" : "font-medium",
                  )}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
