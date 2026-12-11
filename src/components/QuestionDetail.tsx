"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArchiveRestore,
  ChevronRight,
  ImagePlus,
  Loader2,
  MoreHorizontal,
  PenLine,
  Play,
  Printer,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { formatDate, relativeDay } from "@/lib/format";
import { masteryLabel } from "@/lib/review";
import { deleteQuestionLocal, updateQuestionLocal } from "@/lib/local-repo";
import { solveQuestion } from "@/lib/ai";
import type { QuestionDTO } from "@/lib/types";
import PageHeader from "./PageHeader";
import MasteryRing from "./MasteryRing";
import Stars from "./Stars";
import SubjectBadge from "./SubjectBadge";
import MarkdownMath from "./MarkdownMath";
import QuestionEditor, { type EditorValues } from "./QuestionEditor";
import Sheet from "./Sheet";
import Portal from "./Portal";
import ImageCropper from "./ImageCropper";

export default function QuestionDetail({
  initial,
}: {
  initial: QuestionDTO;
}) {
  const router = useRouter();
  const [question, setQuestion] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [banner, setBanner] = useState("");
  const [notice, setNotice] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [figureCropping, setFigureCropping] = useState(false);
  const [solving, setSolving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [override, setOverride] = useState<Partial<EditorValues> | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 2600);
    return () => clearTimeout(timer);
  }, [notice]);

  const baseValues: EditorValues = {
    subject: question.subject,
    stem: question.stem,
    answer: question.answer,
    analysis: question.analysis,
    myAnswer: question.myAnswer,
    errorReason: question.errorReason,
    difficulty: question.difficulty,
    tags: question.tags,
  };

  const save = async (values: EditorValues) => {
    const updated = await updateQuestionLocal(question.id, values);
    setQuestion(updated);
    setEditing(false);
    setOverride(null);
    setBanner("");
    setNotice("已保存");
  };

  const resovle = async () => {
    setSolving(true);
    setNotice("");
    try {
      const data = await solveQuestion({
        subject: question.subject,
        stem: question.stem,
      });
      const mergedTags = Array.from(
        new Set([...question.tags, ...(data.tags ?? [])]),
      ).slice(0, 6);
      setOverride({
        answer: data.answer,
        analysis: data.analysis,
        errorReason: data.errorReason || question.errorReason,
        difficulty: data.difficulty,
        tags: mergedTags,
      });
      setBanner(
        data.mode === "mock"
          ? "还没有配置 API Key，以下为示例内容。到设置页填入 DeepSeek Key 后可生成真实解答。"
          : "AI 已生成新的解答与解析，请检查后保存。",
      );
      setEditing(true);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "生成失败");
    } finally {
      setSolving(false);
    }
  };

  const setFigure = async (dataUrl: string | null) => {
    try {
      const updated = await updateQuestionLocal(question.id, {
        figureData: dataUrl,
      });
      setQuestion(updated);
      setNotice(dataUrl ? "打印题图已更新" : "已移除打印题图");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "操作失败");
    }
  };

  const toggleArchive = async () => {
    const nextStatus = question.status === "active" ? "archived" : "active";
    setMenuOpen(false);
    try {
      const updated = await updateQuestionLocal(question.id, {
        status: nextStatus,
      });
      setQuestion(updated);
      setNotice(nextStatus === "archived" ? "已归档" : "已取消归档");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "操作失败");
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await deleteQuestionLocal(question.id);
      router.push("/questions");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "删除失败");
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  if (editing) {
    return (
      <div className="animate-in">
        <PageHeader
          title="编辑错题"
          back={undefined}
          right={
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setOverride(null);
                setBanner("");
              }}
              className="btn btn-ghost btn-sm"
            >
              返回
            </button>
          }
        />
        <QuestionEditor
          initialValues={{ ...baseValues, ...(override ?? {}) }}
          banner={banner}
          submitLabel="保存修改"
          onSave={save}
          onCancel={() => {
            setEditing(false);
            setOverride(null);
            setBanner("");
          }}
        />
      </div>
    );
  }

  return (
    <div className="animate-in">
      <PageHeader
        title={question.subject}
        subtitle={`${formatDate(question.createdAt)} 录入 · 已复习 ${question.reviewCount} 次`}
        back="/questions"
        right={
          <>
            <Link
              href={`/print/?ids=${question.id}`}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-card text-ink-soft"
              aria-label="打印这道题"
            >
              <Printer size={16} />
            </Link>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-card text-ink-soft"
              aria-label="编辑"
            >
              <PenLine size={16} />
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-card text-ink-soft"
              aria-label="更多"
            >
              <MoreHorizontal size={17} />
            </button>
          </>
        }
      />

      {notice ? (
        <div className="mx-5 mb-2 rounded-xl bg-ink px-3.5 py-2.5 text-[12px] text-white">
          {notice}
        </div>
      ) : null}

      <div className="space-y-3 px-5">
        <div className="card flex items-center gap-4 p-4">
          <MasteryRing value={question.mastery} size={58} stroke={5} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-ink">
                {masteryLabel(question.mastery)}
              </span>
              <span className="text-[11px] text-muted">
                掌握度 {Math.round(question.mastery * 100)}%
              </span>
            </div>
            <p className="mt-1 text-[11.5px] text-muted">
              {relativeDay(question.nextReviewAt)}复习 · 阶段{" "}
              {question.reviewStage}/6
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {question.tags.map((tag) => (
                <Link
                  key={tag}
                  href={`/questions?tag=${encodeURIComponent(tag)}`}
                  className="rounded-full bg-paper-deep px-2 py-[3px] text-[10.5px] text-ink-soft"
                >
                  {tag}
                </Link>
              ))}
              {question.tags.length === 0 ? (
                <span className="text-[11px] text-muted">暂无标签</span>
              ) : null}
            </div>
          </div>
        </div>

        {question.imageData ? (
          <button
            type="button"
            onClick={() => setZoom(true)}
            className="block w-full overflow-hidden rounded-[20px] border border-line bg-paper-deep"
            aria-label="查看原图"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={question.imageData}
              alt="题目原图"
              className="max-h-[320px] w-full object-contain"
            />
          </button>
        ) : null}

        {question.imageData || question.figureData ? (
          <section className="card p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11.5px] font-semibold text-ink-soft">
                  打印题图
                </p>
                <p className="mt-0.5 text-[10px] leading-relaxed text-muted">
                  打印只使用干净的文字题干和这里截取的题图，不使用原照片。
                </p>
              </div>
              <div className="flex shrink-0 gap-1.5">
                {question.imageData ? (
                  <button
                    type="button"
                    onClick={() => setFigureCropping(true)}
                    className="btn btn-soft btn-sm"
                  >
                    <ImagePlus size={13} />
                    {question.figureData ? "更换" : "截取"}
                  </button>
                ) : null}
                {question.figureData ? (
                  <button
                    type="button"
                    onClick={() => void setFigure(null)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-clay"
                    aria-label="移除题图"
                  >
                    <Trash2 size={14} />
                  </button>
                ) : null}
              </div>
            </div>
            {question.figureData ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={question.figureData}
                alt="打印题图"
                className="mx-auto mt-2 max-h-[180px] max-w-full rounded-lg border border-line object-contain"
              />
            ) : (
              <p className="mt-2 rounded-lg bg-paper-deep px-2.5 py-2 text-[10px] leading-relaxed text-muted">
                如果题目里有图形，点“截取”从原图中裁出图形区域；裁掉手写和批改，打印稿就会干净很多。
              </p>
            )}
          </section>
        ) : null}

        <article className="card p-4">
          <div className="mb-2.5 flex items-center gap-2">
            <SubjectBadge subject={question.subject} size="sm" />
            <Stars value={question.difficulty} />
            {question.status === "archived" ? (
              <span className="rounded-full bg-paper-deep px-2 py-1 text-[10.5px] text-muted">
                已归档
              </span>
            ) : null}
          </div>
          <MarkdownMath>{question.stem}</MarkdownMath>
        </article>

        <button
          type="button"
          onClick={() => setShowAnswer((value) => !value)}
          className={
            showAnswer
              ? "btn btn-outline btn-block btn-sm"
              : "btn btn-soft btn-block"
          }
        >
          {showAnswer ? "收起答案与解析" : "查看答案与解析（默认隐藏）"}
        </button>

        {showAnswer ? (
          <>
            {question.myAnswer ? (
              <section className="rounded-[20px] border border-clay/20 bg-clay-soft/60 p-4">
                <p className="mb-1.5 text-[11.5px] font-semibold text-clay">
                  我当时的答案
                </p>
                <MarkdownMath>{question.myAnswer}</MarkdownMath>
              </section>
            ) : null}

            <section className="card p-4">
              <p className="mb-1.5 text-[11.5px] font-semibold text-jade">
                正确答案
              </p>
              {question.answer ? (
                <MarkdownMath>{question.answer}</MarkdownMath>
              ) : (
                <p className="text-[13px] text-muted">
                  还没有答案，可以点下方“重新解答”让 AI 生成。
                </p>
              )}
            </section>

            <section className="card p-4">
              <p className="mb-1.5 text-[11.5px] font-semibold text-ink-soft">
                解析
              </p>
              {question.analysis ? (
                <MarkdownMath>{question.analysis}</MarkdownMath>
              ) : (
                <p className="text-[13px] text-muted">暂无解析。</p>
              )}
            </section>

            {question.errorReason ? (
              <section className="card p-4">
                <p className="mb-1.5 text-[11.5px] font-semibold text-amber">
                  错因
                </p>
                <p className="text-[13.5px] leading-relaxed text-ink-soft">
                  {question.errorReason}
                </p>
              </section>
            ) : null}
          </>
        ) : null}

        <div className="flex gap-2 pb-2 pt-1">
          <Link
            href={`/review/session?questionId=${question.id}`}
            className="btn btn-primary flex-1"
          >
            <Play size={16} />
            立即复习
          </Link>
          <button
            type="button"
            onClick={resovle}
            disabled={solving}
            className="btn btn-soft flex-1"
          >
            {solving ? (
              <Loader2 size={16} className="spinner" />
            ) : (
              <Sparkles size={16} />
            )}
            {solving ? "生成中…" : "重新解答"}
          </button>
        </div>

        <Link
          href="/questions"
          className="flex items-center justify-center gap-1 pb-2 text-[12px] text-muted"
        >
          返回错题本 <ChevronRight size={14} />
        </Link>
      </div>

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
            src={question.imageData ?? ""}
            alt="题目原图"
            className="max-h-full max-w-full object-contain"
          />
        </div>
        </Portal>
      ) : null}

      {figureCropping && question.imageData ? (
        <ImageCropper
          src={question.imageData}
          onCancel={() => setFigureCropping(false)}
          onDone={(dataUrl) => {
            setFigureCropping(false);
            void setFigure(dataUrl);
          }}
        />
      ) : null}

      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} title="更多操作">
        <div className="space-y-2">
          <button
            type="button"
            onClick={toggleArchive}
            className="flex w-full items-center gap-3 rounded-xl bg-paper-deep px-4 py-3.5 text-left text-[14px] text-ink-soft"
          >
            {question.status === "active" ? (
              <Archive size={17} />
            ) : (
              <ArchiveRestore size={17} />
            )}
            {question.status === "active" ? "归档这道题" : "取消归档"}
          </button>
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setConfirmDelete(true);
            }}
            className="flex w-full items-center gap-3 rounded-xl bg-clay-soft px-4 py-3.5 text-left text-[14px] text-clay"
          >
            <Trash2 size={17} />
            删除这道题
          </button>
        </div>
      </Sheet>

      <Sheet
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="确认删除"
      >
        <p className="text-[13px] leading-relaxed text-muted">
          删除后题目、标签关联和复习记录都会一并移除，无法恢复。
        </p>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setConfirmDelete(false)}
            className="btn btn-outline flex-1"
          >
            取消
          </button>
          <button
            type="button"
            onClick={remove}
            disabled={deleting}
            className="btn btn-clay flex-1"
          >
            {deleting ? <Loader2 size={16} className="spinner" /> : <Trash2 size={16} />}
            {deleting ? "删除中…" : "删除"}
          </button>
        </div>
      </Sheet>
    </div>
  );
}
