"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Loader2, Printer } from "lucide-react";
import clsx from "clsx";
import MarkdownMath from "@/components/MarkdownMath";
import { APP_AUTHOR, APP_VERSION } from "@/lib/app-info";
import { formatDateFull } from "@/lib/format";
import {
  getQuestionById,
  listQuestions,
} from "@/lib/local-repo";
import type { QuestionDTO } from "@/lib/types";

type PrintMode = "questions" | "answers" | "both";

const MODES: { key: PrintMode; label: string }[] = [
  { key: "questions", label: "题目卷" },
  { key: "answers", label: "答案卷" },
  { key: "both", label: "题目 + 答案" },
];

function PrintInner() {
  const params = useSearchParams();
  const idsParam = params.get("ids") ?? "";
  const subject = params.get("subject") ?? "";
  const tag = params.get("tag") ?? "";
  const mastery = params.get("mastery") ?? "";

  const [mode, setMode] = useState<PrintMode>(() => {
    const value = params.get("mode");
    return value === "answers" || value === "both" ? value : "questions";
  });
  const [showTags, setShowTags] = useState(params.get("tags") !== "0");
  const [questions, setQuestions] = useState<QuestionDTO[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setQuestions(null);
    setError("");
    const run = async () => {
      const ids = idsParam
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean);
      let items: QuestionDTO[] = [];
      if (ids.length > 0) {
        const loaded = await Promise.all(ids.map((id) => getQuestionById(id)));
        items = loaded.filter((item): item is QuestionDTO => item !== null);
      } else {
        const result = await listQuestions({
          subject,
          tag,
          mastery,
          status: "active",
          limit: 100,
          sort: "newest",
        });
        items = result.items;
      }
      items.sort((a, b) => {
        const subjectOrder = a.subject.localeCompare(b.subject, "zh");
        if (subjectOrder !== 0) return subjectOrder;
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      });
      if (!cancelled) setQuestions(items);
    };

    void run().catch((err) => {
      if (!cancelled) {
        setError(err instanceof Error ? err.message : "读取失败");
        setQuestions([]);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [idsParam, subject, tag, mastery]);

  const groups = useMemo(() => {
    const map = new Map<string, { question: QuestionDTO; no: number }[]>();
    let no = 0;
    for (const question of questions ?? []) {
      no += 1;
      const list = map.get(question.subject) ?? [];
      list.push({ question, no });
      map.set(question.subject, list);
    }
    return Array.from(map.entries());
  }, [questions]);

  const subjectLabel =
    groups.length === 1 ? groups[0][0] : groups.length > 1 ? "综合" : "错题本";

  const backHref = subject
    ? `/questions?subject=${encodeURIComponent(subject)}`
    : "/questions";

  if (questions === null) {
    return (
      <div className="flex min-h-dvh items-center justify-center gap-2 text-muted">
        <Loader2 size={18} className="spinner" />
        正在整理打印内容…
      </div>
    );
  }

  const total = questions.length;

  return (
    <div className="print-root min-h-dvh bg-paper-deep py-4 md:py-8">
      <div className="no-print mx-auto mb-3 flex w-full max-w-[210mm] items-center justify-between px-4">
        <Link
          href={backHref}
          className="flex items-center gap-1 text-[12px] text-ink-soft"
        >
          <ArrowLeft size={16} />
          返回
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          disabled={total === 0}
          className="btn btn-primary btn-sm"
        >
          <Printer size={15} />
          打印 / 存为 PDF
        </button>
      </div>

      <div className="no-print mx-auto mb-3 w-full max-w-[210mm] px-4">
        <div className="card p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-muted">版式</span>
            {MODES.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setMode(item.key)}
                className={clsx(
                  "chip",
                  mode === item.key && "chip-active",
                )}
              >
                {item.label}
              </button>
            ))}
            <label className="ml-auto flex items-center gap-1.5 text-[11px] text-muted">
              <input
                type="checkbox"
                checked={showTags}
                onChange={(event) => setShowTags(event.target.checked)}
                className="h-3.5 w-3.5 accent-[#2f6b5f]"
              />
              显示知识点
            </label>
          </div>
          <p className="mt-2 text-[10.5px] leading-relaxed text-muted">
            共 {total} 道题。题目卷会留出答题空间；答案卷单独成页，方便把答案和原题分开。
            打印时选择 A4 纸张、默认边距即可。
          </p>
          {error ? (
            <p className="mt-2 text-[11px] text-clay">{error}</p>
          ) : null}
        </div>
      </div>

      <div className="print-sheet mx-auto w-full max-w-[210mm] bg-white px-5 py-6 shadow-[0_20px_60px_-30px_rgba(35,32,27,0.35)] md:px-10 md:py-10">
        {total === 0 ? (
          <p className="py-16 text-center text-[13px] text-muted">
            没有可打印的题目。
          </p>
        ) : (
          <>
            {mode !== "answers" ? (
              <section>
                <div className="mb-5 flex items-end justify-between border-b-2 border-ink/80 pb-3">
                  <div>
                    <p className="text-[8pt] tracking-[0.32em] text-muted">
                      错题记录 · CUOTIBEN
                    </p>
                    <h1 className="mt-1 font-serif text-[21pt] font-semibold leading-tight">
                      错题整理
                    </h1>
                  </div>
                  <div className="text-right text-[9pt] leading-relaxed text-muted">
                    {subjectLabel} · {total} 道
                    <br />
                    {formatDateFull(new Date())}
                  </div>
                </div>

                {groups.map(([groupSubject, items]) => (
                  <section key={groupSubject}>
                    <h2 className="print-subject">{groupSubject}</h2>
                    {items.map(({ question, no }) => (
                      <article key={question.id} className="print-question">
                        <div className="print-question-head">
                          <span className="print-no">{no}.</span>
                          {showTags && question.tags.length > 0 ? (
                            <span className="print-tags">
                              {question.tags.join(" · ")}
                            </span>
                          ) : null}
                        </div>
                        <MarkdownMath>{question.stem}</MarkdownMath>
                        {question.figureData ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={question.figureData}
                            alt="题图"
                            className="print-figure"
                          />
                        ) : null}
                        <div className="print-answer-space" aria-hidden="true" />
                      </article>
                    ))}
                  </section>
                ))}
              </section>
            ) : null}

            {mode !== "questions" ? (
              <section className={mode === "both" ? "page-break" : undefined}>
                <div className="mb-5 flex items-end justify-between border-b-2 border-ink/80 pb-3">
                  <div>
                    <p className="text-[8pt] tracking-[0.32em] text-muted">
                      错题记录 · CUOTIBEN
                    </p>
                    <h1 className="mt-1 font-serif text-[21pt] font-semibold leading-tight">
                      答案与解析
                    </h1>
                  </div>
                  <div className="text-right text-[9pt] leading-relaxed text-muted">
                    {subjectLabel} · {total} 道
                    <br />
                    {formatDateFull(new Date())}
                  </div>
                </div>

                {groups.map(([groupSubject, items]) => (
                  <section key={groupSubject}>
                    <h2 className="print-subject">{groupSubject}</h2>
                    {items.map(({ question, no }) => (
                      <article key={question.id} className="print-answer">
                        <div className="flex gap-2">
                          <span className="print-no">{no}.</span>
                          <div className="min-w-0 flex-1">
                            <MarkdownMath>
                              {question.answer || "暂无答案"}
                            </MarkdownMath>
                            {question.analysis ? (
                              <div className="mt-1.5">
                                <p className="mb-0.5 text-[8pt] font-semibold tracking-wide text-muted">
                                  解析
                                </p>
                                <MarkdownMath>{question.analysis}</MarkdownMath>
                              </div>
                            ) : null}
                          </div>
                        </div>
                      </article>
                    ))}
                  </section>
                ))}
              </section>
            ) : null}
          </>
        )}

        {total > 0 ? (
          <p className="mt-8 border-t border-line pt-3 text-center text-[8pt] text-muted">
            错题本 v{APP_VERSION} · {APP_AUTHOR}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export default function PrintPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center text-muted">
          正在整理打印内容…
        </div>
      }
    >
      <PrintInner />
    </Suspense>
  );
}
