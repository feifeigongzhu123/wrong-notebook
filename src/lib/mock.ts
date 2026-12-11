import type { CaptureDraft } from "./types";

export function mockRecognizeDrafts(imageCount: number): CaptureDraft[] {
  const first: CaptureDraft = {
    subject: "数学",
    stem: "已知二次函数 $y=x^2-4x+3$。\n(1) 求它的顶点坐标；\n(2) 当 $x$ 取何值时，$y<0$？",
    answer: "(1) 顶点坐标为 $(2,-1)$；\n(2) 当 $1<x<3$ 时，$y<0$。",
    analysis:
      "配方得 $y=(x-2)^2-1$，因此顶点为 $(2,-1)$，对称轴为 $x=2$。\n令 $y=0$ 得 $x_1=1,\\ x_2=3$，抛物线开口向上，所以在两根之间函数值为负，即 $1<x<3$。",
    myAnswer: "",
    errorReason: "配方时符号出错，没有结合图象判断函数值小于零的区间。",
    difficulty: 3,
    tags: ["二次函数", "配方法", "函数图象"],
    imageIndex: imageCount > 1 ? 1 : 0,
  };

  const second: CaptureDraft = {
    subject: "物理",
    stem:
      "一个体积为 $200\\ \\mathrm{cm^3}$ 的物体浸没在水中，求它受到的浮力大小。（$g$ 取 $10\\ \\mathrm{N/kg}$，水的密度 $1.0\\times10^3\\ \\mathrm{kg/m^3}$）",
    answer: "物体受到的浮力为 $2\\ \\mathrm{N}$。",
    analysis:
      "浸没时排开水的体积等于物体体积：$V_{排}=200\\ \\mathrm{cm^3}=2\\times10^{-4}\\ \\mathrm{m^3}$。\n由阿基米德原理：$F_{浮}=\\rho_{水}gV_{排}=1.0\\times10^3\\times10\\times2\\times10^{-4}=2\\ \\mathrm{N}$。",
    myAnswer: "",
    errorReason: "单位换算遗漏，把立方厘米直接代入公式。",
    difficulty: 2,
    tags: ["浮力", "阿基米德原理"],
    imageIndex: 0,
  };

  return imageCount > 1 ? [first, second] : [first];
}

export function mockSolve() {
  return {
    answer: "答案示例：请配置 DeepSeek API Key 后获取真实解答。",
    analysis:
      "当前为演示模式。你可以在项目根目录的 `.env` 中填写 `DEEPSEEK_API_KEY`，重启服务后再点击“重新解答”。",
    errorReason: "演示模式，未调用真实模型。",
    difficulty: 3,
    tags: [] as string[],
  };
}
