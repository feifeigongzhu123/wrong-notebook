"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Loader2,
  PenLine,
  Printer,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import clsx from "clsx";
import QuestionCard from "./QuestionCard";
import EmptyState from "./EmptyState";
import Sheet from "./Sheet";
import PageHeader from "./PageHeader";
import { SUBJECTS } from "@/lib/constants";
import { listQuestions, listTagsLocal } from "@/lib/local-repo";
import type { QuestionDTO, TagInfo } from "@/lib/types";

const MASTERY_FILTERS = [
  { key: "", label: "全部" },
  { key: "weak", label: "薄弱" },
  { key: "improving", label: "巩固中" },
  { key: "solid", label: "较熟练" },
  { key: "mastered", label: "已掌握" },
];

const SORTS = [
  { key: "newest", label: "最新加入" },
  { key: "due", label: "最该复习" },
  { key: "mastery", label: "掌握度低" },
  { key: "difficulty", label: "难度高" },
];

export default function QuestionsBrowser({
  initialSubject,
  initialTag,
}: {
  initialSubject: string;
  initialTag: string;
}) {
  const [items, setItems] = useState<QuestionDTO[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [subject, setSubject] = useState(initialSubject);
  const [mastery, setMastery] = useState("");
  const [tag, setTag] = useState(initialTag);
  const [levels, setLevels] = useState<number[]>([]);
  const [sort, setSort] = useState("newest");
  const [showArchived, setShowArchived] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [tags, setTags] = useState<TagInfo[]>([]);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const result = await listQuestions({
          q,
          subject,
          tag,
          mastery,
          difficulty: levels,
          status: showArchived ? "all" : "active",
          sort: sort as "newest" | "due" | "mastery" | "difficulty",
          limit: 120,
        });
        if (cancelled) return;
        setItems(result.items);
        setTotal(result.total);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "加载失败");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [q, subject, mastery, tag, levels, sort, showArchived]);

  useEffect(() => {
    let cancelled = false;
    void listTagsLocal(subject || undefined)
      .then((items) => {
        if (!cancelled) setTags(items);
      })
      .catch(() => {
        // 忽略标签读取失败
      });
    return () => {
      cancelled = true;
    };
  }, [subject]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (mastery) count += 1;
    if (tag) count += 1;
    if (levels.length > 0) count += 1;
    if (showArchived) count += 1;
    if (sort !== "newest") count += 1;
    return count;
  }, [mastery, tag, levels, showArchived, sort]);

  const resetFilters = () => {
    setQ("");
    setSubject("");
    setMastery("");
    setTag("");
    setLevels([]);
    setSort("newest");
    setShowArchived(false);
  };

  const subjectOptions = ["", ...SUBJECTS];

  return (
    <div className="animate-in">
      <PageHeader
        title="错题本"
        subtitle={loading && items.length === 0 ? "加载中…" : `共 ${total} 道错题`}
        right={
          <>
            <Link
              href={`/print/?${new URLSearchParams({
                ...(subject ? { subject } : {}),
                ...(tag ? { tag } : {}),
                ...(mastery ? { mastery } : {}),
                mode: "questions",
              }).toString()}`}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-card text-ink-soft"
              aria-label="打印当前筛选"
            >
              <Printer size={16} />
            </Link>
            <Link
              href="/questions/new"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-card text-ink-soft"
              aria-label="手动录入"
            >
              <PenLine size={16} />
            </Link>
          </>
        }
      />

      <div className="px-5">
        <div className="relative">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="搜索题干关键词"
            className="input pl-10 pr-10"
            inputMode="search"
          />
          {q ? (
            <button
              type="button"
              onClick={() => setQ("")}
              className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted"
              aria-label="清空搜索"
            >
              <X size={15} />
            </button>
          ) : null}
        </div>

        <div className="no-scrollbar -mx-5 mt-3 flex gap-1.5 overflow-x-auto px-5 pb-1">
          {subjectOptions.map((option) => (
            <button
              key={option || "all"}
              type="button"
              onClick={() => {
                setSubject(option);
                setTag("");
              }}
              className={clsx(
                "chip shrink-0",
                subject === option && "chip-active",
              )}
            >
              {option || "全部"}
            </button>
          ))}
        </div>

        <div className="mt-2 flex items-center gap-1.5">
          <div className="no-scrollbar flex flex-1 gap-1.5 overflow-x-auto">
            {MASTERY_FILTERS.map((option) => (
              <button
                key={option.key || "all"}
                type="button"
                onClick={() => setMastery(option.key)}
                className={clsx(
                  "chip shrink-0",
                  mastery === option.key && "chip-active",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className={clsx(
              "chip shrink-0 gap-1.5",
              activeFilterCount > 0 && "border-jade text-jade",
            )}
          >
            <SlidersHorizontal size={13} />
            筛选
            {activeFilterCount > 0 ? ` ${activeFilterCount}` : ""}
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between text-[11.5px] text-muted">
          <span>{loading ? "正在筛选…" : `${items.length} / ${total} 道`}</span>
          <span>{SORTS.find((item) => item.key === sort)?.label}</span>
        </div>

        {error ? (
          <div className="mt-3 rounded-xl bg-clay-soft px-3 py-2 text-[12px] text-clay">
            {error}
          </div>
        ) : null}

        <div className="mt-2.5 space-y-2.5">
          {loading && items.length === 0 ? (
            Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="card h-[118px] animate-pulse bg-card/70"
              />
            ))
          ) : items.length === 0 ? (
            <div className="card mt-2">
              <EmptyState
                icon={Search}
                title={total === 0 && !q ? "还没有错题" : "没有符合条件的错题"}
                description={
                  total === 0 && !q
                    ? "拍一张题目照片，AI 会帮你拆题、解答并打上标签。"
                    : "换个关键词或清除筛选条件试试。"
                }
                action={
                  total === 0 && !q ? (
                    <Link href="/capture" className="btn btn-primary btn-sm">
                      去拍题
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="btn btn-outline btn-sm"
                    >
                      清除筛选
                    </button>
                  )
                }
              />
            </div>
          ) : (
            items.map((question) => (
              <QuestionCard key={question.id} question={question} />
            ))
          )}
        </div>

        {loading && items.length > 0 ? (
          <div className="flex justify-center py-4 text-muted">
            <Loader2 size={18} className="spinner" />
          </div>
        ) : null}
      </div>

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="筛选与排序"
      >
        <div className="space-y-5">
          <div>
            <p className="label">排序</p>
            <div className="flex flex-wrap gap-1.5">
              {SORTS.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setSort(option.key)}
                  className={clsx(
                    "chip",
                    sort === option.key && "chip-active",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="label">难度</p>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((level) => {
                const active = levels.includes(level);
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() =>
                      setLevels((prev) =>
                        prev.includes(level)
                          ? prev.filter((item) => item !== level)
                          : [...prev, level],
                      )
                    }
                    className={clsx("chip flex-1 justify-center", active && "chip-active")}
                  >
                    {level} 星
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="label">知识点标签</p>
            {tags.length === 0 ? (
              <p className="text-[12px] text-muted">暂无标签</p>
            ) : (
              <div className="no-scrollbar flex max-h-[168px] flex-wrap gap-1.5 overflow-y-auto">
                {tags.slice(0, 80).map((item) => (
                  <button
                    key={`${item.subject}-${item.name}`}
                    type="button"
                    onClick={() =>
                      setTag((prev) => (prev === item.name ? "" : item.name))
                    }
                    className={clsx(
                      "chip",
                      tag === item.name && "chip-active",
                    )}
                  >
                    {item.name}
                    <span className="text-[10px] opacity-60">
                      {item.usageCount}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <label className="flex items-center justify-between rounded-xl bg-paper-deep px-3.5 py-3">
            <span className="text-[13px] text-ink-soft">显示已归档题目</span>
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(event) => setShowArchived(event.target.checked)}
              className="h-4 w-4 accent-[#2f6b5f]"
            />
          </label>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={resetFilters}
              className="btn btn-outline flex-1 btn-sm"
            >
              重置
            </button>
            <button
              type="button"
              onClick={() => setSheetOpen(false)}
              className="btn btn-primary flex-1 btn-sm"
            >
              应用筛选
            </button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
