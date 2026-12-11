const SUPERSCRIPTS: Record<string, string> = {
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
  n: "ⁿ",
};

/** 把题干转成适合卡片预览的纯文本：去掉 LaTeX 结构，保留可读符号 */
export function plainPreview(input: string, max = 90): string {
  let text = (input ?? "")
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "($1)/($2)")
    .replace(/\\sqrt\{([^{}]+)\}/g, "√($1)")
    .replace(/\\times/g, "×")
    .replace(/\\cdot/g, "·")
    .replace(/\\leq?/g, "≤")
    .replace(/\\geq?/g, "≥")
    .replace(/\\neq/g, "≠")
    .replace(/\\pm/g, "±")
    .replace(/\\pi/g, "π")
    .replace(/\\angle/g, "∠")
    .replace(/\\triangle/g, "△")
    .replace(/\\circ/g, "°")
    .replace(/\\(sin|cos|tan|log|ln|lim|max|min)/g, "$1")
    .replace(/\^\{?([0-9n])\}?/g, (_match, char: string) => SUPERSCRIPTS[char] ?? char)
    .replace(/_\{?([^{}\s]+)\}?/g, "$1")
    .replace(/\\[a-zA-Z]+/g, "")
    .replace(/[{}$\\^]/g, "")
    .replace(/\*\*|__|`|#/g, "")
    .replace(/\(\s*\)/g, "")
    .replace(/\s+/g, " ")
    .trim();

  text = text.replace(/\s*([，。；：、！？])\s*/g, "$1");
  return text.length > max ? `${text.slice(0, max)}…` : text;
}
