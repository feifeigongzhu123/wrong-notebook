"use client";

import { useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Database,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  Wifi,
  X,
} from "lucide-react";
import clsx from "clsx";
import { APP_AUTHOR, APP_REPO, APP_VERSION } from "@/lib/app-info";
import type { AIMeta } from "@/lib/ai";
import {
  aiMeta,
  clearLocalAIKey,
  saveLocalAIConfig,
  testConnection,
} from "@/lib/ai";
import {
  clearKnowledgeData,
  exportBackup,
  importBackup,
} from "@/lib/local-repo";
import Sheet from "./Sheet";

function formatBytes(value: number): string {
  if (!value) return "0 MB";
  const mb = value / 1024 / 1024;
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
  return `${mb.toFixed(1)} MB`;
}

export default function SettingsPanel({
  initialAi,
  counts,
  storage,
  onDataChanged,
}: {
  initialAi: AIMeta;
  counts: { questions: number; tags: number; logs: number };
  storage: { usage: number; quota: number } | null;
  onDataChanged: () => Promise<void> | void;
}) {
  const [ai, setAi] = useState(initialAi);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [keyInput, setKeyInput] = useState("");
  const [baseUrlInput, setBaseUrlInput] = useState(initialAi.baseUrl);
  const [modelInput, setModelInput] = useState(initialAi.model);
  const [showKey, setShowKey] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [confirmClearKey, setConfirmClearKey] = useState(false);
  const [configNotice, setConfigNotice] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const importRef = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<{
    name: string;
    text: string;
  } | null>(null);
  const [importing, setImporting] = useState(false);
  const [confirmClearData, setConfirmClearData] = useState(false);
  const [clearingData, setClearingData] = useState(false);
  const [dataNotice, setDataNotice] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const openEditor = () => {
    setKeyInput("");
    setBaseUrlInput(ai.baseUrl);
    setModelInput(ai.model);
    setShowKey(false);
    setConfigNotice(null);
    setConfirmClearKey(false);
    setEditorOpen((value) => !value);
  };

  const saveConfig = async () => {
    setSavingConfig(true);
    setConfigNotice(null);
    try {
      const payload: Record<string, string> = {
        baseUrl: baseUrlInput.trim(),
        model: modelInput.trim(),
      };
      if (keyInput.trim()) payload.apiKey = keyInput.trim();
      await saveLocalAIConfig(payload);
      setAi(await aiMeta());
      setKeyInput("");
      setEditorOpen(false);
      setTestResult(null);
      setConfigNotice({
        ok: true,
        message: payload.apiKey
          ? "已保存 API Key，立即生效。建议点“测试连接”验证。"
          : "配置已保存，立即生效。",
      });
    } catch (error) {
      setConfigNotice({
        ok: false,
        message: error instanceof Error ? error.message : "保存失败",
      });
    } finally {
      setSavingConfig(false);
    }
  };

  const clearKey = async () => {
    setSavingConfig(true);
    setConfigNotice(null);
    try {
      await clearLocalAIKey();
      setAi(await aiMeta());
      setConfirmClearKey(false);
      setEditorOpen(false);
      setTestResult(null);
      setConfigNotice({ ok: true, message: "已清除 Key，回到演示模式。" });
    } catch (error) {
      setConfigNotice({
        ok: false,
        message: error instanceof Error ? error.message : "清除失败",
      });
    } finally {
      setSavingConfig(false);
    }
  };

  const test = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const data = await testConnection();
      setTestResult({
        ok: true,
        message:
          data.mode === "mock"
            ? "还没有配置 API Key，当前是演示模式。"
            : `连接正常，耗时 ${data.latencyMs} ms`,
      });
    } catch (error) {
      setTestResult({
        ok: false,
        message: error instanceof Error ? error.message : "测试失败",
      });
    } finally {
      setTesting(false);
    }
  };

  const exportData = async () => {
    setDataNotice(null);
    try {
      const text = await exportBackup();
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      const blob = new Blob([text], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `cuotiben-${stamp}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setDataNotice({ ok: true, message: "备份文件已生成。" });
    } catch (error) {
      setDataNotice({
        ok: false,
        message: error instanceof Error ? error.message : "导出失败",
      });
    }
  };

  const pickImport = async (file: File | null) => {
    if (!file) return;
    try {
      const text = await file.text();
      setPendingImport({ name: file.name, text });
    } catch {
      setDataNotice({ ok: false, message: "无法读取这个文件" });
    }
  };

  const confirmImport = async () => {
    if (!pendingImport) return;
    setImporting(true);
    try {
      const result = await importBackup(pendingImport.text);
      setPendingImport(null);
      await onDataChanged();
      setDataNotice({
        ok: true,
        message: `已导入 ${result.questions} 道题、${result.reviewLogs} 条复习记录。`,
      });
    } catch (error) {
      setDataNotice({
        ok: false,
        message: error instanceof Error ? error.message : "导入失败",
      });
    } finally {
      setImporting(false);
    }
  };

  const doClearData = async () => {
    setClearingData(true);
    try {
      await clearKnowledgeData();
      setConfirmClearData(false);
      await onDataChanged();
      setDataNotice({ ok: true, message: "错题数据已清空，AI 配置保留。" });
    } catch (error) {
      setDataNotice({
        ok: false,
        message: error instanceof Error ? error.message : "清空失败",
      });
    } finally {
      setClearingData(false);
    }
  };

  return (
    <div className="space-y-3 px-5">
      <section className="card p-4">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-jade-soft text-jade">
            <Sparkles size={17} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="text-[13.5px] font-semibold text-ink">AI 识题</p>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                  ai.mode === "live"
                    ? "bg-jade-soft text-jade"
                    : "bg-amber-soft text-amber"
                }`}
              >
                {ai.mode === "live" ? "已连接" : "演示模式"}
              </span>
            </div>
            <p className="mt-0.5 truncate text-[11px] text-muted">
              {ai.model} · {ai.baseUrl.replace(/^https?:\/\//, "")}
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-1 text-[11px] text-muted">
              <span>API Key：</span>
              {ai.hasKey ? (
                <>
                  <span className="text-ink-soft">
                    已配置 · ••••{ai.keyHint ?? ""}
                  </span>
                  <span className="rounded bg-paper-deep px-1.5 py-0.5 text-[9.5px] text-muted">
                    本机
                  </span>
                </>
              ) : (
                <span>未配置</span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={openEditor}
            className={clsx(
              "flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[11px] font-medium",
              editorOpen
                ? "border-jade bg-jade-soft text-jade"
                : "border-line bg-card text-ink-soft",
            )}
          >
            <KeyRound size={12} />
            配置
            <ChevronDown
              size={12}
              className={clsx("transition", editorOpen && "rotate-180")}
            />
          </button>
        </div>

        {editorOpen ? (
          <div className="mt-3 space-y-3 rounded-xl bg-paper-deep p-3">
            <div>
              <p className="label">DeepSeek API Key</p>
              <div className="relative">
                <input
                  type={showKey ? "text" : "password"}
                  value={keyInput}
                  onChange={(event) => setKeyInput(event.target.value)}
                  placeholder={ai.hasKey ? "留空则保持不变" : "sk-..."}
                  autoComplete="off"
                  spellCheck={false}
                  className="input pr-10 text-[13px]"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((value) => !value)}
                  className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted"
                  aria-label={showKey ? "隐藏 Key" : "显示 Key"}
                >
                  {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <div>
                <p className="label">Base URL</p>
                <input
                  value={baseUrlInput}
                  onChange={(event) => setBaseUrlInput(event.target.value)}
                  placeholder="https://api.deepseek.com"
                  className="input text-[12px]"
                />
              </div>
              <div>
                <p className="label">模型</p>
                <input
                  value={modelInput}
                  onChange={(event) => setModelInput(event.target.value)}
                  placeholder="deepseek-flash"
                  className="input text-[12px]"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={saveConfig}
                disabled={savingConfig}
                className="btn btn-primary btn-sm flex-1"
              >
                {savingConfig ? (
                  <Loader2 size={14} className="spinner" />
                ) : (
                  <Check size={14} />
                )}
                {savingConfig ? "保存中…" : "保存配置"}
              </button>
              {ai.hasKey ? (
                <button
                  type="button"
                  onClick={() => setConfirmClearKey(true)}
                  className="btn btn-outline btn-sm"
                >
                  清除 Key
                </button>
              ) : null}
            </div>

            {confirmClearKey ? (
              <div className="rounded-lg border border-clay/20 bg-clay-soft px-3 py-2.5">
                <p className="text-[11.5px] text-clay">
                  清除后回到演示模式，确定吗？
                </p>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmClearKey(false)}
                    className="btn btn-outline btn-sm flex-1"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={clearKey}
                    disabled={savingConfig}
                    className="btn btn-clay btn-sm flex-1"
                  >
                    确认清除
                  </button>
                </div>
              </div>
            ) : null}

            <p className="text-[10px] leading-relaxed text-muted">
              Key 只保存在当前设备的浏览器中，不会上传到任何服务器（识别时随请求发给
              DeepSeek）。共用设备请谨慎保存。
            </p>
          </div>
        ) : null}

        {configNotice ? (
          <div
            className={clsx(
              "mt-2 rounded-xl px-3 py-2.5 text-[11.5px] leading-relaxed",
              configNotice.ok
                ? "bg-jade-soft text-jade"
                : "bg-clay-soft text-clay",
            )}
          >
            {configNotice.message}
          </div>
        ) : null}

        <button
          type="button"
          onClick={test}
          disabled={testing}
          className="btn btn-outline btn-block btn-sm mt-3"
        >
          {testing ? <Loader2 size={14} className="spinner" /> : <Wifi size={14} />}
          {testing ? "测试中…" : "测试连接"}
        </button>

        {testResult ? (
          <div
            className={`mt-2 flex items-start gap-2 rounded-xl px-3 py-2.5 text-[11.5px] leading-relaxed ${
              testResult.ok
                ? "bg-jade-soft text-jade"
                : "bg-clay-soft text-clay"
            }`}
          >
            {testResult.ok ? (
              <Check size={14} className="mt-0.5 shrink-0" />
            ) : (
              <X size={14} className="mt-0.5 shrink-0" />
            )}
            {testResult.message}
          </div>
        ) : null}
      </section>

      <section className="card p-4">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-paper-deep text-ink-soft">
            <Database size={15} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-ink">本机数据</p>
            <p className="text-[10.5px] text-muted">
              {counts.questions} 道题 · {counts.tags} 个标签 · {counts.logs} 条复习记录
            </p>
          </div>
        </div>

        {storage ? (
          <div className="mt-3 rounded-xl bg-paper-deep px-3 py-2">
            <div className="flex items-center justify-between text-[10.5px] text-muted">
              <span>已用 {formatBytes(storage.usage)}</span>
              <span>可用约 {formatBytes(storage.quota)}</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white">
              <div
                className="h-full rounded-full bg-jade/70"
                style={{
                  width: `${storage.quota ? Math.min(100, (storage.usage / storage.quota) * 100) : 0}%`,
                }}
              />
            </div>
          </div>
        ) : null}

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={exportData}
            className="btn btn-outline btn-sm"
          >
            <Download size={14} />
            导出备份
          </button>
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="btn btn-outline btn-sm"
          >
            <Upload size={14} />
            导入备份
          </button>
        </div>
        <input
          ref={importRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(event) => {
            void pickImport(event.target.files?.[0] ?? null);
            event.target.value = "";
          }}
        />
        <button
          type="button"
          onClick={() => setConfirmClearData(true)}
          className="btn btn-ghost btn-block btn-sm mt-2 text-clay"
        >
          <Trash2 size={14} />
          清空错题数据
        </button>

        <p className="mt-2 text-[10.5px] leading-relaxed text-muted">
          数据保存在当前设备的浏览器里；换设备请用“导出备份 → 导入备份”。建议定期导出，防止清理浏览器或系统回收存储导致丢失。
        </p>

        {dataNotice ? (
          <div
            className={clsx(
              "mt-2 rounded-xl px-3 py-2.5 text-[11.5px] leading-relaxed",
              dataNotice.ok
                ? "bg-jade-soft text-jade"
                : "bg-clay-soft text-clay",
            )}
          >
            {dataNotice.message}
          </div>
        ) : null}
      </section>

      <section className="card p-4">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-paper-deep text-ink-soft">
            <Smartphone size={15} />
          </span>
          <div>
            <p className="text-[13px] font-semibold text-ink">添加到主屏幕</p>
            <p className="text-[10.5px] text-muted">
              像 App 一样全屏使用，数据更不容易被清理
            </p>
          </div>
        </div>
        <div className="mt-3 grid gap-2 md:grid-cols-2">
          <div className="rounded-xl bg-paper-deep px-3 py-2.5">
            <p className="text-[11.5px] font-semibold text-ink-soft">
              iPhone / iPad
            </p>
            <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
              Safari 打开本页 → 底部“分享” → “添加到主屏幕”
            </p>
          </div>
          <div className="rounded-xl bg-paper-deep px-3 py-2.5">
            <p className="text-[11.5px] font-semibold text-ink-soft">Android</p>
            <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
              Chrome 右上角 ⋮ → “添加到主屏幕”或“安装应用”
            </p>
          </div>
        </div>
      </section>

      <section className="card p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[13px] font-semibold text-ink">关于</p>
            <p className="mt-0.5 text-[10.5px] text-muted">
              错题本 v{APP_VERSION}
            </p>
          </div>
          <span className="rounded-full bg-paper-deep px-2 py-1 text-[10px] text-muted">
            本地优先
          </span>
        </div>
        <div className="mt-3 space-y-1.5 text-[11.5px] text-ink-soft">
          <p>
            作者：<span className="font-medium">{APP_AUTHOR}</span>
          </p>
          <p>
            GitHub：
            <a
              href={APP_REPO}
              target="_blank"
              rel="noreferrer"
              className="text-jade underline underline-offset-2"
            >
              feifeigongzhu123/wrong-notebook
            </a>
          </p>
          <p className="leading-relaxed text-muted">
            题目、图片和复习记录都保存在当前设备，不经过服务器；换设备请用导出/导入备份。
          </p>
        </div>
      </section>

      <p className="pb-3 pt-1 text-center text-[10px] text-muted">
        错题本 v{APP_VERSION} · {APP_AUTHOR}
      </p>

      <Sheet
        open={pendingImport !== null}
        onClose={() => setPendingImport(null)}
        title="导入备份"
      >
        <p className="text-[13px] leading-relaxed text-muted">
          将用备份文件
          {pendingImport ? `「${pendingImport.name}」` : ""}
          覆盖当前设备上的全部错题和复习记录。AI 配置不会改变。
        </p>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setPendingImport(null)}
            className="btn btn-outline flex-1"
          >
            取消
          </button>
          <button
            type="button"
            onClick={confirmImport}
            disabled={importing}
            className="btn btn-primary flex-1"
          >
            {importing ? (
              <Loader2 size={16} className="spinner" />
            ) : (
              <Upload size={16} />
            )}
            {importing ? "导入中…" : "覆盖并导入"}
          </button>
        </div>
      </Sheet>

      <Sheet
        open={confirmClearData}
        onClose={() => setConfirmClearData(false)}
        title="清空错题数据"
      >
        <p className="text-[13px] leading-relaxed text-muted">
          会删除本设备上的全部题目和复习记录，无法恢复。建议先导出备份。
        </p>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setConfirmClearData(false)}
            className="btn btn-outline flex-1"
          >
            取消
          </button>
          <button
            type="button"
            onClick={doClearData}
            disabled={clearingData}
            className="btn btn-clay flex-1"
          >
            {clearingData ? (
              <Loader2 size={16} className="spinner" />
            ) : (
              <Trash2 size={16} />
            )}
            {clearingData ? "清空中…" : "确认清空"}
          </button>
        </div>
      </Sheet>
    </div>
  );
}
