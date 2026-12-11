import { getDb, newId, type LocalQuestion, type LocalReviewLog } from "./local-db";
import { cleanTagList, normalizeTagName } from "./tags";
import { normalizeSubject } from "./classify";
import { stemSimilarity } from "./similarity";
import {
  INITIAL_MASTERY,
  applyReview,
  endOfDay,
  nextReviewDate,
  startOfDay,
} from "./review";
import { dayKey, weekdayLabel } from "./format";
import type {
  CaptureDraft,
  DuplicateMatch,
  QuestionDTO,
  ReviewResult,
  TagInfo,
} from "./types";

export type QuestionInput = {
  subject: string;
  stem: string;
  answer: string;
  analysis: string;
  myAnswer: string;
  errorReason: string;
  difficulty: number;
  tags: string[];
  imageData: string | null;
  figureData?: string | null;
};

export type ListOptions = {
  q?: string;
  subject?: string;
  tag?: string;
  mastery?: string;
  difficulty?: number[];
  status?: "active" | "all";
  due?: boolean;
  sort?: "newest" | "due" | "mastery" | "difficulty";
  limit?: number;
};

export function questionToDTO(question: LocalQuestion): QuestionDTO {
  return {
    ...question,
    nextReviewAt: new Date(question.nextReviewAt).toISOString(),
    lastReviewedAt:
      question.lastReviewedAt === null
        ? null
        : new Date(question.lastReviewedAt).toISOString(),
    createdAt: new Date(question.createdAt).toISOString(),
    updatedAt: new Date(question.updatedAt).toISOString(),
  };
}

export function draftToInput(
  draft: CaptureDraft,
  imageData: string | null,
): QuestionInput {
  return {
    subject: draft.subject,
    stem: draft.stem,
    answer: draft.answer,
    analysis: draft.analysis,
    myAnswer: draft.myAnswer,
    errorReason: draft.errorReason,
    difficulty: draft.difficulty,
    tags: cleanTagList(draft.tags),
    imageData,
  };
}

export async function saveQuestions(
  inputs: QuestionInput[],
  allowDuplicates = false,
): Promise<{ created: QuestionDTO[]; duplicates: DuplicateMatch[] }> {
  const db = getDb();
  const active = await db.questions
    .where("status")
    .equals("active")
    .toArray();

  const duplicates: DuplicateMatch[] = [];
  if (!allowDuplicates) {
    inputs.forEach((input, index) => {
      let best: { score: number; question: LocalQuestion } | null = null;
      for (const question of active) {
        const score = stemSimilarity(input.stem, question.stem);
        if (!best || score > best.score) best = { score, question };
      }
      if (best && best.score >= 0.9) {
        duplicates.push({
          index,
          score: Number(best.score.toFixed(3)),
          existing: {
            id: best.question.id,
            stem: best.question.stem.slice(0, 120),
            subject: best.question.subject,
          },
        });
      }
    });
  }

  if (duplicates.length > 0) {
    return { created: [], duplicates };
  }

  const now = Date.now();
  const records: LocalQuestion[] = inputs.map((input) => ({
    id: newId(),
    subject: normalizeSubject(input.subject),
    stem: input.stem,
    answer: input.answer,
    analysis: input.analysis,
    myAnswer: input.myAnswer,
    errorReason: input.errorReason,
    difficulty: Math.min(5, Math.max(1, Math.round(input.difficulty))),
    imageData: input.imageData,
    figureData: input.figureData ?? null,
    status: "active",
    mastery: INITIAL_MASTERY,
    reviewStage: 0,
    nextReviewAt: now,
    lastReviewedAt: null,
    reviewCount: 0,
    createdAt: now,
    updatedAt: now,
    tags: cleanTagList(input.tags),
  }));

  await db.questions.bulkAdd(records);
  return { created: records.map(questionToDTO), duplicates: [] };
}

export async function getQuestionById(
  id: string,
): Promise<QuestionDTO | null> {
  const question = await getDb().questions.get(id);
  return question ? questionToDTO(question) : null;
}

export async function listQuestions(
  options: ListOptions = {},
): Promise<{ items: QuestionDTO[]; total: number }> {
  const db = getDb();
  let items =
    options.status === "all"
      ? await db.questions.toArray()
      : await db.questions.where("status").equals("active").toArray();

  const keyword = (options.q ?? "").trim().toLowerCase();
  if (keyword) {
    items = items.filter((item) =>
      item.stem.toLowerCase().includes(keyword),
    );
  }
  if (options.subject) {
    items = items.filter((item) => item.subject === options.subject);
  }
  if (options.tag) {
    items = items.filter((item) => item.tags.includes(options.tag as string));
  }
  if (options.difficulty && options.difficulty.length > 0) {
    items = items.filter((item) =>
      options.difficulty?.includes(item.difficulty),
    );
  }
  if (options.mastery === "weak") {
    items = items.filter((item) => item.mastery < 0.4);
  } else if (options.mastery === "improving") {
    items = items.filter(
      (item) => item.mastery >= 0.4 && item.mastery < 0.7,
    );
  } else if (options.mastery === "solid") {
    items = items.filter((item) => item.mastery >= 0.7);
  } else if (options.mastery === "mastered") {
    items = items.filter((item) => item.mastery >= 0.85);
  }
  if (options.due) {
    const end = endOfDay().getTime();
    items = items.filter((item) => item.nextReviewAt <= end);
  }

  items.sort((a, b) => {
    if (options.sort === "due") return a.nextReviewAt - b.nextReviewAt;
    if (options.sort === "mastery") return a.mastery - b.mastery;
    if (options.sort === "difficulty") return b.difficulty - a.difficulty;
    return b.createdAt - a.createdAt;
  });

  const total = items.length;
  if (options.limit && options.limit > 0) {
    items = items.slice(0, options.limit);
  }
  return { items: items.map(questionToDTO), total };
}

export async function updateQuestionLocal(
  id: string,
  patch: Partial<QuestionInput> & { status?: "active" | "archived" },
): Promise<QuestionDTO> {
  const db = getDb();
  const existing = await db.questions.get(id);
  if (!existing) throw new Error("题目不存在");

  const updated: LocalQuestion = {
    ...existing,
    ...patch,
    tags:
      patch.tags !== undefined
        ? cleanTagList(patch.tags)
        : existing.tags,
    status: patch.status ?? existing.status,
    updatedAt: Date.now(),
  };
  await db.questions.put(updated);
  return questionToDTO(updated);
}

export async function deleteQuestionLocal(id: string): Promise<void> {
  const db = getDb();
  await db.transaction("rw", db.questions, db.reviewLogs, async () => {
    await db.questions.delete(id);
    await db.reviewLogs.where("questionId").equals(id).delete();
  });
}

export async function reviewQuestionLocal(
  id: string,
  result: ReviewResult,
): Promise<QuestionDTO> {
  const db = getDb();
  const question = await db.questions.get(id);
  if (!question) throw new Error("题目不存在");

  const now = new Date();
  const before = question.mastery;
  const { mastery, stage } = applyReview(
    question.mastery,
    question.reviewStage,
    result,
  );
  const nextReviewAt = nextReviewDate(stage, now).getTime();

  const updated: LocalQuestion = {
    ...question,
    mastery,
    reviewStage: stage,
    nextReviewAt,
    lastReviewedAt: now.getTime(),
    reviewCount: question.reviewCount + 1,
    updatedAt: now.getTime(),
  };
  const log: LocalReviewLog = {
    id: newId(),
    questionId: id,
    result,
    masteryBefore: before,
    masteryAfter: mastery,
    createdAt: now.getTime(),
  };

  await db.transaction("rw", db.questions, db.reviewLogs, async () => {
    await db.questions.put(updated);
    await db.reviewLogs.add(log);
  });
  return questionToDTO(updated);
}

export async function listTagsLocal(subject?: string): Promise<TagInfo[]> {
  const questions = await getDb()
    .questions.where("status")
    .equals("active")
    .toArray();
  const map = new Map<string, TagInfo>();

  for (const question of questions) {
    if (subject && question.subject !== subject) continue;
    for (const tag of question.tags) {
      const normalized = normalizeTagName(tag);
      if (!normalized) continue;
      const key = `${question.subject}|${normalized}`;
      const existing = map.get(key);
      if (existing) existing.usageCount += 1;
      else
        map.set(key, {
          name: tag,
          subject: question.subject,
          usageCount: 1,
        });
    }
  }

  return Array.from(map.values()).sort(
    (a, b) =>
      b.usageCount - a.usageCount || a.name.localeCompare(b.name, "zh"),
  );
}

export async function renameTagLocal(
  oldName: string,
  newName: string,
  subject?: string,
): Promise<number> {
  const db = getDb();
  const clean = newName.trim().replace(/^#+/, "").slice(0, 24);
  if (!clean) throw new Error("标签名不能为空");
  const oldNormalized = normalizeTagName(oldName);
  const newNormalized = normalizeTagName(clean);
  if (!newNormalized) throw new Error("标签名不合法");

  const questions = await db.questions.toArray();
  let changed = 0;
  await db.transaction("rw", db.questions, async () => {
    for (const question of questions) {
      if (subject && question.subject !== subject) continue;
      if (!question.tags.some((tag) => normalizeTagName(tag) === oldNormalized))
        continue;
      const seen = new Set<string>();
      const tags = question.tags.map((tag) => {
        if (normalizeTagName(tag) !== oldNormalized) return tag;
        return clean;
      });
      const deduped = tags.filter((tag) => {
        const normalized = normalizeTagName(tag);
        if (seen.has(normalized)) return false;
        seen.add(normalized);
        return true;
      });
      await db.questions.put({ ...question, tags: deduped, updatedAt: Date.now() });
      changed += 1;
    }
  });
  return changed;
}

export async function mergeTagsLocal(
  sourceName: string,
  targetName: string,
  subject?: string,
): Promise<number> {
  const db = getDb();
  if (normalizeTagName(sourceName) === normalizeTagName(targetName)) {
    throw new Error("不能合并到自身");
  }
  const cleanTarget = targetName.trim().replace(/^#+/, "").slice(0, 24);
  const sourceNormalized = normalizeTagName(sourceName);

  const questions = await db.questions.toArray();
  let changed = 0;
  await db.transaction("rw", db.questions, async () => {
    for (const question of questions) {
      if (subject && question.subject !== subject) continue;
      if (
        !question.tags.some((tag) => normalizeTagName(tag) === sourceNormalized)
      )
        continue;
      const seen = new Set<string>();
      const tags = question.tags
        .map((tag) =>
          normalizeTagName(tag) === sourceNormalized ? cleanTarget : tag,
        )
        .filter((tag) => {
          const normalized = normalizeTagName(tag);
          if (!normalized || seen.has(normalized)) return false;
          seen.add(normalized);
          return true;
        });
      await db.questions.put({ ...question, tags, updatedAt: Date.now() });
      changed += 1;
    }
  });
  return changed;
}

export async function getTopTagNames(limit = 60): Promise<string[]> {
  const tags = await listTagsLocal();
  const list: string[] = [];
  const seen = new Set<string>();
  for (const tag of tags) {
    const normalized = normalizeTagName(tag.name);
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    list.push(tag.name);
    if (list.length >= limit) break;
  }
  return list;
}

export async function getReviewQueue(
  questionId?: string,
): Promise<QuestionDTO[]> {
  if (questionId) {
    const question = await getQuestionById(questionId);
    return question ? [question] : [];
  }
  const { items } = await listQuestions({
    due: true,
    sort: "due",
    limit: 50,
  });
  return items.sort((a, b) => a.mastery - b.mastery);
}

export type HomeStats = {
  total: number;
  mastered: number;
  dueCount: number;
  reviewedThisWeek: number;
  weekBars: { key: string; label: string; count: number; today: boolean }[];
  subjects: { subject: string; count: number; avgMastery: number }[];
  recent: QuestionDTO[];
  duePreview: QuestionDTO | null;
};

export async function getHomeStats(): Promise<HomeStats> {
  const db = getDb();
  const active = await db.questions.where("status").equals("active").toArray();
  const now = new Date();
  const end = endOfDay(now).getTime();
  const weekStart = startOfDay(
    new Date(now.getTime() - 6 * 86400000),
  ).getTime();
  const logs = await db.reviewLogs
    .where("createdAt")
    .aboveOrEqual(weekStart)
    .toArray();

  const due = active.filter((question) => question.nextReviewAt <= end);
  const recent = [...active]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 3)
    .map(questionToDTO);

  const subjectMap = new Map<string, { count: number; sum: number }>();
  for (const question of active) {
    const entry = subjectMap.get(question.subject) ?? { count: 0, sum: 0 };
    entry.count += 1;
    entry.sum += question.mastery;
    subjectMap.set(question.subject, entry);
  }
  const subjects = Array.from(subjectMap.entries())
    .map(([subject, entry]) => ({
      subject,
      count: entry.count,
      avgMastery: entry.sum / entry.count,
    }))
    .sort((a, b) => b.count - a.count);

  const weekBars = Array.from({ length: 7 }).map((_, index) => {
    const date = new Date(weekStart + index * 86400000);
    const key = dayKey(date);
    return {
      key,
      label: weekdayLabel(date),
      count: logs.filter((log) => dayKey(new Date(log.createdAt)) === key)
        .length,
      today: key === dayKey(now),
    };
  });

  const sortedDue = [...due].sort(
    (a, b) => a.nextReviewAt - b.nextReviewAt,
  );

  return {
    total: active.length,
    mastered: active.filter((question) => question.mastery >= 0.85).length,
    dueCount: due.length,
    reviewedThisWeek: logs.length,
    weekBars,
    subjects,
    recent,
    duePreview: sortedDue[0] ? questionToDTO(sortedDue[0]) : null,
  };
}

export type ReviewOverview = {
  total: number;
  doneToday: number;
  mastered: number;
  due: QuestionDTO[];
};

export async function getReviewOverview(): Promise<ReviewOverview> {
  const db = getDb();
  const active = await db.questions.where("status").equals("active").toArray();
  const end = endOfDay().getTime();
  const todayStart = startOfDay().getTime();
  const due = active
    .filter((question) => question.nextReviewAt <= end)
    .sort((a, b) => a.mastery - b.mastery || a.nextReviewAt - b.nextReviewAt)
    .slice(0, 50)
    .map(questionToDTO);
  const doneToday = await db.reviewLogs
    .where("createdAt")
    .aboveOrEqual(todayStart)
    .count();

  return {
    total: active.filter((question) => question.nextReviewAt <= end).length,
    doneToday,
    mastered: active.filter((question) => question.mastery >= 0.85).length,
    due,
  };
}

export async function exportBackup(): Promise<string> {
  const db = getDb();
  const [questions, reviewLogs] = await Promise.all([
    db.questions.toArray(),
    db.reviewLogs.toArray(),
  ]);
  return JSON.stringify(
    {
      app: "cuotiben-local",
      version: 1,
      exportedAt: new Date().toISOString(),
      questions,
      reviewLogs,
    },
    null,
    2,
  );
}

function normalizeImportedQuestion(raw: unknown): LocalQuestion | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const stem = typeof item.stem === "string" ? item.stem : "";
  if (!stem) return null;
  const number = (value: unknown, fallback: number) =>
    typeof value === "number" && Number.isFinite(value) ? value : fallback;
  return {
    id: typeof item.id === "string" ? item.id : newId(),
    subject: typeof item.subject === "string" ? item.subject : "其他",
    stem,
    answer: typeof item.answer === "string" ? item.answer : "",
    analysis: typeof item.analysis === "string" ? item.analysis : "",
    myAnswer: typeof item.myAnswer === "string" ? item.myAnswer : "",
    errorReason: typeof item.errorReason === "string" ? item.errorReason : "",
    difficulty: Math.min(5, Math.max(1, number(item.difficulty, 3))),
    imageData:
      typeof item.imageData === "string"
        ? item.imageData
        : typeof item.imagePath === "string"
          ? null
          : null,
    figureData:
      typeof item.figureData === "string" ? item.figureData : null,
    status: item.status === "archived" ? "archived" : "active",
    mastery: Math.min(0.99, Math.max(0.05, number(item.mastery, 0.25))),
    reviewStage: Math.max(0, Math.round(number(item.reviewStage, 0))),
    nextReviewAt: number(item.nextReviewAt, Date.now()),
    lastReviewedAt:
      typeof item.lastReviewedAt === "number"
        ? item.lastReviewedAt
        : item.lastReviewedAt
          ? new Date(item.lastReviewedAt as string).getTime()
          : null,
    reviewCount: Math.max(0, Math.round(number(item.reviewCount, 0))),
    createdAt: number(item.createdAt, Date.now()),
    updatedAt: number(item.updatedAt, Date.now()),
    tags: cleanTagList(item.tags),
  };
}

export async function importBackup(text: string): Promise<{
  questions: number;
  reviewLogs: number;
}> {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("备份文件不是合法的 JSON");
  }
  if (!data || typeof data !== "object") throw new Error("备份文件格式不正确");
  const payload = data as Record<string, unknown>;
  if (!Array.isArray(payload.questions)) {
    throw new Error("备份文件里没有题目数据");
  }

  const questions = payload.questions
    .map(normalizeImportedQuestion)
    .filter((item): item is LocalQuestion => item !== null);
  if (questions.length === 0) throw new Error("备份文件里没有可导入的题目");

  const logs: LocalReviewLog[] = Array.isArray(payload.reviewLogs)
    ? payload.reviewLogs
        .map((raw) => {
          if (!raw || typeof raw !== "object") return null;
          const item = raw as Record<string, unknown>;
          if (typeof item.questionId !== "string") return null;
          const result =
            item.result === "good" || item.result === "hard"
              ? item.result
              : "again";
          return {
            id: typeof item.id === "string" ? item.id : newId(),
            questionId: item.questionId,
            result,
            masteryBefore:
              typeof item.masteryBefore === "number" ? item.masteryBefore : 0,
            masteryAfter:
              typeof item.masteryAfter === "number" ? item.masteryAfter : 0,
            createdAt:
              typeof item.createdAt === "number"
                ? item.createdAt
                : new Date(
                    typeof item.createdAt === "string"
                      ? item.createdAt
                      : Date.now(),
                  ).getTime(),
          } satisfies LocalReviewLog;
        })
        .filter((item): item is LocalReviewLog => item !== null)
    : [];

  const db = getDb();
  await db.transaction("rw", db.questions, db.reviewLogs, async () => {
    await db.questions.clear();
    await db.reviewLogs.clear();
    await db.questions.bulkPut(questions);
    await db.reviewLogs.bulkPut(logs);
  });

  return { questions: questions.length, reviewLogs: logs.length };
}

export async function clearKnowledgeData(): Promise<void> {
  const db = getDb();
  await db.transaction("rw", db.questions, db.reviewLogs, async () => {
    await db.questions.clear();
    await db.reviewLogs.clear();
  });
}
