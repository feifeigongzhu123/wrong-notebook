export const SUBJECTS = [
  "数学",
  "物理",
  "化学",
  "语文",
  "英语",
  "生物",
  "历史",
  "地理",
  "政治",
  "其他",
] as const;

export type Subject = (typeof SUBJECTS)[number];

type SubjectMeta = {
  color: string;
  soft: string;
  short: string;
};

export const SUBJECT_META: Record<string, SubjectMeta> = {
  数学: { color: "#2F6B5F", soft: "#E6F0EC", short: "数" },
  物理: { color: "#3A5FA8", soft: "#E8EEF9", short: "物" },
  化学: { color: "#8A5A2B", soft: "#F5EDE3", short: "化" },
  语文: { color: "#A8442F", soft: "#F9E9E4", short: "语" },
  英语: { color: "#6B4FA0", soft: "#EFEAF8", short: "英" },
  生物: { color: "#4C7A34", soft: "#EBF3E4", short: "生" },
  历史: { color: "#8B6B2E", soft: "#F6F0E1", short: "史" },
  地理: { color: "#2E6E8E", soft: "#E6F1F5", short: "地" },
  政治: { color: "#9B3A52", soft: "#F8E8EC", short: "政" },
  其他: { color: "#6F6A60", soft: "#F0EEE8", short: "综" },
};

export function subjectMeta(subject: string): SubjectMeta {
  return SUBJECT_META[subject] ?? SUBJECT_META["其他"];
}

export const DIFFICULTY_LABELS: Record<number, string> = {
  1: "很基础",
  2: "偏基础",
  3: "中等",
  4: "偏难",
  5: "很难",
};
