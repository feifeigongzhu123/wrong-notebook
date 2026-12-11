"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import ReviewSession from "@/components/ReviewSession";
import { getReviewQueue } from "@/lib/local-repo";
import type { QuestionDTO } from "@/lib/types";

function SessionInner() {
  const params = useSearchParams();
  const questionId = params.get("questionId") ?? undefined;
  const [questions, setQuestions] = useState<QuestionDTO[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setQuestions(null);
    void getReviewQueue(questionId)
      .then((items) => {
        if (!cancelled) setQuestions(items);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "读取失败");
          setQuestions([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [questionId]);

  if (questions === null) {
    return (
      <div className="px-5 py-10 text-center text-muted">加载中…</div>
    );
  }

  return (
    <ReviewSession
      questions={questions}
      single={Boolean(questionId)}
      error={error}
    />
  );
}

export default function ReviewSessionPage() {
  return (
    <Suspense
      fallback={
        <div className="px-5 py-10 text-center text-muted">加载中…</div>
      }
    >
      <SessionInner />
    </Suspense>
  );
}
