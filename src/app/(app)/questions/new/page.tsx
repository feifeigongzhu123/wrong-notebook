"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import QuestionEditor, { type EditorValues } from "@/components/QuestionEditor";
import Sheet from "@/components/Sheet";
import SubjectBadge from "@/components/SubjectBadge";
import { saveQuestions } from "@/lib/local-repo";
import type { DuplicateMatch } from "@/lib/types";

export default function NewQuestionPage() {
  const router = useRouter();
  const [duplicates, setDuplicates] = useState<DuplicateMatch[] | null>(null);
  const [pending, setPending] = useState<EditorValues | null>(null);
  const [creating, setCreating] = useState(false);

  const save = async (values: EditorValues, allowDuplicates: boolean) => {
    const { created, duplicates: matches } = await saveQuestions(
      [{ ...values, imageData: null, figureData: null }],
      allowDuplicates,
    );
    if (matches.length > 0) {
      setPending(values);
      setDuplicates(matches);
      return;
    }
    const item = created[0];
    router.push(item ? `/questions/detail/?id=${item.id}` : "/questions");
  };

  return (
    <div className="animate-in">
      <PageHeader
        title="手动录入"
        subtitle="不拍照时，直接输入题目"
        back="/questions"
      />
      <QuestionEditor
        submitLabel="保存到错题本"
        onSave={(values) => save(values, false)}
      />

      <Sheet
        open={duplicates !== null}
        onClose={() => {
          setDuplicates(null);
          setPending(null);
        }}
        title="可能有重复题目"
      >
        <p className="text-[13px] leading-relaxed text-muted">
          系统发现题干和下面这道题很像，确认要再保存一份吗？
        </p>
        <div className="mt-3 space-y-2">
          {(duplicates ?? []).map((item) => (
            <div
              key={`${item.existing.id}-${item.index}`}
              className="rounded-xl bg-paper-deep p-3"
            >
              <div className="mb-1.5 flex items-center gap-2">
                <SubjectBadge subject={item.existing.subject} size="sm" />
                <span className="text-[10.5px] text-muted">
                  相似度 {Math.round(item.score * 100)}%
                </span>
              </div>
              <p className="line-clamp-2 text-[12.5px] leading-relaxed text-ink-soft">
                {item.existing.stem}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => {
              setDuplicates(null);
              setPending(null);
            }}
            className="btn btn-outline flex-1"
          >
            返回修改
          </button>
          <button
            type="button"
            disabled={creating}
            onClick={async () => {
              if (!pending) return;
              setCreating(true);
              try {
                await save(pending, true);
              } finally {
                setCreating(false);
              }
            }}
            className="btn btn-primary flex-1"
          >
            仍然保存
          </button>
        </div>
      </Sheet>
    </div>
  );
}
