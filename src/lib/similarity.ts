/** 归一化题干：去掉 LaTeX 命令、空白和标点，便于比较 */
export function normalizeStem(input: string): string {
  return input
    .toLowerCase()
    .replace(/\\[a-zA-Z]+/g, "")
    .replace(/[{}$\\]/g, "")
    .replace(/[\s\u3000]+/g, "")
    .replace(/[，。；：、！？,.;:!?()（）\[\]【】"'“”‘’<>《》·—\-_/\\|~`]/g, "");
}

function bigrams(input: string): Set<string> {
  const set = new Set<string>();
  if (input.length < 2) {
    if (input) set.add(input);
    return set;
  }
  for (let i = 0; i < input.length - 1; i += 1) {
    set.add(input.slice(i, i + 2));
  }
  return set;
}

export function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 1;
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection += 1;
  }
  return intersection / (a.size + b.size - intersection);
}

export function stemSimilarity(a: string, b: string): number {
  const na = normalizeStem(a);
  const nb = normalizeStem(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  return jaccard(bigrams(na), bigrams(nb));
}
