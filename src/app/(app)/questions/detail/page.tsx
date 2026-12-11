"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BookX } from "lucide-react";
import QuestionDetail from "@/components/QuestionDetail";
import PageHeader from "@/components/PageHeader";
import { getQuestionById } from "@/lib/local-repo";
import type { QuestionDTO } from "@/lib/types";

function DetailInner() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const [loading, setLoading] = useState(true);
  const [question, setQuestion] = useState<QuestionDTO | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    if (!id) {
      setQuestion(null);
      setLoading(false);
      return;
    }
    void getQuestionById(id)
      .then((item) => {
        if (!cancelled) setQuestion(item);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "读取失败");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div>
        <PageHeader title="错题详情" back="/questions" />
        <div className="space-y-3 px-5">
          <div className="h-[90px] animate-pulse rounded-[22px] bg-paper-deep" />
          <div className="h-[180px] animate-pulse rounded-[22px] bg-paper-deep" />
          <div className="h-[140px] animate-pulse rounded-[22px] bg-paper-deep" />
        </div>
      </div>
    );
  }

  if (!question) {
    return (
      <div>
        <PageHeader title="错题详情" back="/questions" />
        <div className="flex flex-col items-center px-8 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-paper-deep text-muted">
            <BookX size={26} />
          </div>
          <h2 className="mt-4 text-[15px] font-semibold text-ink">
            这道题不在这台设备上
          </h2>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
            {error || "可能已经被删除，或数据只保存在另一台设备。"}
          </p>
          <Link href="/questions" className="btn btn-primary btn-sm mt-5">
            返回错题本
          </Link>
        </div>
      </div>
    );
  }

  return <QuestionDetail key={question.id} initial={question} />;
}

export default function QuestionDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="px-5 py-10 text-center text-muted">加载中…</div>
      }
    >
      <DetailInner />
    </Suspense>
  );
}
