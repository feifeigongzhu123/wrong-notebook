import type { ReviewResult } from "./types";

/** 艾宾浩斯复习间隔（天），索引即复习阶段 */
export const REVIEW_INTERVALS = [0, 1, 2, 4, 7, 15, 30];
export const MAX_STAGE = REVIEW_INTERVALS.length - 1;

export const INITIAL_MASTERY = 0.25;

export function clampMastery(value: number): number {
  return Math.min(0.99, Math.max(0.05, Number(value.toFixed(3))));
}

export function applyReview(
  mastery: number,
  stage: number,
  result: ReviewResult,
): { mastery: number; stage: number } {
  let nextMastery = mastery;
  let nextStage = stage;

  if (result === "good") {
    nextMastery = mastery + (1 - mastery) * 0.4;
    nextStage = Math.min(MAX_STAGE, stage + 1);
  } else if (result === "hard") {
    nextMastery = mastery * 0.85;
    nextStage = stage;
  } else {
    nextMastery = mastery * 0.5;
    nextStage = 0;
  }

  return { mastery: clampMastery(nextMastery), stage: nextStage };
}

export function startOfDay(date: Date = new Date()): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfDay(date: Date = new Date()): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

/** 下一次复习时间：当日零点 + 间隔天数（至少 1 天，避免当天反复出现） */
export function nextReviewDate(stage: number, from: Date = new Date()): Date {
  const interval = Math.max(1, REVIEW_INTERVALS[Math.min(stage, MAX_STAGE)]);
  const d = startOfDay(from);
  d.setDate(d.getDate() + interval);
  return d;
}

export function masteryLabel(mastery: number): string {
  if (mastery >= 0.85) return "已掌握";
  if (mastery >= 0.7) return "较熟练";
  if (mastery >= 0.4) return "巩固中";
  return "薄弱";
}

export function masteryColor(mastery: number): string {
  if (mastery >= 0.85) return "#2F6B5F";
  if (mastery >= 0.7) return "#5C8A6F";
  if (mastery >= 0.4) return "#C08A3E";
  return "#C95A3D";
}

export function masteryBucket(mastery: number): "weak" | "improving" | "solid" {
  if (mastery >= 0.7) return "solid";
  if (mastery >= 0.4) return "improving";
  return "weak";
}
