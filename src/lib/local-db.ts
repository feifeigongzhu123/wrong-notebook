import Dexie, { type Table } from "dexie";

export type LocalQuestion = {
  id: string;
  subject: string;
  stem: string;
  answer: string;
  analysis: string;
  myAnswer: string;
  errorReason: string;
  difficulty: number;
  imageData: string | null;
  figureData?: string | null;
  status: "active" | "archived";
  mastery: number;
  reviewStage: number;
  nextReviewAt: number;
  lastReviewedAt: number | null;
  reviewCount: number;
  createdAt: number;
  updatedAt: number;
  tags: string[];
};

export type LocalReviewLog = {
  id: string;
  questionId: string;
  result: "again" | "hard" | "good";
  masteryBefore: number;
  masteryAfter: number;
  createdAt: number;
};

export type LocalSetting = {
  key: string;
  value: string;
};

class CuotibenDatabase extends Dexie {
  questions!: Table<LocalQuestion, string>;
  reviewLogs!: Table<LocalReviewLog, string>;
  settings!: Table<LocalSetting, string>;

  constructor() {
    super("cuotiben");
    this.version(1).stores({
      questions:
        "id, subject, status, nextReviewAt, createdAt, mastery, *tags",
      reviewLogs: "id, questionId, createdAt",
      settings: "key",
    });
  }
}

let database: CuotibenDatabase | null = null;

export function getDb(): CuotibenDatabase {
  if (typeof window === "undefined") {
    throw new Error("IndexedDB 只能在浏览器中使用");
  }
  if (!database) database = new CuotibenDatabase();
  return database;
}

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
