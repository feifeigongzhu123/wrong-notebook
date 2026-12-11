import { normalizeSubject } from "./classify";
import { getDb } from "./local-db";
import { mockRecognizeDrafts, mockSolve } from "./mock";
import {
  recognizeSystemPrompt,
  recognizeUserText,
  solveSystemPrompt,
  solveUserText,
} from "./prompts";
import type { CaptureDraft } from "./types";

const KEY_API = "ai.apiKey";
const KEY_BASE_URL = "ai.baseUrl";
const KEY_MODEL = "ai.model";

const DEFAULT_BASE_URL = "https://api.deepseek.com";
const DEFAULT_MODEL = "deepseek-flash";
const DEFAULT_TIMEOUT = 120000;

export class AIError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "AIError";
    this.status = status;
  }
}

export type AIMeta = {
  mode: "mock" | "live";
  model: string;
  baseUrl: string;
  hasKey: boolean;
  keyHint: string | null;
  keySource: "db" | "none";
};

export type LocalAIConfig = {
  apiKey: string;
  baseUrl: string;
  model: string;
  timeout: number;
};

export async function loadLocalAIConfig(): Promise<LocalAIConfig> {
  const db = getDb();
  const rows = await db.settings
    .where("key")
    .anyOf([KEY_API, KEY_BASE_URL, KEY_MODEL])
    .toArray();
  const map = new Map(rows.map((row) => [row.key, row.value]));

  const apiKey = (map.get(KEY_API) ?? "").trim();
  const baseUrl =
    (map.get(KEY_BASE_URL) ?? "").trim() || DEFAULT_BASE_URL;
  const model = (map.get(KEY_MODEL) ?? "").trim() || DEFAULT_MODEL;

  return {
    apiKey,
    baseUrl: baseUrl.replace(/\/+$/, ""),
    model,
    timeout: DEFAULT_TIMEOUT,
  };
}

export async function saveLocalAIConfig(input: {
  apiKey?: string;
  baseUrl?: string;
  model?: string;
}): Promise<void> {
  const db = getDb();
  const writes: Promise<unknown>[] = [];

  if (input.apiKey !== undefined) {
    const trimmed = input.apiKey.trim();
    writes.push(
      trimmed
        ? db.settings.put({ key: KEY_API, value: trimmed })
        : db.settings.delete(KEY_API),
    );
  }
  if (input.baseUrl !== undefined) {
    const trimmed = input.baseUrl.trim();
    writes.push(
      trimmed
        ? db.settings.put({ key: KEY_BASE_URL, value: trimmed })
        : db.settings.delete(KEY_BASE_URL),
    );
  }
  if (input.model !== undefined) {
    const trimmed = input.model.trim();
    writes.push(
      trimmed
        ? db.settings.put({ key: KEY_MODEL, value: trimmed })
        : db.settings.delete(KEY_MODEL),
    );
  }

  await Promise.all(writes);
}

export async function clearLocalAIKey(): Promise<void> {
  await getDb().settings.delete(KEY_API);
}

export async function aiMeta(): Promise<AIMeta> {
  const config = await loadLocalAIConfig();
  return {
    mode: config.apiKey ? "live" : "mock",
    model: config.model,
    baseUrl: config.baseUrl,
    hasKey: Boolean(config.apiKey),
    keyHint: config.apiKey ? config.apiKey.slice(-4) : null,
    keySource: config.apiKey ? "db" : "none",
  };
}

type ContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

type ChatMessage = {
  role: "system" | "user";
  content: string | ContentPart[];
};

function extractJson(raw: string): Record<string, unknown> {
  let text = raw.trim();
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) text = fenced[1].trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new AIError("模型没有返回 JSON 结果");
  }
  const candidate = text.slice(start, end + 1);
  try {
    return JSON.parse(candidate) as Record<string, unknown>;
  } catch {
    const repaired = candidate.replace(/\\(?!["\\/bfnrtu])/g, "\\\\");
    try {
      return JSON.parse(repaired) as Record<string, unknown>;
    } catch {
      throw new AIError("模型返回的 JSON 无法解析");
    }
  }
}

async function callChat(
  system: string,
  userContent: string | ContentPart[],
  maxTokens = 4096,
): Promise<Record<string, unknown>> {
  const config = await loadLocalAIConfig();
  if (!config.apiKey) throw new AIError("还没有配置 DeepSeek API Key");

  const attempt = async (useJsonFormat: boolean): Promise<Response> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.timeout);
    const body: Record<string, unknown> = {
      model: config.model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: userContent },
      ] satisfies ChatMessage[],
      temperature: 0.2,
      max_tokens: maxTokens,
      stream: false,
    };
    if (useJsonFormat) body.response_format = { type: "json_object" };
    try {
      return await fetch(`${config.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  };

  let response: Response;
  try {
    response = await attempt(true);
    if (response.status === 400) {
      const text = await response.text();
      if (/response_format|json_object/i.test(text)) {
        response = await attempt(false);
      } else {
        throw new AIError(`AI 请求失败：${extractErrorMessage(text)}`, 400);
      }
    }
  } catch (error) {
    if (error instanceof AIError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new AIError("AI 请求超时，请检查网络后重试");
    }
    throw new AIError(`网络请求失败：${(error as Error).message}`);
  }

  if (!response.ok) {
    const text = await response.text();
    throw new AIError(
      `AI 服务返回 ${response.status}：${extractErrorMessage(text)}`,
      response.status,
    );
  }

  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new AIError("AI 返回内容为空");
  return extractJson(content);
}

function extractErrorMessage(raw: string): string {
  try {
    const data = JSON.parse(raw) as { error?: { message?: string } };
    return data.error?.message ?? raw.slice(0, 200);
  } catch {
    return raw.slice(0, 200);
  }
}

export async function recognizeQuestions(
  images: string[],
  note: string,
  vocabulary: { name: string; subject: string }[],
): Promise<{ drafts: CaptureDraft[]; mode: "mock" | "live" }> {
  const config = await loadLocalAIConfig();
  if (!config.apiKey) {
    await new Promise((resolve) => setTimeout(resolve, 1600));
    return { drafts: mockRecognizeDrafts(images.length), mode: "mock" };
  }

  const content: ContentPart[] = [
    { type: "text", text: recognizeUserText(note) },
    ...images.map((url) => ({ type: "image_url" as const, image_url: { url } })),
  ];

  const result = await callChat(
    recognizeSystemPrompt(vocabulary),
    content,
    6000,
  );
  const rawQuestions = Array.isArray(result.questions) ? result.questions : [];
  const drafts = rawQuestions
    .map((item) => normalizeDraft(item, images.length))
    .filter((item): item is CaptureDraft => item !== null);

  if (drafts.length === 0) {
    throw new AIError("没有识别到题目，请换一张更清晰的照片，或补充文字说明");
  }
  return { drafts, mode: "live" };
}

function normalizeDraft(
  raw: unknown,
  imageCount: number,
): CaptureDraft | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const stem = typeof item.stem === "string" ? item.stem.trim() : "";
  if (!stem) return null;
  const subject = normalizeSubject(
    typeof item.subject === "string" ? item.subject : "",
  );
  const difficultyRaw = Number(item.difficulty);
  const difficulty = Number.isFinite(difficultyRaw)
    ? Math.min(5, Math.max(1, Math.round(difficultyRaw)))
    : 3;
  const tags = Array.isArray(item.tags)
    ? item.tags.filter((tag): tag is string => typeof tag === "string")
    : [];
  const imageIndexRaw = Number(item.imageIndex);
  const imageIndex = Number.isInteger(imageIndexRaw)
    ? Math.min(imageCount - 1, Math.max(0, imageIndexRaw))
    : 0;

  return {
    subject,
    stem,
    answer: typeof item.answer === "string" ? item.answer : "",
    analysis: typeof item.analysis === "string" ? item.analysis : "",
    myAnswer: "",
    errorReason: typeof item.errorReason === "string" ? item.errorReason : "",
    difficulty,
    tags,
    imageIndex,
  };
}

export async function solveQuestion(input: {
  subject: string;
  stem: string;
}): Promise<{
  answer: string;
  analysis: string;
  errorReason: string;
  difficulty: number;
  tags: string[];
  mode: "mock" | "live";
}> {
  const config = await loadLocalAIConfig();
  if (!config.apiKey) {
    await new Promise((resolve) => setTimeout(resolve, 900));
    return { ...mockSolve(), mode: "mock" };
  }

  const result = await callChat(
    solveSystemPrompt(),
    solveUserText(input.subject, input.stem),
    3500,
  );
  const difficultyRaw = Number(result.difficulty);
  return {
    answer: typeof result.answer === "string" ? result.answer : "",
    analysis: typeof result.analysis === "string" ? result.analysis : "",
    errorReason:
      typeof result.errorReason === "string" ? result.errorReason : "",
    difficulty: Number.isFinite(difficultyRaw)
      ? Math.min(5, Math.max(1, Math.round(difficultyRaw)))
      : 3,
    tags: Array.isArray(result.tags)
      ? result.tags.filter((tag): tag is string => typeof tag === "string")
      : [],
    mode: "live",
  };
}

export async function testConnection(): Promise<{
  ok: boolean;
  mode: "mock" | "live";
  model: string;
  latencyMs: number;
  message: string;
}> {
  const meta = await aiMeta();
  if (meta.mode === "mock") {
    return {
      ok: true,
      mode: "mock",
      model: meta.model,
      latencyMs: 0,
      message: "还没有配置 API Key，当前是演示模式。",
    };
  }
  const started = Date.now();
  await callChat('只返回 JSON：{"ok":true}', "请回复 OK", 32);
  return {
    ok: true,
    mode: "live",
    model: meta.model,
    latencyMs: Date.now() - started,
    message: "连接正常。",
  };
}
