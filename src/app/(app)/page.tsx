"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Camera,
  ChevronRight,
  Flame,
  Settings,
  Sparkles,
} from "lucide-react";
import { getHomeStats, type HomeStats } from "@/lib/local-repo";
import { masteryColor, masteryLabel } from "@/lib/review";
import { formatDateFull, greeting, weekdayLabel } from "@/lib/format";
import { subjectMeta } from "@/lib/constants";
import QuestionCard from "@/components/QuestionCard";

export default function HomePage() {
  const [stats, setStats] = useState<HomeStats | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setNow(new Date());
    void getHomeStats()
      .then(setStats)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "数据读取失败"),
      );
  }, []);

  const ready = stats !== null && now !== null;
  const maxWeek = Math.max(1, ...(stats?.weekBars.map((bar) => bar.count) ?? [1]));
  const masteredRate =
    stats && stats.total > 0
      ? Math.round((stats.mastered / stats.total) * 100)
      : 0;

  return (
    <div className="animate-in">
      <header className="flex items-center justify-between px-5 pt-[calc(16px+env(safe-area-inset-top))]">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-jade text-white shadow-[0_6px_14px_-8px_rgba(47,107,95,0.8)]">
            <BookOpen size={18} strokeWidth={2.1} />
          </div>
          <div>
            <p className="text-[15px] font-semibold leading-tight text-ink">
              错题本
            </p>
            <p className="text-[10.5px] tracking-wide text-muted">
              私人学习手册
            </p>
          </div>
        </div>
        <Link
          href="/settings"
          aria-label="设置"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-card text-muted"
        >
          <Settings size={17} />
        </Link>
      </header>

      {!ready ? (
        <div className="px-5 pt-6">
          <div className="h-4 w-36 animate-pulse rounded bg-paper-deep" />
          <div className="mt-3 h-14 w-64 animate-pulse rounded bg-paper-deep" />
          <div className="mt-5 h-[210px] animate-pulse rounded-[26px] bg-paper-deep" />
          <div className="mt-3 grid grid-cols-3 gap-2.5">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="h-[66px] animate-pulse rounded-[18px] border border-line bg-card/60"
              />
            ))}
          </div>
          {error ? (
            <p className="mt-4 rounded-xl bg-clay-soft px-3 py-2 text-[12px] text-clay">
              {error}
            </p>
          ) : null}
        </div>
      ) : (
        <>
          <section className="px-5 pt-6">
            <p className="text-[12.5px] text-muted">
              {formatDateFull(now)} · 周{weekdayLabel(now)}
            </p>
            <h1 className="mt-1 font-serif text-[27px] font-semibold leading-snug tracking-tight text-ink">
              {greeting(now)}，
              <br />
              把错题变成拿分点。
            </h1>
          </section>

          <section className="px-5 pt-5">
            <div className="relative overflow-hidden rounded-[26px] bg-jade p-5 text-white shadow-[0_18px_40px_-24px_rgba(36,84,75,0.9)]">
              <div className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full border border-white/10" />
              <div className="pointer-events-none absolute -right-4 -top-6 h-28 w-28 rounded-full border border-white/15" />
              <div className="pointer-events-none absolute -bottom-20 left-10 h-36 w-36 rounded-full bg-white/5" />

              <div className="relative flex items-start justify-between gap-4">
                <div>
                  <p className="text-[12px] font-medium tracking-wide text-white/70">
                    今日待复习
                  </p>
                  <div className="mt-1 flex items-end gap-1.5">
                    <span className="text-[46px] font-semibold leading-none tabular-nums">
                      {stats.dueCount}
                    </span>
                    <span className="pb-1.5 text-[12.5px] text-white/75">
                      道题
                    </span>
                  </div>
                  <p className="mt-2 max-w-[190px] text-[11.5px] leading-relaxed text-white/70">
                    {stats.dueCount > 0
                      ? "按艾宾浩斯节奏，趁遗忘前再看一遍"
                      : "今天的复习完成了，可以拍一道新错题"}
                  </p>
                </div>

                <div className="flex h-[74px] w-[74px] shrink-0 flex-col items-center justify-center rounded-full border border-white/25 bg-white/10">
                  <span className="text-[19px] font-semibold tabular-nums">
                    {masteredRate}%
                  </span>
                  <span className="text-[9.5px] text-white/65">已掌握</span>
                </div>
              </div>

              <div className="relative mt-5 flex items-center gap-2.5">
                <Link
                  href={stats.dueCount > 0 ? "/review" : "/capture"}
                  className="btn btn-white flex-1 text-[14px]"
                >
                  {stats.dueCount > 0 ? "开始今日复习" : "拍一道新题"}
                  <ArrowRight size={16} />
                </Link>
                <Link
                  href="/questions"
                  className="flex h-[42px] w-[42px] items-center justify-center rounded-[14px] border border-white/25 text-white/85"
                  aria-label="全部错题"
                >
                  <ChevronRight size={19} />
                </Link>
              </div>
            </div>
          </section>

          <section className="mt-3 grid grid-cols-3 gap-2.5 px-5">
            {[
              { label: "累计错题", value: stats.total, unit: "道" },
              { label: "已掌握", value: stats.mastered, unit: "道" },
              { label: "本周复习", value: stats.reviewedThisWeek, unit: "次" },
            ].map((item) => (
              <div
                key={item.label}
                className="card-flat flex flex-col items-start px-3.5 py-3"
              >
                <span className="text-[10.5px] text-muted">{item.label}</span>
                <span className="mt-1 text-[19px] font-semibold leading-none tabular-nums text-ink">
                  {item.value}
                  <span className="ml-0.5 text-[10px] font-normal text-muted">
                    {item.unit}
                  </span>
                </span>
              </div>
            ))}
          </section>

          <section className="mt-6 px-5">
            <div className="card-flat px-4 py-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Flame size={14} className="text-clay" />
                  <span className="text-[12px] font-semibold text-ink-soft">
                    最近 7 天复习
                  </span>
                </div>
                <span className="text-[10.5px] text-muted">
                  共 {stats.reviewedThisWeek} 次
                </span>
              </div>
              <div className="mt-3 flex h-[54px] items-end justify-between gap-2">
                {stats.weekBars.map((bar) => (
                  <div
                    key={bar.key}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                  >
                    <div
                      className={`w-full max-w-[22px] rounded-md transition-all ${
                        bar.count > 0 ? "bg-jade/80" : "bg-paper-deep"
                      } ${bar.today ? "ring-1 ring-jade/40" : ""}`}
                      style={{
                        height: `${Math.max(5, (bar.count / maxWeek) * 38)}px`,
                      }}
                    />
                    <span
                      className={`text-[9.5px] ${
                        bar.today ? "font-semibold text-jade" : "text-muted"
                      }`}
                    >
                      {bar.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {stats.duePreview ? (
            <section className="mt-6 px-5">
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="text-[15px] font-semibold text-ink">先看一眼</h2>
                <Link
                  href="/review"
                  className="flex items-center gap-0.5 text-[12px] text-jade"
                >
                  去复习 <ChevronRight size={14} />
                </Link>
              </div>
              <QuestionCard question={stats.duePreview} />
            </section>
          ) : null}

          <section className="mt-6 px-5">
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-ink">最近加入</h2>
              <Link
                href="/questions"
                className="flex items-center gap-0.5 text-[12px] text-jade"
              >
                全部 <ChevronRight size={14} />
              </Link>
            </div>

            {stats.recent.length === 0 ? (
              <div className="card relative overflow-hidden px-5 py-6">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-jade-soft text-jade">
                    <Sparkles size={18} />
                  </div>
                  <div>
                    <h3 className="text-[14px] font-semibold text-ink">
                      从第一道错题开始
                    </h3>
                    <p className="mt-1 text-[12px] leading-relaxed text-muted">
                      拍下题目，AI 会拆题、解答、打标签，之后按艾宾浩斯计划提醒你复习。
                    </p>
                    <Link
                      href="/capture"
                      className="btn btn-primary btn-sm mt-3"
                    >
                      <Camera size={15} />
                      拍照识题
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {stats.recent.map((question) => (
                  <QuestionCard key={question.id} question={question} />
                ))}
              </div>
            )}
          </section>

          {stats.subjects.length > 0 ? (
            <section className="mt-6 px-5">
              <h2 className="mb-2.5 text-[15px] font-semibold text-ink">
                学科掌握度
              </h2>
              <div className="card space-y-3 px-4 py-4">
                {stats.subjects.slice(0, 5).map((group) => {
                  const meta = subjectMeta(group.subject);
                  return (
                    <Link
                      key={group.subject}
                      href={`/questions?subject=${encodeURIComponent(group.subject)}`}
                      className="block"
                    >
                      <div className="mb-1 flex items-center justify-between text-[12px]">
                        <span className="flex items-center gap-1.5 font-medium text-ink-soft">
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: meta.color }}
                          />
                          {group.subject}
                          <span className="text-[10px] font-normal text-muted">
                            {group.count} 道
                          </span>
                        </span>
                        <span className="text-[11px] text-muted">
                          {masteryLabel(group.avgMastery)} ·{" "}
                          {Math.round(group.avgMastery * 100)}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-paper-deep">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.max(3, group.avgMastery * 100)}%`,
                            backgroundColor: masteryColor(group.avgMastery),
                          }}
                        />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          ) : null}

          <p className="mt-8 pb-2 text-center text-[10.5px] text-muted">
            数据只保存在这台设备上
          </p>
        </>
      )}
    </div>
  );
}
