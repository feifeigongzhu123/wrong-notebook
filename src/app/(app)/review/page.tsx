"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarCheck, ChevronRight, Clock3, Play } from "lucide-react";
import { getReviewOverview, type ReviewOverview } from "@/lib/local-repo";
import { masteryLabel, REVIEW_INTERVALS } from "@/lib/review";
import QuestionCard from "@/components/QuestionCard";
import PageHeader from "@/components/PageHeader";

export default function ReviewPage() {
  const [overview, setOverview] = useState<ReviewOverview | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    void getReviewOverview()
      .then(setOverview)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "读取失败"),
      );
  }, []);

  if (!overview) {
    return (
      <div>
        <PageHeader title="复习" subtitle="艾宾浩斯记忆计划" />
        <div className="space-y-3 px-5">
          <div className="h-[220px] animate-pulse rounded-[26px] bg-paper-deep" />
          <div className="h-[66px] animate-pulse rounded-[18px] bg-paper-deep" />
          {error ? (
            <p className="rounded-xl bg-clay-soft px-3 py-2 text-[12px] text-clay">
              {error}
            </p>
          ) : null}
        </div>
      </div>
    );
  }

  const minutes = Math.max(1, Math.round(overview.total * 1.5));
  const avgMastery =
    overview.due.length > 0
      ? overview.due.reduce((sum, item) => sum + item.mastery, 0) /
        overview.due.length
      : null;

  return (
    <div className="animate-in">
      <PageHeader title="复习" subtitle="艾宾浩斯记忆计划" />

      <div className="px-5">
        <div className="relative overflow-hidden rounded-[26px] bg-ink p-5 text-white shadow-[0_18px_40px_-24px_rgba(35,32,27,0.85)]">
          <div className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-2 -top-4 h-24 w-24 rounded-full border border-white/10" />

          <p className="text-[12px] text-white/60">今日待复习</p>
          <div className="mt-1 flex items-end gap-2">
            <span className="text-[46px] font-semibold leading-none tabular-nums">
              {overview.total}
            </span>
            <span className="pb-1.5 text-[12.5px] text-white/70">道题</span>
          </div>
          <p className="mt-2 text-[11.5px] text-white/60">
            {overview.total > 0
              ? `预计 ${minutes} 分钟 · 今日已完成 ${overview.doneToday} 次`
              : `今天没有待复习，今日已完成 ${overview.doneToday} 次`}
          </p>

          {overview.total > 0 ? (
            <Link
              href="/review/session"
              className="btn mt-4 w-full bg-white text-ink"
            >
              <Play size={16} className="fill-ink" />
              开始复习
            </Link>
          ) : (
            <div className="mt-4 flex gap-2">
              <Link href="/capture" className="btn flex-1 bg-white text-ink">
                拍一道新题
              </Link>
              <Link
                href="/questions"
                className="btn flex-1 border border-white/25 text-white"
              >
                翻翻错题本
              </Link>
            </div>
          )}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2.5">
          <div className="card-flat px-3 py-3">
            <p className="text-[10.5px] text-muted">今日完成</p>
            <p className="mt-1 text-[18px] font-semibold tabular-nums text-ink">
              {overview.doneToday}
              <span className="ml-0.5 text-[10px] font-normal text-muted">次</span>
            </p>
          </div>
          <div className="card-flat px-3 py-3">
            <p className="text-[10.5px] text-muted">已掌握</p>
            <p className="mt-1 text-[18px] font-semibold tabular-nums text-ink">
              {overview.mastered}
              <span className="ml-0.5 text-[10px] font-normal text-muted">道</span>
            </p>
          </div>
          <div className="card-flat px-3 py-3">
            <p className="text-[10.5px] text-muted">复习阶段</p>
            <p className="mt-1 text-[18px] font-semibold tabular-nums text-ink">
              7
              <span className="ml-0.5 text-[10px] font-normal text-muted">级</span>
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-ink">今日清单</h2>
          {overview.total > 0 ? (
            <Link
              href="/review/session"
              className="flex items-center gap-0.5 text-[12px] text-jade"
            >
              逐题复习 <ChevronRight size={14} />
            </Link>
          ) : null}
        </div>

        <div className="mt-2.5 space-y-2.5">
          {overview.due.length === 0 ? (
            <div className="card px-5 py-8 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-jade-soft text-jade">
                <CalendarCheck size={24} />
              </div>
              <h3 className="mt-3 text-[15px] font-semibold text-ink">
                今天的复习完成了
              </h3>
              <p className="mx-auto mt-1.5 max-w-[250px] text-[12.5px] leading-relaxed text-muted">
                新错题会在今天稍后进入队列；已经复习过的题会按 1、2、4、7、15、30
                天的节奏再次出现。
              </p>
              <Link href="/questions" className="btn btn-soft btn-sm mt-4">
                去错题本看看
              </Link>
            </div>
          ) : (
            overview.due.map((question) => (
              <QuestionCard key={question.id} question={question} />
            ))
          )}
        </div>

        <div className="card-flat mt-4 flex gap-3 px-4 py-3.5">
          <Clock3 size={16} className="mt-0.5 shrink-0 text-jade" />
          <div>
            <p className="text-[12px] font-semibold text-ink-soft">记忆节奏</p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
              间隔 {REVIEW_INTERVALS.filter((item) => item > 0).join(" / ")}{" "}
              天。答“会了”进入下一阶段，答“模糊”保持阶段，答“不会”回到第一天。
            </p>
            <p className="mt-1 text-[11px] text-muted">
              当前掌握度均值：
              {avgMastery !== null ? masteryLabel(avgMastery) : "—"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
