"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Camera,
  Check,
  ChevronDown,
  Crop,
  ImagePlus,
  Loader2,
  PenLine,
  Plus,
  RotateCcw,
  ScanLine,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import clsx from "clsx";
import { SUBJECTS } from "@/lib/constants";
import { compressImageFile } from "@/lib/client-image";
import { recognizeQuestions } from "@/lib/ai";
import { listTagsLocal, saveQuestions } from "@/lib/local-repo";
import type { CaptureDraft, DuplicateMatch } from "@/lib/types";
import PageHeader from "./PageHeader";
import ImageCropper from "./ImageCropper";
import Sheet from "./Sheet";
import Stars from "./Stars";

type Photo = { id: string; src: string };

type EditableDraft = CaptureDraft & {
  tagsText: string;
  expanded: boolean;
};

const TIPS = [
  "正在定位题干区域…",
  "正在拆分子问题…",
  "正在推导答案与解析…",
  "正在匹配知识点标签…",
];

function uid(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);
}

function parseTags(text: string): string[] {
  const seen = new Set<string>();
  return text
    .split(/[,，、\s]+/)
    .map((tag) => tag.trim().replace(/^#+/, ""))
    .filter((tag) => {
      if (!tag || seen.has(tag)) return false;
      seen.add(tag);
      return true;
    })
    .slice(0, 6);
}

export default function CaptureWizard() {
  const router = useRouter();
  const cameraRef = useRef<HTMLInputElement>(null);
  const albumRef = useRef<HTMLInputElement>(null);

  const [photos, setPhotos] = useState<Photo[]>([]);
  const [note, setNote] = useState("");
  const [stage, setStage] = useState<"select" | "processing" | "review">(
    "select",
  );
  const [compressing, setCompressing] = useState(false);
  const [error, setError] = useState("");
  const [cropping, setCropping] = useState<Photo | null>(null);
  const [mode, setMode] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<EditableDraft[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const [tipIndex, setTipIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [duplicates, setDuplicates] = useState<DuplicateMatch[] | null>(null);

  useEffect(() => {
    if (stage !== "processing") return;
    const startedAt = Date.now();
    const elapsedTimer = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    const tipTimer = setInterval(() => {
      setTipIndex((value) => (value + 1) % TIPS.length);
    }, 2400);
    return () => {
      clearInterval(elapsedTimer);
      clearInterval(tipTimer);
    };
  }, [stage]);

  const addFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const remaining = 4 - photos.length;
    if (remaining <= 0) {
      setError("一次最多上传 4 张图片");
      return;
    }
    const list = Array.from(files).slice(0, remaining);
    setCompressing(true);
    setError("");
    for (const file of list) {
      try {
        const src = await compressImageFile(file);
        setPhotos((prev) =>
          prev.length >= 4 ? prev : [...prev, { id: uid(), src }],
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : "图片处理失败");
      }
    }
    setCompressing(false);
  };

  const submit = async () => {
    if (photos.length === 0) return;
    setError("");
    setStage("processing");
    setElapsed(0);
    setTipIndex(0);

    let wakeLock: { release: () => Promise<void> } | null = null;
    try {
      const api = (
        navigator as Navigator & {
          wakeLock?: {
            request: (type: string) => Promise<{ release: () => Promise<void> }>;
          };
        }
      ).wakeLock;
      wakeLock = (await api?.request("screen")) ?? null;
    } catch {
      // 不支持 Wake Lock 时忽略
    }

    try {
      const tags = await listTagsLocal();
      const vocabulary = tags
        .slice(0, 80)
        .map((tag) => ({ name: tag.name, subject: tag.subject }));
      const { drafts: list, mode: aiModeKind } = await recognizeQuestions(
        photos.map((photo) => photo.src),
        note,
        vocabulary,
      );
      setDrafts(
        list.map((draft) => ({
          ...draft,
          imageData:
            photos[draft.imageIndex]?.src ?? photos[0]?.src ?? null,
          tagsText: (draft.tags ?? []).join("，"),
          expanded: false,
        })),
      );
      setMode(aiModeKind);
      setStage("review");
    } catch (err) {
      setError(err instanceof Error ? err.message : "识别失败，请重试");
      setStage("select");
    } finally {
      try {
        await wakeLock?.release();
      } catch {
        // 忽略
      }
    }
  };

  const updateDraft = (index: number, patch: Partial<EditableDraft>) => {
    setDrafts((prev) =>
      prev.map((draft, i) => (i === index ? { ...draft, ...patch } : draft)),
    );
  };

  const saveDrafts = async (allowDuplicates: boolean) => {
    if (drafts.length === 0) return;
    setSaving(true);
    setError("");
    try {
      const result = await saveQuestions(
        drafts.map((draft) => ({
          subject: draft.subject,
          stem: draft.stem,
          answer: draft.answer,
          analysis: draft.analysis,
          myAnswer: draft.myAnswer,
          errorReason: draft.errorReason,
          difficulty: draft.difficulty,
          tags: parseTags(draft.tagsText),
          imageData: draft.imageData ?? null,
          figureData: null,
        })),
        allowDuplicates,
      );
      if (result.duplicates.length > 0) {
        setDuplicates(result.duplicates);
        setSaving(false);
        return;
      }
      router.push("/questions");
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存失败");
      setSaving(false);
    }
  };

  const resetSession = () => {
    setStage("select");
    setDrafts([]);
    setMode(null);
    setDuplicates(null);
    setError("");
  };

  if (stage === "processing") {
    return (
      <div className="animate-in">
        <PageHeader title="AI 识题中" subtitle="识别完成后会显示确认页" />
        <div className="px-5 pt-6">
          <div className="card relative overflow-hidden p-6">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-jade-soft to-transparent" />
            <div className="relative flex flex-col items-center text-center">
              <div className="relative flex h-20 w-20 items-center justify-center rounded-[24px] bg-jade-soft text-jade">
                <ScanLine size={34} strokeWidth={1.7} />
                <span className="absolute -inset-2 rounded-[30px] border border-jade/20" />
              </div>
              <h2 className="mt-4 text-[16px] font-semibold text-ink">
                {TIPS[tipIndex]}
              </h2>
              <p className="mt-1.5 text-[12px] text-muted">
                已等待 {elapsed} 秒 · 通常需要 10–40 秒
              </p>
              <div className="mt-4 flex items-center gap-1.5">
                {[0, 1, 2].map((dot) => (
                  <span
                    key={dot}
                    className="h-1.5 w-1.5 animate-pulse rounded-full bg-jade"
                    style={{ animationDelay: `${dot * 180}ms` }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-4 gap-2">
            {photos.map((photo) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={photo.id}
                src={photo.src}
                alt="上传的题目"
                className="aspect-square w-full rounded-xl border border-line object-cover opacity-80"
              />
            ))}
          </div>

          <p className="mt-4 text-center text-[11px] leading-relaxed text-muted">
            请保持此页面打开、屏幕常亮。
            <br />
            锁屏或切到后台可能会中断请求，需要重新识别。
          </p>

          <button
            type="button"
            onClick={() => setStage("select")}
            className="btn btn-outline btn-block btn-sm mt-4"
          >
            返回（中断识别）
          </button>
        </div>
      </div>
    );
  }

  if (stage === "review") {
    return (
      <div className="animate-in">
        <PageHeader
          title="确认识别结果"
          subtitle={`识别到 ${drafts.length} 道题，检查后保存`}
          right={
            <button
              type="button"
              onClick={resetSession}
              className="btn btn-ghost btn-sm text-muted"
            >
              重新识别
            </button>
          }
        />

        <div className="space-y-3 px-5">
          {mode === "mock" ? (
            <div className="flex items-start gap-2 rounded-xl bg-amber-soft px-3.5 py-3 text-[11.5px] leading-relaxed text-amber">
              <Sparkles size={15} className="mt-0.5 shrink-0" />
              <p>
                还没有配置 API Key，下面是可编辑的示例题。到“设置 → AI 识题”
                填入 DeepSeek Key 后即可真实识别。
              </p>
            </div>
          ) : null}

          {drafts.map((draft, index) => (
            <article key={index} className="card p-4">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ink text-[11px] font-semibold text-white">
                  {index + 1}
                </span>
                <select
                  value={draft.subject}
                  onChange={(event) =>
                    updateDraft(index, { subject: event.target.value })
                  }
                  className="rounded-lg border border-line bg-white px-2 py-1 text-[12px] text-ink-soft"
                >
                  {Array.from(new Set([...SUBJECTS, draft.subject])).map(
                    (subject) => (
                      <option key={subject} value={subject}>
                        {subject}
                      </option>
                    ),
                  )}
                </select>
                <Stars value={draft.difficulty} />
                <button
                  type="button"
                  onClick={() =>
                    setDrafts((prev) => prev.filter((_, i) => i !== index))
                  }
                  className="ml-auto flex h-7 w-7 items-center justify-center rounded-full text-muted"
                  aria-label="删除这道题"
                >
                  <Trash2 size={15} />
                </button>
              </div>

              <div className="mt-3 flex gap-3">
                <textarea
                  value={draft.stem}
                  onChange={(event) =>
                    updateDraft(index, { stem: event.target.value })
                  }
                  rows={4}
                  className="input min-w-0 flex-1 resize-y text-[14px] leading-relaxed"
                />
                {draft.imageData ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={draft.imageData}
                    alt="原题图片"
                    className="h-16 w-16 shrink-0 rounded-xl border border-line object-cover"
                  />
                ) : null}
              </div>

              <div className="mt-2.5">
                <input
                  value={draft.tagsText}
                  onChange={(event) =>
                    updateDraft(index, { tagsText: event.target.value })
                  }
                  placeholder="知识点标签，用逗号分隔"
                  className="input py-2 text-[13px]"
                />
              </div>

              <button
                type="button"
                onClick={() =>
                  updateDraft(index, { expanded: !draft.expanded })
                }
                className="mt-2.5 flex w-full items-center justify-center gap-1 rounded-lg bg-paper-deep py-2 text-[11.5px] text-muted"
              >
                {draft.expanded ? "收起答案与解析" : "展开答案与解析"}
                <ChevronDown
                  size={14}
                  className={clsx("transition", draft.expanded && "rotate-180")}
                />
              </button>

              {draft.expanded ? (
                <div className="mt-2.5 space-y-2.5">
                  <div>
                    <p className="label">正确答案</p>
                    <textarea
                      value={draft.answer}
                      onChange={(event) =>
                        updateDraft(index, { answer: event.target.value })
                      }
                      rows={3}
                      className="input resize-y text-[13px] leading-relaxed"
                    />
                  </div>
                  <div>
                    <p className="label">解析</p>
                    <textarea
                      value={draft.analysis}
                      onChange={(event) =>
                        updateDraft(index, { analysis: event.target.value })
                      }
                      rows={5}
                      className="input resize-y text-[13px] leading-relaxed"
                    />
                  </div>
                  <div>
                    <p className="label">我的错答 / 错因</p>
                    <div className="grid grid-cols-2 gap-2">
                      <textarea
                        value={draft.myAnswer}
                        onChange={(event) =>
                          updateDraft(index, { myAnswer: event.target.value })
                        }
                        rows={2}
                        placeholder="我的答案"
                        className="input resize-y text-[13px]"
                      />
                      <textarea
                        value={draft.errorReason}
                        onChange={(event) =>
                          updateDraft(index, {
                            errorReason: event.target.value,
                          })
                        }
                        rows={2}
                        placeholder="错因"
                        className="input resize-y text-[13px]"
                      />
                    </div>
                  </div>
                  <div>
                    <p className="label">难度</p>
                    <div className="flex gap-1.5">
                      {[1, 2, 3, 4, 5].map((level) => (
                        <button
                          key={level}
                          type="button"
                          onClick={() =>
                            updateDraft(index, { difficulty: level })
                          }
                          className={clsx(
                            "chip flex-1 justify-center",
                            draft.difficulty === level && "chip-active",
                          )}
                        >
                          {level} 星
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-2 flex items-center gap-1.5 text-[10.5px] text-muted">
                  <Check size={12} className="text-jade" />
                  已生成答案、解析与错因，可展开修改
                </div>
              )}
            </article>
          ))}

          {error ? (
            <div className="rounded-xl bg-clay-soft px-3.5 py-3 text-[12px] text-clay">
              {error}
            </div>
          ) : null}

          <div className="sticky bottom-[84px] z-20 pb-2">
            <button
              type="button"
              onClick={() => saveDrafts(false)}
              disabled={saving || drafts.length === 0}
              className="btn btn-primary btn-block shadow-[0_14px_30px_-14px_rgba(47,107,95,0.9)]"
            >
              {saving ? (
                <Loader2 size={17} className="spinner" />
              ) : (
                <Check size={17} />
              )}
              {saving ? "保存中…" : `保存 ${drafts.length} 道题到错题本`}
            </button>
          </div>
        </div>

        <Sheet
          open={duplicates !== null}
          onClose={() => setDuplicates(null)}
          title="发现疑似重复"
        >
          <p className="text-[13px] leading-relaxed text-muted">
            这些题目和错题本里已有的题目很像，仍然保存吗？
          </p>
          <div className="mt-3 space-y-2">
            {(duplicates ?? []).map((item) => (
              <div
                key={item.existing.id}
                className="rounded-xl bg-paper-deep p-3"
              >
                <div className="mb-1 flex items-center gap-2 text-[10.5px] text-muted">
                  <span className="font-semibold text-ink-soft">
                    第 {item.index + 1} 题
                  </span>
                  相似度 {Math.round(item.score * 100)}%
                </div>
                <p className="line-clamp-2 text-[12px] leading-relaxed text-ink-soft">
                  {item.existing.stem}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => setDuplicates(null)}
              className="btn btn-outline flex-1"
            >
              返回检查
            </button>
            <button
              type="button"
              onClick={() => {
                setDuplicates(null);
                void saveDrafts(true);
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

  return (
    <div className="animate-in">
      <PageHeader
        title="拍题"
        subtitle="拍照识题 · AI 拆题解答"
        right={
          <Link
            href="/questions/new"
            className="btn btn-ghost btn-sm gap-1 text-muted"
          >
            <PenLine size={14} />
            手动
          </Link>
        }
      />

      <div className="px-5">
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(event) => {
            void addFiles(event.target.files);
            event.target.value = "";
          }}
        />
        <input
          ref={albumRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(event) => {
            void addFiles(event.target.files);
            event.target.value = "";
          }}
        />

        <div className="relative overflow-hidden rounded-[26px] border border-dashed border-line-strong bg-card px-5 py-8 text-center">
          <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-jade-soft/70" />
          <div className="relative">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[22px] bg-jade text-white shadow-[0_12px_28px_-14px_rgba(47,107,95,0.9)]">
              <Camera size={28} strokeWidth={1.8} />
            </div>
            <h2 className="mt-3.5 text-[16px] font-semibold text-ink">
              拍下题干，交给 AI
            </h2>
            <p className="mx-auto mt-1.5 max-w-[250px] text-[12px] leading-relaxed text-muted">
              自动拆题、给答案、写解析、打标签。一次最多 4 张，支持多题。
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => cameraRef.current?.click()}
                className="btn btn-primary btn-sm"
              >
                <Camera size={15} />
                拍照
              </button>
              <button
                type="button"
                onClick={() => albumRef.current?.click()}
                className="btn btn-outline btn-sm"
              >
                <ImagePlus size={15} />
                从相册选择
              </button>
            </div>
          </div>
        </div>

        {compressing ? (
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-jade-soft px-3.5 py-2.5 text-[12px] text-jade">
            <Loader2 size={14} className="spinner" />
            正在压缩图片…
          </div>
        ) : null}

        {photos.length > 0 ? (
          <div className="mt-4">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-semibold text-ink-soft">
                已选 {photos.length} / 4 张
              </p>
              <button
                type="button"
                onClick={() => setPhotos([])}
                className="text-[11.5px] text-muted"
              >
                全部清空
              </button>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2.5 md:grid-cols-4">
              {photos.map((photo, index) => (
                <div
                  key={photo.id}
                  className="relative overflow-hidden rounded-2xl border border-line bg-paper-deep"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.src}
                    alt={`第 ${index + 1} 张`}
                    className="aspect-[4/3] w-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/60 to-transparent px-2 pb-1.5 pt-5">
                    <span className="text-[10px] text-white/85">
                      第 {index + 1} 张
                    </span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setCropping(photo)}
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-black/40 text-white"
                        aria-label="裁剪"
                      >
                        <Crop size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPhotos((prev) =>
                            prev.filter((item) => item.id !== photo.id),
                          )
                        }
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-black/40 text-white"
                        aria-label="删除"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {photos.length < 4 ? (
                <button
                  type="button"
                  onClick={() => albumRef.current?.click()}
                  className="flex aspect-[4/3] items-center justify-center rounded-2xl border border-dashed border-line-strong bg-card text-muted"
                >
                  <Plus size={22} />
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        <div className="mt-4">
          <p className="label">补充说明（可选）</p>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={2}
            placeholder="例如：只识别第 2、3 小问；这是老师补充的变式题…"
            className="input resize-none text-[13px]"
          />
        </div>

        {error ? (
          <div className="mt-3 flex items-start gap-2 rounded-xl bg-clay-soft px-3.5 py-3 text-[12px] leading-relaxed text-clay">
            <X size={15} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="mt-4 pb-2">
          <button
            type="button"
            onClick={submit}
            disabled={photos.length === 0 || compressing}
            className="btn btn-primary btn-block py-4"
          >
            <Sparkles size={17} />
            开始识别（{photos.length} 张）
          </button>
          <p className="mt-2 text-center text-[10.5px] text-muted">
            图片和识别结果只保存在这台设备上，识别时会发送给 DeepSeek
          </p>
        </div>
      </div>

      {cropping ? (
        <ImageCropper
          src={cropping.src}
          onCancel={() => setCropping(null)}
          onDone={(dataUrl) => {
            setPhotos((prev) =>
              prev.map((photo) =>
                photo.id === cropping.id ? { ...photo, src: dataUrl } : photo,
              ),
            );
            setCropping(null);
          }}
        />
      ) : null}
    </div>
  );
}
