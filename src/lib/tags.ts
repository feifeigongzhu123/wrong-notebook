const PUNCTUATION = /[\s\u3000（）()【】\[\]《》<>·,，.。:：;；、/\\|"'“”‘’#＃\-—_]/g;

export function normalizeTagName(raw: string): string {
  return raw
    .trim()
    .replace(/^#+/, "")
    .replace(PUNCTUATION, "")
    .toLowerCase();
}

export function cleanTagList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const name = item.trim().replace(/^#+/, "").replace(/\s+/g, " ");
    const normalized = normalizeTagName(name);
    if (!name || normalized.length < 1 || normalized.length > 40) continue;
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    result.push(name.slice(0, 24));
    if (result.length >= 6) break;
  }
  return result;
}
