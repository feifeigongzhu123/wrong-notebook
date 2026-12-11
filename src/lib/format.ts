type DateInput = string | number | Date;

export function formatDate(value: DateInput): string {
  const d = new Date(value);
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}

export function formatDateFull(value: DateInput): string {
  const d = new Date(value);
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}

export function formatDateTime(value: DateInput): string {
  const d = new Date(value);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${d.getMonth() + 1}月${d.getDate()}日 ${hh}:${mm}`;
}

export function startOfDay(date: Date = new Date()): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function relativeDay(value: DateInput, now: Date = new Date()): string {
  const target = startOfDay(new Date(value));
  const today = startOfDay(now);
  const diff = Math.round((target.getTime() - today.getTime()) / 86400000);
  if (diff === 0) return "今天";
  if (diff === 1) return "明天";
  if (diff === 2) return "后天";
  if (diff === -1) return "昨天";
  if (diff < 0) return `逾期 ${Math.abs(diff)} 天`;
  return `${diff} 天后`;
}

export function isDue(value: DateInput, now: Date = new Date()): boolean {
  const due = new Date(value);
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  return due.getTime() <= end.getTime();
}

export function weekdayLabel(date: Date): string {
  return ["日", "一", "二", "三", "四", "五", "六"][date.getDay()];
}

export function dayKey(date: Date): string {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

export function greeting(now: Date = new Date()): string {
  const h = now.getHours();
  if (h < 6) return "夜深了";
  if (h < 11) return "早上好";
  if (h < 14) return "中午好";
  if (h < 18) return "下午好";
  return "晚上好";
}
