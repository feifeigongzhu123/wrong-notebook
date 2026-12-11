"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Loader2, Sparkles, X } from "lucide-react";
import { SUBJECTS, DIFFICULTY_LABELS } from "@/lib/constants";
import { classifySubject } from "@/lib/classify";
import { listTagsLocal } from "@/lib/local-repo";

export type EditorValues = {
  subject: string;
  stem: string;
  answer: string;
  analysis: string;
  myAnswer: string;
  errorReason: string;
  difficulty: number;
  tags: string[];
};

const EMPTY: EditorValues = {
  subject: "数学",
  stem: "",
  answer: "",
  analysis: "",
  myAnswer: "",
  errorReason: "",
  difficulty: 3,
  tags: [],
};

export default function QuestionEditor({
  initialValues,
  submitLabel = "保存",
  onSave,
  onCancel,
  banner,
  savingLabel = "保存中…",
}: {
  initialValues?: Partial<EditorValues>;
  submitLabel?: string;
  onSave: (values: EditorValues) => Promise<void>;
  onCancel?: () => void;
  banner?: string;
  savingLabel?: string;
}) {
  const [values, setValues] = useState<EditorValues>({
    ...EMPTY,
    ...initialValues,
  });
  const [tagsText, setTagsText] = useState(
    (initialValues?.tags ?? []).join("，"),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [subjectTouched, setSubjectTouched] = useState(
    Boolean(initialValues?.subject),
  );

  const update = <K extends keyof EditorValues>(
    key: K,
    value: EditorValues[K],
  ) => setValues((prev) => ({ ...prev, [key]: value }));

  const parsedTags = useMemo(() => {
    const seen = new Set<string>();
    return tagsText
      .split(/[,，、\s]+/)
      .map((tag) => tag.trim().replace(/^#+/, ""))
      .filter((tag) => {
        if (!tag || seen.has(tag)) return false;
        seen.add(tag);
        return true;
      })
      .slice(0, 6);
  }, [tagsText]);

  useEffect(() => {
    if (subjectTouched) return;
    const text = values.stem.trim();
    if (text.length < 4) return;
    const timer = setTimeout(() => {
      const guess = classifySubject(text);
      if (guess !== "其他") {
        setValues((prev) =>
          prev.subject === guess ? prev : { ...prev, subject: guess },
        );
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [values.stem, subjectTouched]);

  useEffect(() => {
    let cancelled = false;
    void listTagsLocal(values.subject)
      .then((items) => {
        if (cancelled) return;
        setSuggestions(items.slice(0, 14).map((tag) => tag.name));
      })
      .catch(() => {
        // 忽略读取失败
      });
    return () => {
      cancelled = true;
    };
  }, [values.subject]);

  const addTag = (name: string) => {
    if (parsedTags.includes(name)) return;
    setTagsText([...parsedTags, name].join("，"));
  };

  const submit = async () => {
    if (!values.stem.trim()) {
      setError("题干不能为空");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const guessed = subjectTouched
        ? values.subject
        : classifySubject(values.stem);
      const subject = guessed === "其他" ? values.subject : guessed;
      await onSave({ ...values, subject, tags: parsedTags });
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存失败");
      setSaving(false);
    }
  };

  const unusedSuggestions = suggestions.filter(
    (tag) => !parsedTags.includes(tag),
  );

  return (
    <div className="space-y-4 px-5 pb-4">
      {banner ? (
        <div className="flex items-start gap-2 rounded-xl bg-jade-soft px-3.5 py-3 text-[12px] leading-relaxed text-jade">
          <Sparkles size={15} className="mt-0.5 shrink-0" />
          <span>{banner}</span>
        </div>
      ) : null}

      <div className="card space-y-4 p-4">
        <div>
          <p className="label">学科（根据题干自动归类，可修改）</p>
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
            {SUBJECTS.map((subject) => (
              <button
                key={subject}
                type="button"
                onClick={() => {
                  setSubjectTouched(true);
                  update("subject", subject);
                }}
                className={`chip shrink-0 ${
                  values.subject === subject ? "chip-active" : ""
                }`}
              >
                {subject}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="label">题干</p>
          <textarea
            value={values.stem}
            onChange={(event) => update("stem", event.target.value)}
            rows={6}
            placeholder="输入题目，公式用 LaTeX，例如 $x^2-4x+3=0$"
            className="input resize-y leading-relaxed"
          />
        </div>

        <div>
          <p className="label">难度</p>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => update("difficulty", level)}
                className={`chip flex-1 flex-col gap-0.5 py-2 ${
                  values.difficulty === level ? "chip-active" : ""
                }`}
              >
                <span>{level} 星</span>
                <span className="text-[9.5px] opacity-70">
                  {DIFFICULTY_LABELS[level]}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="label">标签（逗号分隔，最多 6 个）</p>
          <input
            value={tagsText}
            onChange={(event) => setTagsText(event.target.value)}
            placeholder="例如：二次函数，配方法"
            className="input"
          />
          {parsedTags.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {parsedTags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-full bg-jade-soft px-2.5 py-1 text-[11.5px] text-jade"
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
          {unusedSuggestions.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {unusedSuggestions.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => addTag(tag)}
                  className="inline-flex items-center gap-1 rounded-full border border-dashed border-line-strong px-2 py-1 text-[11px] text-muted"
                >
                  <Check size={11} />
                  {tag}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className="card space-y-4 p-4">
        <div>
          <p className="label">正确答案</p>
          <textarea
            value={values.answer}
            onChange={(event) => update("answer", event.target.value)}
            rows={3}
            placeholder="最终答案，可含 LaTeX"
            className="input resize-y leading-relaxed"
          />
        </div>
        <div>
          <p className="label">解析</p>
          <textarea
            value={values.analysis}
            onChange={(event) => update("analysis", event.target.value)}
            rows={6}
            placeholder="解题思路与关键步骤"
            className="input resize-y leading-relaxed"
          />
        </div>
        <div>
          <p className="label">我的错答（可选）</p>
          <textarea
            value={values.myAnswer}
            onChange={(event) => update("myAnswer", event.target.value)}
            rows={2}
            placeholder="当时写下的答案"
            className="input resize-y leading-relaxed"
          />
        </div>
        <div>
          <p className="label">错因（可选）</p>
          <textarea
            value={values.errorReason}
            onChange={(event) => update("errorReason", event.target.value)}
            rows={2}
            placeholder="例如：配方时符号出错"
            className="input resize-y leading-relaxed"
          />
        </div>
      </div>

      {error ? (
        <div className="flex items-start gap-2 rounded-xl bg-clay-soft px-3.5 py-3 text-[12px] text-clay">
          <X size={15} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="flex gap-2 pb-4">
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="btn btn-outline flex-1"
          >
            取消
          </button>
        ) : null}
        <button
          type="button"
          onClick={submit}
          disabled={saving}
          className="btn btn-primary flex-[1.4]"
        >
          {saving ? <Loader2 size={16} className="spinner" /> : <Check size={16} />}
          {saving ? savingLabel : submitLabel}
        </button>
      </div>
    </div>
  );
}
