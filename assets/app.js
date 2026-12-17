/* 微积分助手 · 前端逻辑
   后端地址：本地开发用 127.0.0.1；上线后改成腾讯云 SCF 的函数地址（key 只在服务端） */
const AI_CONFIG = window.AI_CONFIG || {};
window.API_URL = AI_CONFIG.endpoint || "https://1476579079-5l61jgolbz.ap-guangzhou.tencentscf.com/solve";

const $ = (s) => document.querySelector(s);
const chSel = $('#chSel'), secSel = $('#secSel'), qEl = $('#q'), goBtn = $('#go'),
      outSec = $('#out'), outBody = $('#outBody'), outMeta = $('#outMeta'),
      histList = $('#histList'), histEmpty = $('#histEmpty'), ctxHint = $('#ctxHint'),
      imageInput = $('#imageInput'), imagePreviewWrap = $('#imagePreviewWrap'),
      imagePreview = $('#imagePreview'), imageStatus = $('#imageStatus'), imageName = $('#imageName');

let pendingImage = '';

function cleanBookText(value) {
  return String(value || '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u00ad\u200b]/g, '')
    .replace(/([A-Za-z])[-\u2010\u2011]\n([A-Za-z])/g, '$1$2')
    .replace(/(?<!\n)\n(?!\n)/g, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function setImage(file) {
  if (!file || !file.type.startsWith('image/')) {
    imageStatus.textContent = '这个文件不是图片，请换一张截图或照片。';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      // 先压缩再上传：手机原图 3–8MB，而腾讯云函数 URL 单次请求上限 6MB（base64 还要再涨 1/3），
      // 实测 4.98MB 的原图会被平台直接打回 400 RequestTooLarge —— 必须在浏览器端压。
      const MAXSIDE = 1600;
      const scale = Math.min(1, MAXSIDE / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);   // 透明 PNG 转 JPEG 会糊成黑底，先铺白
      ctx.drawImage(img, 0, 0, w, h);
      let out = cv.toDataURL('image/jpeg', 0.85);
      if (out.length > 4.6 * 1024 * 1024) out = cv.toDataURL('image/jpeg', 0.6);   // 极少数还超标就再压一档
      pendingImage = out;
      const bytes = Math.round((out.length - out.indexOf(',') - 1) * 3 / 4);
      imagePreview.src = out;
      imageName.textContent = (file.name || '已粘贴图片') + ' · ' + w + '×' + h + ' · ' + Math.max(1, Math.round(bytes / 1024)) + 'KB';
      imagePreviewWrap.classList.remove('hidden');
      if (bytes > 4.2 * 1024 * 1024) {
        imageStatus.textContent = '这张图压完还是偏大，识别可能失败：建议只框住你要解的那道题再截一次。';
        return;
      }
      imageStatus.textContent = '图片已压缩，正在识别题目…';
      recognizeImage();   // 选好图就直接识别：旧版要用户再点一次「识别图片中的题目」，点了没反应时看不出问题在哪
    };
    img.onerror = () => {
      imageStatus.textContent = '这张图片打不开（可能是 HEIC 等格式），请改用截图（PNG/JPEG）。';
    };
    img.src = String(reader.result || '');
  };
  reader.readAsDataURL(file);
}

const EXAMPLES = [
  { label: '∫ x·eˣ dx', q: '求不定积分：∫ x·e^x dx', ch: '8', sec: '8.2' },
  { label: 'lim sin3x/x', q: '求极限：lim(x→0) sin(3x)/x', ch: '2', sec: '2.2' },
  { label: 'y=x³-3x 的极值', q: '求函数 y = x^3 - 3x 的极值', ch: '4', sec: '4.1' }
];

const MOCK = {
  '8.2': `### 思路
被积函数是「多项式 × 指数函数」的形式，用**分部积分法**（8.2 节）：

$$\\int u\\,dv = uv - \\int v\\,du$$

选 $u$ 的优先顺序记作 LIATE（对数 > 反三角 > 代数 > 三角 > 指数），这里 $x$ 是代数函数，优先当 $u$。

### 步骤

**第 1 步：选定 $u$ 与 $dv$**

$$u = x,\\qquad dv = e^{x}\\,dx$$

**第 2 步：求 $du$ 与 $v$**

$$du = dx,\\qquad v = \\int e^{x}\\,dx = e^{x}$$

**第 3 步：代入分部积分公式**

$$\\int x e^{x}\\,dx = x e^{x} - \\int e^{x}\\,dx$$

**第 4 步：算出剩下的积分**

$$\\int e^{x}\\,dx = e^{x} + C$$

**第 5 步：合并并整理**

$$\\int x e^{x}\\,dx = x e^{x} - e^{x} + C = e^{x}(x-1) + C$$

### 检验
把结果求导应还原被积函数：

$$\\big[e^{x}(x-1)\\big]' = e^{x}(x-1) + e^{x} = x e^{x}\\;\\checkmark$$

> 用到：8.2 Integration by Parts`,
  '2.2': `### 思路
$x\\to 0$ 时分子、分母都趋于 $0$，属于 $0/0$ 型。最省事的办法是**把分母凑成 $3x$**，再用基本极限（2.2 节）：

$$\\lim_{t\\to 0}\\frac{\\sin t}{t} = 1$$

### 步骤

**第 1 步：凑出 $3x$**

$$\\lim_{x\\to 0}\\frac{\\sin 3x}{x} = \\lim_{x\\to 0}\\left(3\\cdot\\frac{\\sin 3x}{3x}\\right) = 3\\lim_{x\\to 0}\\frac{\\sin 3x}{3x}$$

**第 2 步：换元 $t = 3x$**

当 $x\\to 0$ 时 $t\\to 0$，于是

$$3\\lim_{t\\to 0}\\frac{\\sin t}{t} = 3\\times 1 = 3$$

**结论**

$$\\lim_{x\\to 0}\\frac{\\sin 3x}{x} = 3$$

> 用到的定理：$\\lim_{\\theta\\to 0}\\frac{\\sin\\theta}{\\theta}=1$（2.2 节例 3）。这题也能用洛必达法则（7.5 节）做，但凑基本极限更直接。`,
  '4.1': `### 思路
求极值的固定流程：求导 → 找临界点 → 用二阶导数（或一阶导数符号）判断极大还是极小。

### 步骤

**第 1 步：求一阶导数**

$$y' = 3x^{2} - 3 = 3(x^{2}-1)$$

**第 2 步：令 $y'=0$ 找临界点**

$$3(x^{2}-1)=0 \\;\\Longrightarrow\\; x = 1 \\;\\text{或}\\; x = -1$$

**第 3 步：求二阶导数并判别**

$$y'' = 6x$$

- $x = 1$ 处：$y''(1) = 6 > 0$，函数在此**上凹**，取**极小值**
  $$y(1) = 1 - 3 = -2$$
- $x = -1$ 处：$y''(-1) = -6 < 0$，函数在此**下凹**，取**极大值**
  $$y(-1) = -1 + 3 = 2$$

**第 4 步：结论**

| 位置 | 类型 | 取值 |
| --- | --- | --- |
| $x = -1$ | 极大值 | $2$ |
| $x = 1$ | 极小值 | $-2$ |

> 用到：4.1 Extreme Values of Functions / 4.4 二阶导数判别法。`,
};

const MOCK_GENERIC = (text, secLabel) => `### 思路（示例）
这道题按 ${secLabel || '你选的章节'} 的方法来处理。下面是**示例排版**，接上 AI 以后这里会是针对你这道题的完整推导。

### 步骤（示例）

**第 1 步：先看题目属于哪一类**

$$\int f(x)\\,dx \\quad \\text{或} \\quad \\lim_{x\\to a}g(x)$$

**第 2 步：套对应的定理/公式**

$$\\frac{d}{dx}\\big[x^{n}\\big] = n x^{\\,n-1}, \\qquad \\int x^{n}\\,dx = \\frac{x^{\\,n+1}}{n+1}+C \\;(n\\neq -1)$$

**第 3 步：代入并化简**

$$= \\frac{2}{3}x^{3} - \\frac{3}{2}x^{2} + C$$

**第 4 步：检验**

对结果求导，看能不能还原题目里的被积函数 / 验证等式成立。

### 你的题目
> ${(text || '（还没输入题目）').replace(/\n/g, ' ').slice(0, 120)}

> 用到：${secLabel || '待选择章节'}`;

/* ---------- 章节选择（按用户提供的教材 PDF 目录） ---------- */
function fillChapters() {
  chSel.innerHTML = '<option value="">选择章节（可跳过）</option>' +
    window.TOC.map(c => `<option value="${c.n}">${c.n}. ${c.zh} · ${c.en}${c.page ? ' · p.' + c.page : ''}</option>`).join('');
}
function fillSections(chN) {
  const ch = window.TOC.find(c => c.n === chN);
  if (!ch) { secSel.innerHTML = ''; secSel.disabled = true; return; }
  secSel.disabled = false;
  let html = '<option value="">整章 / 不指定小节</option>';
  if (ch.sections.length) {
    html += '<optgroup label="正文小节（⬤ = 你这份 PDF 里有正文）">' + ch.sections.map(s =>
      `<option value="${s.no}">${s.no} ${s.en}${s.page ? ' · p.' + s.page : ''}${s.txt ? ' ⬤' : ''}</option>`).join('') + '</optgroup>';
  }
  if (ch.end.length) {
    html += '<optgroup label="章末">' + ch.end.map((e, i) =>
      `<option value="E:${i}">${e.zh} · ${e.en}${e.page ? ' · p.' + e.page : ''}</option>`).join('') + '</optgroup>';
  }
  secSel.innerHTML = html;
  updateHint();
}
function pg(n) { return n ? `（p.${n}）` : '（线上章节，无页码）'; }
function secNo() {                       // 传给后端的章节号，如 "2.2"
  if (!chSel.value) return '';
  const v = secSel.value;
  return (!v || v.startsWith('E:')) ? '' : v;
}
function secPage() {                     // 传给后端的教材页码
  const ch = window.TOC.find(c => c.n === chSel.value);
  if (!ch) return null;
  const v = secSel.value;
  if (v && !v.startsWith('E:')) { const s = ch.sections.find(x => x.no === v); return s ? s.page : null; }
  return ch.page;
}
function secLabel() {
  if (!chSel.value) return '';
  const ch = window.TOC.find(c => c.n === chSel.value);
  const v = secSel.value;
  if (!v) return `教材第 ${ch.n} 章 ${ch.en}（${ch.zh}，p.${ch.page || '—'}）`;
  if (v.startsWith('E:')) {
    const e = ch.end[+v.slice(2)];
    return `教材第 ${ch.n} 章 ${e.en}（${e.zh}，p.${e.page}）`;
  }
  const s = ch.sections.find(x => x.no === v);
  return `教材 §${s.no} ${s.en}${pg(s.page)}`;
}
function updateHint() {
  const l = secLabel();
  if (!l) { ctxHint.textContent = '不选章节也可以，直接贴题就行。'; return; }
  const ch = window.TOC.find(c => c.n === chSel.value);
  const v = secSel.value;
  let hasText = null;
  if (v && !v.startsWith('E:')) { const s = ch.sections.find(x => x.no === v); hasText = s ? s.txt : null; }
  const tail = hasText === true
    ? '这一节在你这本 PDF 里有正文，解答会对照教材讲法。'
    : hasText === false
      ? '这一节 PDF 里没有正文，只能按教材页码定位（解答用标准方法）。'
      : '';
  ctxHint.textContent = `会带上「${l}」作为上下文。${tail}`;
}

/* ---------- 渲染 ---------- */
function protectMath(md) {
  const store = [];
  // 除 $…$ / $$…$$ 外，还要保护 \[…\] 与 \(…\)：否则 marked 会把 \[ 当成转义字符吃掉反斜杠，
  // 公式就只能以原始 LaTeX 文本显示（KaTeX 找不到分隔符，不渲染）。
  const out = md.replace(/\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)/g, (m) => {
    store.push(m);
    return `@@M${store.length - 1}@@`;
  });
  return [out, store];
}
function render(md) {
  const [safe, store] = protectMath(md);
  let html = marked.parse(safe);
  html = html.replace(/@@M(\d+)@@/g, (_, i) => store[+i]);
  outBody.innerHTML = html;
  renderMathInElement(outBody, {
    delimiters: [
      { left: '$$', right: '$$', display: true },
      { left: '$', right: '$', display: false },
      { left: '\\[', right: '\\]', display: true },
      { left: '\\(', right: '\\)', display: false }
    ],
    throwOnError: false
  });
}

/* ---------- 解题 ---------- */
async function solve() {
  let text = qEl.value.trim();
  if (!text && pendingImage) {
    // 挂了截图但还没识别：自动先识别再解答（旧版这里直接 return，用户看到的是"点了没反应"）
    await recognizeImage();
    text = qEl.value.trim();
  }
  if (!text) {
    outSec.classList.remove('hidden');
    outMeta.textContent = '还没开始';
    outBody.innerHTML = '<p class="empty">请先输入题目文字，或粘贴、上传一张题目截图（挂了截图后会自动识别）。</p>';
    qEl.focus();
    return;
  }
  goBtn.disabled = true;
  goBtn.textContent = '解答中…';
  outSec.classList.remove('hidden');
  outBody.innerHTML = '<p class="empty">正在检索教材对应章节并生成解答，约 10–20 秒…</p>';

  let md;
  try {
    if (window.API_URL) {
      const r = await fetch(window.API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: text, section: secNo(), page: secPage(), provider: AI_CONFIG.provider || '', model: AI_CONFIG.model || '' })
      });
      const d = await r.json().catch(() => ({ ok: false, error: '返回内容不是合法 JSON' }));
      if (!d.ok) throw new Error(d.error || ('HTTP ' + r.status));
      md = d.answer || '';
      const m = d.meta || {};
      const cited = (m.cited || []).join(' / ') || '未指定章节';
      outMeta.textContent = `已解答 · 参考 ${cited} · ${m.model || ''} · 费用 ¥${m.cost_cny ?? '?'}`;
      if (!md) throw new Error('模型返回了空解答，请重试');
    } else {
      await new Promise(res => setTimeout(res, 420));
      md = MOCK[secSel.value] || MOCK_GENERIC(text, secLabel());
      outMeta.textContent = `示例数据 · 上下文：${secLabel() || '未指定'}`;
    }
  } catch (e) {
    md = `### 出错了\n\n请求失败：${e.message}\n\n（正式版这里会给出友好提示和重试按钮）`;
    outMeta.textContent = '请求失败';
  }

  render(md);
  setCheckLinks(text);
  saveHistory(text, md);
  goBtn.disabled = false;
  goBtn.textContent = '开始解答';
  outSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function recognizeImage() {
  if (!pendingImage) return false;
  imageStatus.textContent = '正在识别截图中的题目…';
  $('#recognize').disabled = true;
  try {
    const r = await fetch(window.API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: pendingImage, mode: 'extract', section: secNo(), page: secPage(), provider: AI_CONFIG.provider || '', model: AI_CONFIG.visionModel || AI_CONFIG.model || '' })
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.ok) throw new Error(d.error || ('HTTP ' + r.status));
    qEl.value = cleanBookText(d.question || d.text || '');
    imageStatus.textContent = '识别完成，请检查公式和题号后再开始解答。';
    qEl.focus();
    return true;
  } catch (e) {
    imageStatus.textContent = `识别失败：${e.message}。你仍可以手动粘贴文字。`;
    // 失败也要在解答区留痕：图片状态那行小字在手机上很容易被忽略，用户只会觉得"点了没反应"
    const p = document.createElement('p');
    p.className = 'empty';
    p.textContent = '没能从截图里认出题目：' + (e.message || '未知错误') + '。可以把题目文字直接粘贴到输入框，再点「开始解答」。';
    outSec.classList.remove('hidden');
    outMeta.textContent = '识别截图失败';
    outBody.replaceChildren(p);
    return false;
  } finally {
    $('#recognize').disabled = false;
  }
}

/* 自查链接：把题目里的中文提示语和 LaTeX 粗处理成能灌进搜索框的算式 */
function plainMath(s) {
  let t = s.replace(/[，。；：、？！,]/g, ' ')
           .replace(/[\u4e00-\u9fa5]+/g, ' ')      // 去掉中文提示语（"求不定积分"之类）
           .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)')
           .replace(/\\lim_\{?([^{}\\ ]+)\}?/g, 'lim ')
           .replace(/\\int/g, 'integrate ')
           .replace(/\\left|\\right/g, '')
           .replace(/[{}\\]/g, '')
           .replace(/·|\s+/g, ' ')
           .trim();
  if (t.length < 2) t = s.replace(/\s+/g, ' ').trim();   // 全是中文就退回原文
  return t.slice(0, 200);
}
function setCheckLinks(text) {
  const p = encodeURIComponent(plainMath(text));
  $('#ms').href = `https://mathsolver.microsoft.com/zh/search?q=${p}`;
  $('#wa').href = `https://www.wolframalpha.com/input?i=${p}`;
}

/* ---------- 历史记录（仅存本机） ---------- */
function loadHistory() {
  try { return JSON.parse(localStorage.getItem('calc_hist') || '[]'); } catch { return []; }
}
function saveHistory(q, md) {
  const h = loadHistory();
  h.unshift({ q, md, sec: secLabel(), ts: Date.now() });
  localStorage.setItem('calc_hist', JSON.stringify(h.slice(0, 30)));
  renderHistory();
}
function renderHistory() {
  const h = loadHistory();
  histEmpty.classList.toggle('hidden', h.length > 0);
  histList.innerHTML = h.map((it, i) => {
    const d = new Date(it.ts);
    const t = `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    return `<li data-i="${i}"><span class="t">${it.q.replace(/</g, '&lt;').slice(0, 60)}</span><span class="s">${it.sec || ''} · ${t}</span></li>`;
  }).join('');
}
histList.addEventListener('click', (e) => {
  const li = e.target.closest('li'); if (!li) return;
  const it = loadHistory()[+li.dataset.i];
  if (!it) return;
  qEl.value = it.q;
  outSec.classList.remove('hidden');
  outMeta.textContent = `历史记录 · ${it.sec || '未指定章节'}`;
  render(it.md);
  setCheckLinks(it.q);
  outSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

/* ---------- 事件绑定 ---------- */
chSel.addEventListener('change', () => fillSections(chSel.value));
secSel.addEventListener('change', updateHint);
goBtn.addEventListener('click', solve);
$('#cleanText').addEventListener('click', () => { qEl.value = cleanBookText(qEl.value); qEl.focus(); });
imageInput.addEventListener('change', () => setImage(imageInput.files && imageInput.files[0]));
const cameraInput = $('#cameraInput');
if (cameraInput) cameraInput.addEventListener('change', () => setImage(cameraInput.files && cameraInput.files[0]));
const aiStatus = $('#aiStatus');
if (aiStatus) aiStatus.textContent = AI_CONFIG.endpoint
  ? 'AI 服务已接入服务端代理，可拍照识题后分步解答。'
  : '拍照识题已可用（现有云函数）；DeepSeek 接入位已预留，key 后续放服务端。';
$('#recognize').addEventListener('click', recognizeImage);
$('#removeImage').addEventListener('click', () => {
  pendingImage = ''; imageInput.value = ''; if (cameraInput) cameraInput.value = ''; imagePreview.src = ''; imageName.textContent = '';
  imagePreviewWrap.classList.add('hidden'); imageStatus.textContent = '';
});
qEl.addEventListener('paste', (e) => {
  const item = Array.from(e.clipboardData?.items || []).find(x => x.type.startsWith('image/'));
  if (item) { e.preventDefault(); setImage(item.getAsFile()); }
});
qEl.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) solve(); });
$('#copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(outBody.innerText); $('#copy').textContent = '已复制'; }
  catch { $('#copy').textContent = '复制失败'; }
  setTimeout(() => { $('#copy').textContent = '复制'; }, 1500);
});
$('#clear').addEventListener('click', () => { outSec.classList.add('hidden'); outBody.innerHTML = ''; });

/* ---------- 初始化 ---------- */
var _sub=document.querySelector('.sub'); if(_sub)_sub.textContent=(window.TOC_EDITION||'通用微积分')+' · 中文分步讲解';
fillChapters();
renderHistory();
$('#examples').innerHTML = EXAMPLES.map((e, i) => `<button class="chip" data-i="${i}">${e.label}</button>`).join('');
$('#examples').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const ex = EXAMPLES[+b.dataset.i];
  qEl.value = ex.q; chSel.value = ex.ch; fillSections(ex.ch); secSel.value = ex.sec; updateHint();
});
