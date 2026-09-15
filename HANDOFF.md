# 微积分助手 · 项目交接文档

> 给接手本项目的 AI 编码代理（Codex / Claude Code / OpenCode）看。读完这份文档再动手。

## 项目是什么

给一个「微积分教材」配套的 AI 解题网页：学生选教材章节 → 贴题目 → 得到**中文分步解答**（公式用 KaTeX 渲染）。目标用户是中国大陆的大一学生，要求：
- 国内直连可用，不需要 VPN
- 不需要登录、不需要谷歌账号
- 解答要结合教材（Thomas' Calculus 14e SI Units 版）的章节和页码

## 当前状态（2026-09-15 晚，已实测核对）

**已经跑通的部分：**
- ✅ 前端页面（`index.html` + `assets/` + `data/` + `vendor/`）完整可用
- ✅ 后端解题逻辑（教材原文检索 + DeepSeek 调用 + 限流熔断）已写完并测试通过
- ✅ 腾讯云 SCF 函数已部署，`POST /solve` 接口正常返回分步解答（实测 ¥0.017/题）
- ✅ 教材章节索引（17 章 / 119 小节，带页码）已从用户提供的 PDF 提取
- ✅ 教材原文（第 1–3 章，95 个页面块，249KB）已抽取并存入 `server/sections.json`
- ✅ **前端已上线**：GitHub Pages `https://ximenaimrose82-arch.github.io/weijifen-helper/`（浏览器直接打开，不再触发下载；SCF 函数 URL 的强制下载问题被 Pages 绕开了）
- ✅ 端到端实测通过：选 §2.2 → 贴题 → 返回带教材页码引用的中文分步解答，KaTeX 公式正常渲染

**⚠️ 需要知道的两个坑（都踩过）：**
1. **截图识题功能前后端不同步**：前端 `/index.html` 有「识别图片中的题目」入口，但线上 SCF 还是旧版 handler（没有 `extract_image`）。要把 `DEPLOY_EMBEDDED.zip` 重新上传到 SCF 才会生效。
2. **公开仓库 = 网站根目录**：任何 tracked 文件全世界都能直接下载（`sections.json` 曾被公开）。因此 `server/sections.json`、`DEPLOY*.zip`、`__pycache__/` 已从 git 历史清除并写入 `.gitignore`，**本地文件仍在，但绝不能再 commit**。

**历史遗留（2026-09-15 已处理）：**
- 原仓库 `weijifen-helper`（公开，含教材原文历史）已**改名 `weijifen-helper-archive` 并转私有**；公开端新建同名仓库 `weijifen-helper` 只含干净历史（教材原文、部署包、`__pycache__` 已从所有提交中移除）。
- 所以：**公开仓库 `weijifen-helper` ≠ 有后端源码的那份**。想找后端源码/旧历史 → 私有仓库 `weijifen-helper-archive`；本地则以 `C:\Users\wk751\Documents\ChatGPT\20260913\weijifen-helper` 为准。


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
- 腾讯云 SCF，函数名 **`wwwwww`**（广州，Python 3.9，**事件函数**，不是 Web 函数）——⚠️ 早期版本的本文件写成 `calc-helper-cn`，是错的：账号 APPID 1476579079 下广州只有 `wwwwww` 和 `uibe-ai-proxy-cn` 两个函数，本项目是前者（环境变量 `DEEPSEEK_API_KEY` + `MODEL` 可验明正身）。函数 URL 固定为 `https://1476579079-5l61jgolbz.ap-guangzhou.tencentscf.com/`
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

### 任务 1：把 SCF 换上新版部署包 —— ✅ 已于 2026-09-15 完成（以下为复现步骤）
- 新包已生成：`DEPLOY_EMBEDDED.zip`（含带 `extract_image` 的 `index.py` + `sections.json`）
- 重新构建：`python build_embedded_v2.py`（已改成用脚本自身目录，换副本也能正确打包）
- 上传路径（2026-09-15 实测走通）：腾讯云控制台 → 函数服务 → **广州** → 函数 `wwwwww` → 详细信息 → 「函数管理」→「函数代码」→ 「提交方法」下拉选 **本地上传zip包** → 选 ZIP → 点「上传」（按钮会变成「重新上传」，并出现「部署」）→ 点「部署」→ 等页面刷新
- 验证：`POST /solve`，body `{"image":"data:image/png;base64,...","mode":"extract","section":"2.2","page":105}`，应返回 `{"ok":true,"question":"..."}`；再补一次普通文字解题确认没回归
- 环境变量（`函数配置` → `环境配置` → `环境变量`）：`DEEPSEEK_API_KEY`、`MODEL`（当前 `deepseek-v4-flash`，实测支持图片输入；`deepseek-v4-pro` 会因思考模式吃掉 max_tokens 返回空）
- 回滚：重新上传旧版 ZIP 即可（旧版 handler 没有 `extract_image`，其余逻辑一致；旧包备份见下方"备份"）
- 备份：旧版部署包与改造前的完整 git 仓库在 `C:\Users\wk751\AppData\Local\Temp\weijifen-backup-20260915\`

### 任务 2：真机（手机）验证
桌面浏览器已实测通过，手机端还需确认：页面能打开、KaTeX 字体加载正常、选章节后贴题能返回解答。

### 任务 3（可选，看用户要不要）：加固前端缓存
`index.html` 引用 `assets/app.js` 没带版本号，GitHub Pages 给静态资源的 `Cache-Control` 较长，改版后老访客可能拿到旧 JS。参照「贸大新生指南」的做法加 `?v=版本号`。

### 任务 4（可选，用户决定）：清除 GitHub 上的老对象
见上面「历史遗留」。

## 重要约束（必须遵守）

1. **不要动 SCF 函数的后端逻辑**（handler_nofstr.py）—— 它已经跑通并验证过了，改了容易坏。
2. **不要改动教材检索和提示词**—— 这些是「结合教材」的核心价值，已经过实测。
3. **教材原文（sections.json）只在服务端**—— 绝不能下发到浏览器，否则等于传播整本受版权保护的教材。
4. **不做「镜像 Quizlet/Chegg 答案库」之类的事**—— 这是版权红线。
5. **DeepSeek key 绝不写进任何文件**—— 只从环境变量读。用户对 key 泄露极度敏感。

## 已踩过的坑（避免重蹈覆辙）

0. **公式不渲染（2026-09-15 修）**：后端返回的公式是 `\[...\]` / `\(...\)` 风格，而 `protectMath()` 原本只保护 `$...$`/`$$...$$`，marked 会把 `\[` 当转义字符吃掉反斜杠，KaTeX 找不到分隔符 → 解答里显示原始 LaTeX。已在 `protectMath` 的正则里补上 `\[...\]` 与 `\(...\)`（修前 0 个 KaTeX 节点，修后 41 个）。
1. **SCF 事件函数 vs Web 函数**：事件函数简单（不需要 bootstrap），但函数 URL 会强制下载 HTML；Web 函数能控制响应头，但需要正确的 `scf_bootstrap`（Unix 换行符）。
2. **deepseek-v4-flash 默认开思考模式**：`reasoning_tokens` 会吃掉 `max_tokens` 预算，导致返回空内容。要么 `thinking: disabled`，要么 `max_tokens >= 8000`。
3. **腾讯云 COS 2024 年后新桶**：默认域名不能直接在浏览器预览文件（会强制下载）。要绑定自定义域名。
4. **Windows 打包 zip 的行尾问题**：给 SCF 的 `scf_bootstrap` 脚本必须是 Unix LF 换行符，否则报 `exec format error`。
5. **Cloud Studio 编辑器有缓存**：上传新 ZIP 后要点「部署」，如果提示"工作区与已部署不一致"，点「确认」加载已部署版本。
6. **项目有两份副本**：`D:\WYH\微积分助手`（旧，git 停在 `09aacee`）与 `C:\Users\wk751\Documents\ChatGPT\20260913\weijifen-helper`（新，接了 GitHub 远程）。**以 Documents 那份为准**；在 D 盘那份上改会推到旧代码。构建脚本 `build_embedded_v2.py` 原来硬编码 D 盘路径，已改成脚本自身目录。
7. **GitHub Pages 的 CDN 缓存**：force push 或改版后，用 `?v=时间戳` 之类查询参数才能立刻判断新旧（否则会看到 `Cache-Control` 命中缓存的旧文件，误判成"没生效"）。
8. **force push 不会立刻删掉老对象**：旧 SHA 的 raw 直链在 GitHub 上仍可下载，除非联系 Support purge 或把仓库改名转私有（本项目用的就是后者）。
9. **前端"点了没反应"是最坑的失败模式（2026-09-15 修）**：旧版选完截图还要再点一次「识别图片中的题目」，而输入框为空时 `solve()` 直接 `if (!text) return;` —— 用户的操作结果是**没有任何反馈**，看上去像网站坏了。现在：选图即自动识别、空输入点解答会在解答区给出明确提示、识别失败也在解答区留痕（图片状态那行小字在手机上常被忽略）。改版后务必把"用户点了之后屏幕上会多出什么"当成验收项。

## 成本信息

- DeepSeek API 约 ¥0.017/题（thinking 模式，思考深度 low）
- 限流：每人每天 30 题，全站每日 ¥5 预算熔断
- 用户对成本敏感，改配置前先说明成本影响
