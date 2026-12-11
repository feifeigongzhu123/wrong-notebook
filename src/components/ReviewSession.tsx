"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Eye,
  Loader2,
  X,
} from "lucide-react";
import clsx from "clsx";
import type { QuestionDTO, ReviewResult } from "@/lib/types";
import { masteryLabel } from "@/lib/review";
import { reviewQuestionLocal } from "@/lib/local-repo";
import SubjectBadge from "./SubjectBadge";
import Stars from "./Stars";
import MarkdownMath from "./MarkdownMath";
import MasteryRing from "./MasteryRing";
import Portal from "./Portal";

type Rated = {
  result: ReviewResult;
  mastery: number;
  nextReviewAt: string;
};

const RATINGS: {
  key: ReviewResult;
  label: string;
  hint: string;
  className: string;
}[] = [
  {
    key: "again",
    label: "不会",
    hint: "回到第一天",
    className: "bg-clay-soft text-clay border-clay/20",
  },
  {
    key: "hard",
    label: "模糊",
    hint: "保持阶段",
    className: "bg-amber-soft text-amber border-amber/20",
  },
  {
    key: "good",
    label: "会了",
    hint: "进入下一阶段",
    className: "bg-jade text-white border-jade",
  },
];

export default function ReviewSession({
  questions,
  single = false,
  error: loadError,
}: {
  questions: QuestionDTO[];
  single?: boolean;
  error?: string;
}) {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [rated, setRated] = useState<Rated[]>([]);
  const [finished, setFinished] = useState(false);
  const [zoom, setZoom] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  const current = questions[index];
  const total = questions.length;

  useEffect(() => {
    if (index > 0) {
      topRef.current?.scrollIntoView({ block: "start" });
    }
  }, [index]);

  useEffect(() => {
    if (!revealed || finished) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "1") void rate("again");
      if (event.key === "2") void rate("hard");
      if (event.key === "3") void rate("good");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const rate = async (result: ReviewResult) => {
    if (!current || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const updated = await reviewQuestionLocal(current.id, result);
      const nextRated = [
        ...rated,
        {
          result,
          mastery: updated.mastery,
          nextReviewAt: updated.nextReviewAt,
        },
      ];
      setRated(nextRated);
      if (index + 1 >= total) {
        setFinished(true);
      } else {
        setIndex((value) => value + 1);
        setRevealed(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "记录失败");
    } finally {
      setSubmitting(false);
    }
  };

  if (total === 0) {
    return (
      <div className="px-5 py-16 text-center">
        <p className="text-[15px] font-semibold text-ink">没有需要复习的题目</p>
        <p className="mt-1.5 text-[12.5px] text-muted">
          {loadError || "先去错题本挑一道，或者拍一张新题。"}
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <Link href="/questions" className="btn btn-soft btn-sm">
            去错题本
          </Link>
          <Link href="/capture" className="btn btn-primary btn-sm">
            去拍题
          </Link>
        </div>
      </div>
    );
  }

  if (finished) {
    const good = rated.filter((item) => item.result === "good").length;
    const hard = rated.filter((item) => item.result === "hard").length;
    const again = rated.filter((item) => item.result === "again").length;
    return (
      <div className="animate-in px-5 pt-[calc(24px+env(safe-area-inset-top))]">
        <div className="card overflow-hidden">
          <div className="bg-jade px-5 py-7 text-white">
            <p className="text-[12px] text-white/70">本轮复习完成</p>
            <div className="mt-1 flex items-end gap-2">
              <span className="text-[42px] font-semibold leading-none tabular-nums">
                {rated.length}
              </span>
              <span className="pb-1 text-[12.5px] text-white/75">道题</span>
            </div>
            <p className="mt-2 text-[11.5px] text-white/70">
              记忆是在一次次“想不起来又想起来”中长出来的
            </p>
          </div>
          <div className="grid grid-cols-3 divide-x divide-line px-2 py-4">
            {[
              { label: "会了", value: good, color: "text-jade" },
              { label: "模糊", value: hard, color: "text-amber" },
              { label: "不会", value: again, color: "text-clay" },
            ].map((item) => (
              <div key={item.label} className="text-center">
                <p className={clsx("text-[24px] font-semibold tabular-nums", item.color)}>
                  {item.value}
                </p>
                <p className="mt-0.5 text-[11px] text-muted">{item.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="card mt-3 divide-y divide-line">
          {rated.map((item, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-3">
              <MasteryRing value={item.mastery} size={34} stroke={3} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12.5px] text-ink-soft">
                  {questions[i]?.subject} · {masteryLabel(item.mastery)}
                </p>
                <p className="text-[10.5px] text-muted">
                  下次复习：
                  {new Date(item.nextReviewAt).toLocaleDateString("zh-CN", {
                    month: "numeric",
                    day: "numeric",
                  })}
                </p>
              </div>
              <ChevronRight size={15} className="text-muted" />
            </div>
          ))}
        </div>

        <div className="mt-4 space-y-2">
          <Link href="/" className="btn btn-primary btn-block">
            回到首页
          </Link>
          <Link href="/questions" className="btn btn-outline btn-block">
            查看错题本
          </Link>
        </div>
        <p className="mt-4 text-center text-[11px] text-muted">
          按艾宾浩斯节奏，这些题会在合适的时间再次出现
        </p>
      </div>
    );
  }

  if (!current) return null;

  return (
    <div className="animate-in">
      <div ref={topRef} />
      <header className="sticky top-0 z-30 bg-[rgba(246,243,236,0.9)] px-5 pb-3 pt-[calc(14px+env(safe-area-inset-top))] backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <Link
            href="/review"
            className="flex h-9 w-9 items-center justify-center rounded-full text-ink-soft"
            aria-label="退出复习"
          >
            <ArrowLeft size={20} />
          </Link>
          <div className="flex-1">
            <div className="flex items-center justify-between text-[11.5px] text-muted">
              <span>{single ? "单题复习" : "今日复习"}</span>
              <span className="tabular-nums">
                {index + 1} / {total}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-paper-deep">
              <div
                className="h-full rounded-full bg-jade transition-all duration-500"
                style={{ width: `${(index / total) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </header>

      <div className="space-y-3 px-5 pt-2">
        <article key={current.id} className="card animate-in p-4">
          <div className="flex items-center gap-2">
            <SubjectBadge subject={current.subject} size="sm" />
            <Stars value={current.difficulty} />
            <MasteryRing
              value={current.mastery}
              size={28}
              stroke={3}
              showLabel={false}
            />
            <span className="text-[10.5px] text-muted">
              {masteryLabel(current.mastery)}
            </span>
          </div>

          <div className="mt-3">
            <MarkdownMath>{current.stem}</MarkdownMath>
          </div>

          {current.imageData ? (
            <button
              type="button"
              onClick={() => setZoom(true)}
              className="mt-3 block w-full overflow-hidden rounded-xl border border-line bg-paper-deep"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={current.imageData}
                alt="题目原图"
                className="max-h-[260px] w-full object-contain"
              />
            </button>
          ) : null}
        </article>

        {!revealed ? (
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="btn btn-primary btn-block py-4"
          >
            <Eye size={17} />
            想好了，显示答案
          </button>
        ) : (
          <>
            <section className="card animate-in p-4">
              <p className="mb-1.5 text-[11.5px] font-semibold text-jade">
                正确答案
              </p>
              <MarkdownMath>{current.answer || "暂无答案"}</MarkdownMath>
            </section>

            {current.analysis ? (
              <section className="card animate-in p-4">
                <p className="mb-1.5 text-[11.5px] font-semibold text-ink-soft">
                  解析
                </p>
                <MarkdownMath>{current.analysis}</MarkdownMath>
              </section>
            ) : null}

            {current.errorReason ? (
              <section className="rounded-[20px] border border-amber/15 bg-amber-soft/70 p-4">
                <p className="mb-1 text-[11.5px] font-semibold text-amber">
                  易错点
                </p>
                <p className="text-[13px] leading-relaxed text-ink-soft">
                  {current.errorReason}
                </p>
              </section>
            ) : null}

            {error ? (
              <div className="flex items-center justify-between rounded-xl bg-clay-soft px-3.5 py-2.5 text-[12px] text-clay">
                <span>{error}</span>
                <button
                  type="button"
                  onClick={() => setError("")}
                  className="text-clay"
                  aria-label="关闭"
                >
                  <X size={14} />
                </button>
              </div>
            ) : null}

            <div className="flex items-center justify-center gap-1 pt-1 text-[10.5px] text-muted">
              <Check size={12} />
              回忆得怎么样？诚实选择，算法会安排下次时间
            </div>
          </>
        )}
      </div>

      {revealed ? (
        <div className="fixed inset-x-0 bottom-0 z-40">
          <div className="mx-auto w-full max-w-[520px] border-t border-line bg-[rgba(252,250,245,0.95)] px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl">
            <div className="grid grid-cols-3 gap-2">
              {RATINGS.map((rating) => (
                <button
                  key={rating.key}
                  type="button"
                  disabled={submitting}
                  onClick={() => rate(rating.key)}
                  className={clsx(
                    "flex flex-col items-center gap-0.5 rounded-2xl border py-3 transition active:scale-[0.97] disabled:opacity-60",
                    rating.className,
                  )}
                >
                  {submitting ? (
                    <Loader2 size={16} className="spinner" />
                  ) : (
                    <span className="text-[15px] font-semibold">
                      {rating.label}
                    </span>
                  )}
                  <span className="text-[9.5px] opacity-70">{rating.hint}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {zoom ? (
        <Portal>
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
          onClick={() => setZoom(false)}
        >
          <button
            type="button"
            className="absolute right-5 top-[calc(20px+env(safe-area-inset-top))] flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white"
            aria-label="关闭"
          >
            <X size={20} />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={current.imageData ?? ""}
            alt="题目原图"
            className="max-h-full max-w-full object-contain"
          />
        </div>
        </Portal>
      ) : null}

      {revealed ? <div className="h-24" /> : null}
    </div>
  );
}
