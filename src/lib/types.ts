export type QuestionDTO = {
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
  nextReviewAt: string;
  lastReviewedAt: string | null;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
  tags: string[];
};

export type CaptureDraft = {
  subject: string;
  stem: string;
  answer: string;
  analysis: string;
  myAnswer: string;
  errorReason: string;
  difficulty: number;
  tags: string[];
  imageIndex: number;
  imageData?: string | null;
};

export type ReviewResult = "again" | "hard" | "good";

export type TagInfo = {
  name: string;
  subject: string;
  usageCount: number;
};

export type DuplicateMatch = {
  index: number;
  score: number;
  existing: { id: string; stem: string; subject: string };
};
