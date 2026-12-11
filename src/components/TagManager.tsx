"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, Loader2, Merge, Search, Tag } from "lucide-react";
import { listTagsLocal, mergeTagsLocal, renameTagLocal } from "@/lib/local-repo";
import type { TagInfo } from "@/lib/types";
import Sheet from "./Sheet";

export default function TagManager({
  initialTags,
  onChanged,
}: {
  initialTags: TagInfo[];
  onChanged?: () => Promise<void> | void;
}) {
  const [tags, setTags] = useState(initialTags);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<TagInfo | null>(null);
  const [name, setName] = useState("");
  const [targetName, setTargetName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return tags;
    return tags.filter((tag) => tag.name.toLowerCase().includes(keyword));
  }, [tags, query]);

  const reload = async () => {
    const items = await listTagsLocal();
    setTags(items);
    await onChanged?.();
  };

  const openEdit = (tag: TagInfo) => {
    setSelected(tag);
    setName(tag.name);
    setTargetName("");
    setError("");
  };

  const rename = async () => {
    if (!selected) return;
    setBusy(true);
    setError("");
    try {
      await renameTagLocal(selected.name, name, selected.subject);
      await reload();
      setSelected(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "重命名失败");
    } finally {
      setBusy(false);
    }
  };

  const merge = async () => {
    if (!selected || !targetName) {
      setError("请选择要合并到的标签");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await mergeTagsLocal(selected.name, targetName, selected.subject);
      await reload();
      setSelected(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "合并失败");
    } finally {
      setBusy(false);
    }
  };

  const candidates = selected
    ? tags.filter(
        (tag) => tag.name !== selected.name && tag.subject === selected.subject,
      )
    : [];

  return (
    <>
      <div className="card p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-paper-deep text-ink-soft">
              <Tag size={15} />
            </span>
            <div>
              <p className="text-[13px] font-semibold text-ink">知识点标签</p>
              <p className="text-[10.5px] text-muted">
                AI 自动沉淀，同义标签可合并
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setOpen(true);
              setSelected(null);
              setQuery("");
            }}
            className="btn btn-ghost btn-sm text-jade"
          >
            管理
          </button>
        </div>

        {tags.length === 0 ? (
          <p className="mt-3 text-[12px] text-muted">
            识别题目后会自动生成标签。
          </p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {tags.slice(0, 18).map((tag) => (
              <span
                key={`${tag.subject}-${tag.name}`}
                className="rounded-full bg-paper-deep px-2.5 py-1 text-[11px] text-ink-soft"
              >
                {tag.name}
                <span className="ml-1 text-[9.5px] text-muted">
                  {tag.usageCount}
                </span>
              </span>
            ))}
            {tags.length > 18 ? (
              <button
                type="button"
                onClick={() => {
                  setOpen(true);
                  setSelected(null);
                }}
                className="rounded-full border border-dashed border-line-strong px-2.5 py-1 text-[11px] text-muted"
              >
                全部 {tags.length} 个
              </button>
            ) : null}
          </div>
        )}
      </div>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={selected ? "编辑标签" : "标签管理"}
      >
        {selected ? (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="flex items-center gap-1 text-[12px] text-muted"
            >
              <ArrowLeft size={14} />
              返回列表
            </button>

            <div className="rounded-xl bg-paper-deep px-3.5 py-3 text-[12px] text-ink-soft">
              {selected.subject} · {selected.usageCount} 道题在用
            </div>

            <div>
              <p className="label">重命名</p>
              <div className="flex gap-2">
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="input flex-1"
                />
                <button
                  type="button"
                  onClick={rename}
                  disabled={busy}
                  className="btn btn-primary btn-sm"
                >
                  {busy ? <Loader2 size={14} className="spinner" /> : "保存"}
                </button>
              </div>
            </div>

            <div className="divider" />

            <div>
              <p className="label">合并到同科目标签</p>
              {candidates.length === 0 ? (
                <p className="text-[12px] text-muted">没有可合并的标签</p>
              ) : (
                <>
                  <select
                    value={targetName}
                    onChange={(event) => setTargetName(event.target.value)}
                    className="input"
                  >
                    <option value="">选择目标标签…</option>
                    {candidates.map((tag) => (
                      <option
                        key={`${tag.subject}-${tag.name}`}
                        value={tag.name}
                      >
                        {tag.name}（{tag.usageCount} 道）
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={merge}
                    disabled={busy || !targetName}
                    className="btn btn-soft btn-block mt-2"
                  >
                    {busy ? (
                      <Loader2 size={15} className="spinner" />
                    ) : (
                      <Merge size={15} />
                    )}
                    合并并删除当前标签
                  </button>
                  <p className="mt-2 text-[10.5px] leading-relaxed text-muted">
                    合并后，题目会转到目标标签，当前标签被删除。
                  </p>
                </>
              )}
            </div>

            {error ? (
              <div className="rounded-xl bg-clay-soft px-3 py-2 text-[12px] text-clay">
                {error}
              </div>
            ) : null}
          </div>
        ) : (
          <div>
            <div className="relative">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜索标签"
                className="input pl-9"
              />
            </div>
            <div className="mt-3 max-h-[52vh] space-y-1 overflow-y-auto">
              {filtered.length === 0 ? (
                <p className="py-6 text-center text-[12px] text-muted">
                  没有标签
                </p>
              ) : (
                filtered.map((tag) => (
                  <button
                    key={`${tag.subject}-${tag.name}`}
                    type="button"
                    onClick={() => openEdit(tag)}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left transition active:bg-paper-deep"
                  >
                    <span className="min-w-0 flex-1 truncate text-[13px] text-ink">
                      {tag.name}
                    </span>
                    <span className="text-[10px] text-muted">
                      {tag.subject} · {tag.usageCount}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </Sheet>
    </>
  );
}
