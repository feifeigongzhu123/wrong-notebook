# 错题本（纯本地 PWA）

**版本 v0.2.0 · 作者：安得半日闲**

手机 / Pad 上使用的 AI 错题本：拍照整理错题、AI 解析、自动归类学科、按艾宾浩斯复习、A4 打印。

**没有服务器，也不依赖电脑。** 所有题目、图片和复习记录都保存在当前设备的浏览器（IndexedDB）里；AI 请求从设备直接发给 DeepSeek。

> 产品思路参考了 [margrop/wrong-notebook](https://github.com/margrop/wrong-notebook)（MIT），代码为独立实现。

## 线上地址

- 手机 / Pad：<https://feifeigongzhu123.github.io/wrong-notebook/>
- 仓库：<https://github.com/feifeigongzhu123/wrong-notebook>
- 源码在 `main`，静态构建在 `gh-pages`，GitHub Pages 从 `gh-pages` 发布。

## 功能

- **拍照整理**：相机 / 相册最多 4 张，裁剪压缩；AI 把照片还原成干净的印刷体题干，自动忽略手写答案、红笔批改和做题痕迹。
- **AI 解析**：题干（LaTeX）、标准答案、解析、错因、难度、知识点标签。
- **自动归类学科**：AI 识别时归类；手动录入时按题干关键词自动判断，可随时改。
- **题目与答案分开**：详情页默认隐藏答案；打印时可出“题目卷 / 答案卷 / 题目+答案”三种版式。
- **A4 打印**：衬线字体、KaTeX 公式、答题横线、按学科分组；答案单独成页，适合打印或存 PDF。
- **打印题图**：从原照片裁出一块干净的图形区域用于打印，避免把整张带笔迹的照片印出来。
- **复习**：掌握度概率 + 1/2/4/7/15/30 天艾宾浩斯计划；复习时先想再看答案。
- **标签自动沉淀**：AI 生成标签，同义标签可合并；不做预置考点库。
- **本机数据管理**：导出 / 导入 JSON 备份、清空数据、查看存储占用。
- **纯本地 PWA**：可添加到主屏幕，离线可打开（AI 识别需要联网）。

## 使用

线上地址部署后，用手机 / Pad 浏览器打开：

- **iPhone / iPad**：Safari → 分享 → 添加到主屏幕
- **Android**：Chrome → ⋮ → 添加到主屏幕 / 安装应用

首次使用到「设置 → AI 识题 → 配置」填入 DeepSeek API Key（默认 `https://api.deepseek.com`、模型 `deepseek-flash`）。Key 只保存在本设备浏览器中，识别时随请求发送给 DeepSeek；不配置时是演示模式。

## 打印

- 在错题本列表点右上角打印图标：按当前筛选条件打印。
- 在题目详情点打印图标：只打印这一道。
- 版式可选题目卷、答案卷、题目+答案；题目卷会留答题横线，答案卷单独分页。
- 浏览器打印时选择 A4、默认边距；也可以“另存为 PDF”。

题目有图形时，在详情页点「截取」从原照片裁出图形区域，打印只使用这段干净题图和 AI 还原的文字题干。

## 开发与部署

要求 Node.js 20.9+。

```bash
npm install
npm run dev      # 本地开发 http://localhost:3000
npm run build    # 生成纯静态站点到 out/
npm run preview  # 本地预览 out/
```

GitHub Pages 项目站点在子路径 `/wrong-notebook/` 下，构建时要设置 `basePath`：

```bash
# Windows cmd
set "NEXT_PUBLIC_BASE_PATH=/wrong-notebook" && npm run build

# macOS / Linux
NEXT_PUBLIC_BASE_PATH=/wrong-notebook npm run build
```

把 `out/` 内容推到 `gh-pages` 分支即可；`main` 只放源码。部署后用手机打开 HTTPS 地址并添加到主屏幕。

`out/` 也可以部署到任意静态托管；根域名部署时不要设置 `NEXT_PUBLIC_BASE_PATH`。

## 数据与备份

- 数据在浏览器的 IndexedDB（库名 `cuotiben`）中，按设备隔离；手机和 Pad 不自动同步。
- 换设备：旧设备「导出备份」→ 把 JSON 发到新设备 →「导入备份」（会覆盖当前数据）。
- 清理浏览器数据、卸载 PWA 或系统回收存储可能丢失数据，建议定期导出备份。
- 导出文件不包含 API Key。

## 作者与版权

- 作者：安得半日闲
- 版本：v0.2.0（2026-12-11）
- 仓库：<https://github.com/feifeigongzhu123/wrong-notebook>
- 版权：Copyright © 2026 安得半日闲，保留所有权利。本仓库未附开源许可证，详见 [COPYRIGHT.md](COPYRIGHT.md)。

## 已知限制

- 手机和 Pad 的数据各自独立，未做云同步。
- “去除做题痕迹”通过 AI 还原干净题干实现；如果题目依赖图形，需要用「截取题图」手动裁出干净区域，暂不做自动擦除手写。
- 打印使用浏览器渲染，公式较多时建议在系统打印预览里确认分页。
- iPhone 相册中的 HEIC 图片可能无法在浏览器内解码；用相机拍摄通常会转成 JPEG。
- AI 识别质量取决于所接模型和照片清晰度。
- 识别请求从浏览器直连 DeepSeek，需要网络；锁屏可能中断请求。
