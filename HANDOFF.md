# 微积分助手 · 项目交接文档

> 给接手本项目的 AI 编码代理（Codex / Claude Code / OpenCode）看。读完这份文档再动手。

## 项目是什么

给一个「微积分教材」配套的 AI 解题网页：学生选教材章节 → 贴题目 → 得到**中文分步解答**（公式用 KaTeX 渲染）。目标用户是中国大陆的大一学生，要求：
- 国内直连可用，不需要 VPN
- 不需要登录、不需要谷歌账号
- 解答要结合教材（Thomas' Calculus 14e SI Units 版）的章节和页码

## 当前状态（重要）

**已经跑通的部分：**
- ✅ 前端页面（`index.html` + `assets/` + `data/` + `vendor/`）完整可用
- ✅ 后端解题逻辑（教材原文检索 + DeepSeek 调用 + 限流熔断）已写完并测试通过
- ✅ 腾讯云 SCF 函数已部署，`POST /solve` 接口正常返回分步解答（实测 ¥0.017/题）
- ✅ 教材章节索引（17 章 / 119 小节，带页码）已从用户提供的 PDF 提取
- ✅ 教材原文（第 1–3 章，95 个页面块，249KB）已抽取并存入 `server/sections.json`

**还没解决的问题（这就是你要接手干的活）：**

1. **前端页面无法在浏览器正常打开** —— 这是核心卡点。
   - 根因：腾讯云 SCF 函数 URL 和 COS 默认域名都会自动加 `Content-Disposition: attachment` 响应头，导致浏览器**下载**文件而不是**显示**网页。
   - 已验证：`curl` 能拿到正确的 HTML/JS/CSS（HTTP 200，内容对），但浏览器会弹下载对话框。
   - 这是腾讯云平台行为，代码里改不了，需要换部署方案（见下方"待办任务"）。

2. 前端 `assets/app.js` 里的 `window.API_URL` 已指向 SCF 函数 URL（`https://1476579079-5l61jgolbz.ap-guangzhou.tencentscf.com/`），这个是对的。

## 文件结构

```
D:\WYH\微积分助手\
├── index.html              # 前端主页面
├── assets\
│   ├── app.js              # 前端逻辑（章节选择、调用后端、KaTeX 渲染、历史记录）
│   └── style.css           # 样式（宣纸米白 + 朱砂红配色）
├── data\
│   └── toc.js              # 教材章节索引（17章/119小节，带页码，含"章末栏目"）
├── vendor\
│   ├── katex\              # KaTeX 0.18.7（本地化，含字体，零外部 CDN 依赖）
│   └── marked.umd.js       # Markdown 渲染
├── server\
│   ├── app.py              # 本地开发服务器（127.0.0.1:8787）
│   ├── handler_nofstr.py   # SCF 函数主逻辑（无 f-string 版本，已部署的版本）
│   ├── scf_handler.py      # 早期版本（含 f-string，已弃用）
│   ├── sections.json       # 教材原文块（95页，249KB）
│   └── config.json         # 模型配置、限流、预算
├── build_embedded.py       # 打包脚本（把前端 base64 嵌进 index.py，生成 DEPLOY_EMBEDDED.zip）
├── build_embedded_v2.py    # 打包脚本 v2（修了重复 Content-Type）
├── DEPLOY_EMBEDDED.zip     # 内嵌版部署包（前端+后端合一，498KB）
└── 前端部署.zip            # 纯前端部署包（366KB，用于 COS）
```

## 架构与关键决策

**后端（已部署，别动）：**
- 腾讯云 SCF，函数名 `calc-helper-cn`，地域广州，Python 3.9，**事件函数**（不是 Web 函数）
- 执行方法 `index.main_handler`，函数 URL `https://1476579079-5l61jgolbz.ap-guangzhou.tencentscf.com/`
- 环境变量：`DEEPSEEK_API_KEY`（已配）、`MODEL=deepseek-v4-flash`
- 执行超时 30 秒
- 逻辑：`main_handler` 收到 POST → 检索 `sections.json` 里相关教材页 → 拼提示词 → 调 DeepSeek → 返回分步解答

**教材检索逻辑（在 handler_nofstr.py 里）：**
- `retrieve(question, section)` 按关键词 IDF 打分，取最相关的教材页面块
- 选了章节就优先取该节前两页（定义/定理所在）
- 提示词明确要求：中文分步、每步注明定理/公式、公式用 LaTeX、不编造教材内容

**前端关键实现：**
- `toc.js` 的章节数据结构：`{n, en, zh, page, sections:[{no,en,page,txt}], end:[{en,zh,page}]}`
- `app.js` 里 `protectMath()` 先把 `$...$`/`$$...$$` 替换成占位符，跑完 marked 再还原，避免 Markdown 吃掉数学里的下划线
- 章节选择带出「教材 §x.x（p.xxx）」上下文，传给后端

## 待办任务（给接手者）

### 任务 1（最高优先）：解决前端部署问题

目标是让同学手机能打开页面。可选方案（按推荐顺序）：

**方案 A：换个不强制下载的静态托管**
- 例如：GitHub Pages（国内慢但能用）、Cloudflare Pages（国内不稳定）、或任何不自动加 `Content-Disposition: attachment` 的静态托管
- 前端文件已打包成 `前端部署.zip`，解压即可部署
- 注意：`assets/app.js` 里的 API_URL 已经指对了 SCF 地址，部署后不用改

**方案 B：改用腾讯云 CDN + 自定义域名**
- 用户有备案域名的话，COS 绑自定义域名 + CDN 可以绕过默认域名的强制下载
- 这个要用户提供域名，比较麻烦

**方案 C：重新考虑 SCF Web 函数**
- Web 函数（不是事件函数）自己起 HTTP 服务器，可以完全控制响应头，理论上能正常显示 HTML
- 之前试过但被 `scf_bootstrap` 的行尾格式坑了（Windows CRLF vs Unix LF），后来干脆换成了事件函数
- 如果要走这条路，注意：Web 函数的 `scf_bootstrap` 必须是 Unix 换行符（LF），且是纯 bash 脚本

### 任务 2（次要）：根路径 `/` 重定向

如果继续用 SCF 内嵌方案，根路径 `/` 会触发下载，但 `/index.html` 正常。可以在 handler 里把 `/` 重定向到 `/index.html`（或者干脆让同学直接访问 `/index.html`）。

### 任务 3（可选）：验证完整链路

部署好前端后，真机验证：
1. 手机打开前端页面
2. 选章节（如第 2 章 2.2 节）
3. 贴题目「求极限 lim(x→0) sin(3x)/x」
4. 点解答，确认返回分步解答 + 公式正常渲染 + 引用教材页码

## 重要约束（必须遵守）

1. **不要动 SCF 函数的后端逻辑**（handler_nofstr.py）—— 它已经跑通并验证过了，改了容易坏。
2. **不要改动教材检索和提示词**—— 这些是「结合教材」的核心价值，已经过实测。
3. **教材原文（sections.json）只在服务端**—— 绝不能下发到浏览器，否则等于传播整本受版权保护的教材。
4. **不做「镜像 Quizlet/Chegg 答案库」之类的事**—— 这是版权红线。
5. **DeepSeek key 绝不写进任何文件**—— 只从环境变量读。用户对 key 泄露极度敏感。

## 已踩过的坑（避免重蹈覆辙）

1. **SCF 事件函数 vs Web 函数**：事件函数简单（不需要 bootstrap），但函数 URL 会强制下载 HTML；Web 函数能控制响应头，但需要正确的 `scf_bootstrap`（Unix 换行符）。
2. **deepseek-v4-flash 默认开思考模式**：`reasoning_tokens` 会吃掉 `max_tokens` 预算，导致返回空内容。要么 `thinking: disabled`，要么 `max_tokens >= 8000`。
3. **腾讯云 COS 2024 年后新桶**：默认域名不能直接在浏览器预览文件（会强制下载）。要绑定自定义域名。
4. **Windows 打包 zip 的行尾问题**：给 SCF 的 `scf_bootstrap` 脚本必须是 Unix LF 换行符，否则报 `exec format error`。
5. **Cloud Studio 编辑器有缓存**：上传新 ZIP 后要点「部署」，如果提示"工作区与已部署不一致"，点「确认」加载已部署版本。

## 成本信息

- DeepSeek API 约 ¥0.017/题（thinking 模式，思考深度 low）
- 限流：每人每天 30 题，全站每日 ¥5 预算熔断
- 用户对成本敏感，改配置前先说明成本影响
