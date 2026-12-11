"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import QuestionsBrowser from "@/components/QuestionsBrowser";

function QuestionsPageInner() {
  const params = useSearchParams();
  return (
    <QuestionsBrowser
      initialSubject={params.get("subject") ?? ""}
      initialTag={params.get("tag") ?? params.get("tagId") ?? ""}
    />
  );
}

export default function QuestionsPage() {
  return (
    <Suspense
      fallback={
        <div className="px-5 py-10 text-center text-muted">加载中…</div>
      }
    >
      <QuestionsPageInner />
    </Suspense>
  );
}
