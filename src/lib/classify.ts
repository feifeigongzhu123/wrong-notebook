import { SUBJECTS, type Subject } from "./constants";

const KEYWORDS: Record<string, string[]> = {
  数学: [
    "方程", "函数", "三角形", "四边形", "圆", "勾股", "相似", "全等", "坐标系",
    "不等式", "数列", "概率", "统计", "向量", "导数", "积分", "根号", "多项式",
    "因式分解", "分数", "几何", "证明", "解集", "配方", "顶点", "交点", "斜率",
    "面积", "体积", "周长", "角度", "平行", "垂直", "计算", "化简", "求值",
  ],
  物理: [
    "力", "运动", "速度", "加速度", "浮力", "压强", "密度", "电流", "电压",
    "电阻", "电路", "功率", "能量", "机械", "折射", "反射", "声", "热学",
    "牛顿", "欧姆", "焦耳", "重力", "摩擦力", "杠杆", "滑轮", "电能", "磁场",
  ],
  化学: [
    "化学式", "化学方程式", "反应", "溶液", "氧化", "还原", "酸", "碱", "盐",
    "元素", "分子", "原子", "离子", "化合价", "燃烧", "沉淀", "气体", "催化剂",
    "质量守恒", "金属", "非金属", "有机物",
  ],
  语文: [
    "下列", "读音", "字形", "成语", "古诗", "文言文", "阅读", "作文", "病句",
    "修辞", "标点", "作者", "诗句", "翻译", "默写", "字音", "词语", "名著",
  ],
  英语: [
    "the", "choose", "answer", "english", "grammar", "tense", "word", "sentence",
    "passage", "blank", "单词", "时态", "语法", "完形", "阅读", "填空", "翻译",
  ],
  生物: [
    "细胞", "光合", "呼吸", "遗传", "基因", "DNA", "生态", "酶", "蛋白", "植物",
    "动物", "微生物", "免疫", "染色体", "种群", "群落",
  ],
  历史: [
    "历史", "朝代", "战争", "革命", "条约", "皇帝", "改革", "时期", "世纪",
    "王朝", "起义", "变法", "运动", "会议",
  ],
  地理: [
    "地球", "气候", "地形", "地图", "经纬", "洋流", "板块", "人口", "城市",
    "农业", "工业", "降水", "气温", "海拔", "河流", "区域",
  ],
  政治: [
    "政治", "法律", "宪法", "经济", "市场", "国家", "政府", "公民", "权利",
    "义务", "哲学", "文化", "制度", "民主", "法治", "责任",
  ],
};

const ALIASES: Record<string, Subject> = {
  数学: "数学", 初中数学: "数学", 高中数学: "数学", 小学数学: "数学", math: "数学",
  物理: "物理", physics: "物理",
  化学: "化学", chemistry: "化学",
  语文: "语文", 初中语文: "语文", chinese: "语文",
  英语: "英语", english: "英语",
  生物: "生物", biology: "生物",
  历史: "历史", history: "历史",
  地理: "地理", geography: "地理",
  政治: "政治", 道法: "政治", 思想政治: "政治", 道德与法治: "政治",
  其他: "其他",
};

export function normalizeSubject(raw: string | undefined | null): Subject {
  const value = (raw ?? "").trim();
  if (!value) return "其他";
  if (ALIASES[value]) return ALIASES[value];
  const lower = value.toLowerCase();
  if (ALIASES[lower]) return ALIASES[lower];
  const matched = SUBJECTS.find((subject) => value.includes(subject));
  return matched ?? "其他";
}

/** 按关键词粗略判断学科，用于手动录入时自动归类 */
export function classifySubject(text: string): Subject {
  const value = (text ?? "").toLowerCase();
  if (!value.trim()) return "其他";

  let bestSubject: Subject = "其他";
  let bestScore = 0;

  for (const subject of SUBJECTS) {
    if (subject === "其他") continue;
    const words = KEYWORDS[subject] ?? [];
    let score = 0;
    for (const word of words) {
      const needle = word.toLowerCase();
      let index = value.indexOf(needle);
      while (index !== -1) {
        score += 1;
        index = value.indexOf(needle, index + needle.length);
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestSubject = subject;
    }
  }

  // 英文题干额外加权
  if (/^[a-z0-9\s.,!?'"()\-]+$/i.test(value) && /[a-z]{3,}/i.test(value)) {
    bestScore += 2;
    if (bestScore > 0) bestSubject = "英语";
  }

  return bestScore > 0 ? bestSubject : "其他";
}
