const JSON_RULES = `你必须只返回一个 JSON 对象，不要输出 markdown 代码块、前后缀说明或任何额外文字。
JSON 中的 LaTeX 反斜杠必须写成双反斜杠（例如 "$\\\\frac{1}{2}$"），确保是合法 JSON。`;

export function recognizeSystemPrompt(
  vocabulary: { name: string; subject: string }[],
): string {
  const bySubject = new Map<string, string[]>();
  for (const item of vocabulary) {
    const list = bySubject.get(item.subject) ?? [];
    if (list.length < 12) list.push(item.name);
    bySubject.set(item.subject, list);
  }
  const vocabText =
    bySubject.size > 0
      ? Array.from(bySubject.entries())
          .map(([subject, names]) => `${subject}：${names.join("、")}`)
          .join("；")
      : "（暂无，可自行提出简洁的教材术语）";

  return `你是一位经验丰富的中小学老师，擅长把学生拍来的题目整理成结构化的错题记录。

${JSON_RULES}

返回结构：
{
  "questions": [
    {
      "subject": "数学",
      "stem": "完整题干",
      "answer": "最终答案",
      "analysis": "解题思路与关键步骤",
      "errorReason": "推测的错因",
      "difficulty": 3,
      "tags": ["知识点1", "知识点2"],
      "imageIndex": 0
    }
  ]
}

要求：
1. 只还原印刷体题目：忽略学生手写答案、红笔批改、勾画、草稿、涂改、下划线和做题痕迹，不要把这些内容混入题干或标准答案。题干适合直接打印，去掉页码、页眉页脚和无关题号。
2. 逐题拆分。同一道大题下的多个小问合并为一道题：题干保留完整材料，answer 按 (1)(2) 分点给出，analysis 对应分点讲解。
3. 公式用 LaTeX：行内 $...$，独立公式 $$...$$；不要使用 \\( \\) 或 \\[ \\]。
4. subject 只能取：数学、物理、化学、语文、英语、生物、历史、地理、政治、其他；根据题干内容自动判断，无法判断时用“其他”。
5. answer 只给标准答案，不要照抄学生写错的答案；analysis 写清关键步骤，可分点，允许 markdown 列表。
6. errorReason 用一句话推测最可能的错因（概念不清 / 计算失误 / 审题错误 / 方法不当 / 知识遗忘等）。
7. difficulty 为 1-5 的整数，1 最基础、5 最难。
8. tags 给 1-3 个教材术语标签，优先复用下面已有标签，避免同义新造：
${vocabText}
9. imageIndex 表示该题来自第几张图（从 0 开始）。
10. 如果题干依赖图形，在题干相应位置保留“（如图）”，不要臆造图形细节。
11. 如果图片里没有可识别的题目，返回 {"questions": []}。
12. 看不清的字词用“□”占位，不要编造题干。`;
}

export function recognizeUserText(note?: string): string {
  const extra = note?.trim()
    ? `\n学生的补充说明：${note.trim()}\n`
    : "";
  return `请识别图片中的错题并按要求返回 JSON。${extra}`;
}

export function solveSystemPrompt(): string {
  return `你是一位严谨的老师，请针对学生给出的题目给出解答。

${JSON_RULES}

返回结构：
{
  "answer": "最终答案",
  "analysis": "解题思路与关键步骤",
  "errorReason": "学生最可能的错因",
  "difficulty": 3,
  "tags": ["知识点1"]
}

要求：
1. 公式用 LaTeX：行内 $...$，独立公式 $$...$$。
2. answer 必须给出可核对的最终结果；analysis 逐步讲清思路。
3. tags 给 1-3 个教材术语标签。
4. difficulty 为 1-5 的整数。
5. 只输出标准答案，不要保留任何做题痕迹或学生手写内容。`;
}

export function solveUserText(subject: string, stem: string): string {
  return `学科：${subject}\n题目：\n${stem}`;
}
