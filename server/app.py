#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""微积分助手 · 服务端
- 教材原文检索（sections.json，只留在服务端，不下发浏览器）
- 组装提示词 -> 调 DeepSeek -> 返回解答
- 限额：每人每天 N 题 + 全局每日预算熔断
本地运行： python app.py           (127.0.0.1:8787)
部署：     同一份 solve() 逻辑可挂到腾讯云 SCF（见 deploy 说明）
"""
import json, os, re, sys, time, math, urllib.request, urllib.error, threading, traceback

HERE = os.path.dirname(os.path.abspath(__file__))
CFG = json.load(open(os.path.join(HERE, "config.json"), encoding="utf-8"))
DATA = json.load(open(os.path.join(HERE, "sections.json"), encoding="utf-8"))
CHUNKS = DATA["chunks"]
STATE_PATH = os.path.join(HERE, "state.json")
_LOCK = threading.Lock()

STOP = set("the a an of to in and or for with on at by is are was were be been this that these those "
           "from as it its if then than so such not no do does did can could would should may might "
           "we you they he she i find show use using given let value values".split())


# ---------- 密钥：只从环境变量 / .env 读，绝不写进任何文件、绝不打印 ----------
def load_key() -> str:
    k = os.environ.get("DEEPSEEK_API_KEY", "").strip()
    if k:
        return k
    for p in [os.path.join(HERE, ".env"),
              os.path.join(os.environ.get("LOCALAPPDATA", ""), "hermes", ".env")]:
        try:
            for line in open(p, encoding="utf-8", errors="ignore"):
                m = re.match(r"\s*(?:export\s+)?DEEPSEEK_API_KEY\s*=\s*[\"']?([^\"'\s#]+)", line)
                if m:
                    return m.group(1).strip()
        except OSError:
            pass
    return ""


# ---------- 教材原文检索 ----------
def tokens(s: str):
    s = s.lower()
    s = re.sub(r"\$[^$]*\$", lambda m: " " + m.group(0).strip("$") + " ", s)
    en = re.findall(r"[a-z]{3,}", s)
    sym = re.findall(r"(?:lim|sin|cos|tan|log|ln|exp|integral|derivative|continuous|limit|"
                     r"tangent|asymptote|domain|range|inverse|hyperbolic|trigonometric)", s)
    return [w for w in en + sym if w not in STOP]


def retrieve(question: str, section: str = "", k: int = None):
    """返回最相关的教材页块。选了章节就先取该节开头两页（定义/定理/路线图），再按关键词补。"""
    k = k or CFG["top_k_chunks"]
    picked, seen = [], set()

    def add(ch):
        key = (ch["sec"], ch["page"])
        if key not in seen:
            seen.add(key)
            picked.append(ch)

    if section:
        sec_chunks = [c for c in CHUNKS if c["sec"] == section]
        for c in sec_chunks[:2]:
            add(c)
        pool = sec_chunks[2:] + [c for c in CHUNKS if c["sec"] != section]
    else:
        pool = CHUNKS

    qs = tokens(question)
    if qs:
        df = {w: sum(1 for c in CHUNKS if w in c["text"].lower()) for w in set(qs)}
        scored = []
        for c in pool:
            low = c["text"].lower()
            sc = 0.0
            for w in qs:
                if w in low:
                    sc += math.log(1 + len(CHUNKS) / (1 + df.get(w, 1)))
            if c["sec"] and section and c["sec"] == section:
                sc *= 1.15
            if sc > 0:
                scored.append((sc, c))
        for _, c in sorted(scored, key=lambda x: -x[0])[: k * 2]:
            add(c)
    if section:                       # 兜底：至少带上该节第一页
        for c in CHUNKS:
            if c["sec"] == section:
                add(c)
                break
    return picked[:k]


# ---------- 提示词 ----------
SYS = """你是「微积分助手」，给使用 Thomas' Calculus 14e (SI Units / Global Edition) 教材的中文大一学生讲题。

硬性要求：
1. 全程中文讲解，分步推导，每一步都说明依据（用了哪条定理/公式/法则）。
2. 固定结构：**思路** → **步骤**（第 1 步 / 第 2 步 …）→ **检验**（回代或验证）。
3. 数学公式一律用 LaTeX：行内 $...$，独立成行 $$...$$。
4. 如果给了【教材定位】，就用该节的术语和方法讲，并在合适处注明「见教材 §x.x（p.xxx）」。
5. 【教材原文摘录】来自 PDF 文本层自动抽取，公式符号可能有个别编码错误。**它只用来对齐术语、定义与讲解顺序**；数学表述必须以你自己的推导为准，绝不要照抄摘录里可疑的符号。摘录没提到的事就说「教材这节没有讲到」，不要编造教材内容。
6. 如果题目本身有歧义或条件不全，先说明你按什么理解来解。
7. 结尾不要客套话。"""


def build_messages(question, section, page, chunks):
    ctx = "\n\n".join(f"[教材 §{c['sec']} {c['title']}（p.{c['page']}）]\n{c['text'][:2600]}" for c in chunks)
    loc = f"教材 §{section}" + (f"（p.{page}）" if page else "") if section else "（学生未指定章节）"
    user = (f"【教材定位】{loc}\n\n【教材原文摘录】（仅供参考，符号可能有误）\n{ctx}\n\n"
            f"【学生问题】\n{question}\n\n请按要求的固定结构作答。")
    return [{"role": "system", "content": SYS}, {"role": "user", "content": user}]


# ---------- DeepSeek ----------
def call_model(messages):
    key = load_key()
    if not key:
        raise RuntimeError("没有找到 DEEPSEEK_API_KEY（请在环境变量或 .env 里配置）")
    payload = {"model": CFG["model"], "messages": messages,
               "max_tokens": CFG["max_tokens"], "stream": False}
    # 思考模式：deepseek-v4 默认开启，推理 token 也按输出计费且会吃掉 max_tokens
    payload["thinking"] = {"type": CFG.get("thinking", "enabled")}
    if CFG.get("thinking") == "enabled" and CFG.get("reasoning_effort"):
        payload["reasoning_effort"] = CFG["reasoning_effort"]
    if CFG.get("thinking") != "enabled":
        payload["temperature"] = CFG["temperature"]          # 思考模式下 temperature 无效
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request("https://api.deepseek.com/chat/completions", data=body,
                                 headers={"Content-Type": "application/json",
                                          "Authorization": "Bearer " + key})
    with urllib.request.urlopen(req, timeout=300) as r:
        return json.loads(r.read().decode("utf-8"))


def extract_image(image_data_url: str, section: str = "", page: int = None):
    if not image_data_url.startswith("data:image/") or len(image_data_url) > 8 * 1024 * 1024:
        return {"ok": False, "error": "图片格式不支持或文件过大（上限 6MB）"}
    prompt = ("请识别这张微积分教材截图中的题目，只返回可直接粘贴到题目输入框的纯文本。"
              "保留题号、小问、函数、上下标、根号、分式和积分等数学信息；"
              "不要解题，不要添加解释。如果图片中有多道题，请按原顺序分行列出。")
    content = [{"type": "text", "text": prompt},
               {"type": "image_url", "image_url": {"url": image_data_url}}]
    try:
        r = call_model([{"role": "system", "content": "你是严谨的数学题目 OCR 助手。"},
                        {"role": "user", "content": content}])
    except Exception as e:
        return {"ok": False, "error": f"图片识别失败：{e}"}
    answer = (r.get("choices") or [{}])[0].get("message", {}).get("content", "").strip()
    if not answer:
        return {"ok": False, "error": "没有识别出题目，请换一张清晰截图"}
    return {"ok": True, "question": answer,
            "meta": {"model": r.get("model", CFG["model"]), "mode": "extract"}}


# ---------- 限额与预算 ----------
def _state():
    try:
        return json.load(open(STATE_PATH, encoding="utf-8"))
    except Exception:
        return {}


def _save(st):
    with open(STATE_PATH, "w", encoding="utf-8") as f:
        json.dump(st, f, ensure_ascii=False)


def check_quota(ip: str):
    today = time.strftime("%Y-%m-%d")
    st = _state()
    if st.get("day") != today:
        st = {"day": today, "ips": {}, "cny": 0.0, "count": 0}
    used_ip = st["ips"].get(ip, 0)
    if used_ip >= CFG["per_ip_per_day"]:
        return False, f"今天这台设备的额度（{CFG['per_ip_per_day']} 题）用完了，明天再来。", st
    if st["cny"] >= CFG["daily_budget_cny"]:
        return False, f"今日全站额度（¥{CFG['daily_budget_cny']}）已用完，明天恢复。", st
    return True, "", st


def record(ip: str, usage: dict, st: dict):
    p = CFG["price_usd_per_mtok"]
    hit = usage.get("prompt_cache_hit_tokens", 0)
    miss = usage.get("prompt_cache_miss_tokens", usage.get("prompt_tokens", 0) - hit)
    cost = (miss / 1e6 * p["input_miss"] + hit / 1e6 * p["input_hit"]
            + usage.get("completion_tokens", 0) / 1e6 * p["output"]) * CFG["usd_to_cny"]
    st["ips"][ip] = st["ips"].get(ip, 0) + 1
    st["cny"] = round(st.get("cny", 0.0) + cost, 6)
    st["count"] = st.get("count", 0) + 1
    _save(st)
    return cost


# ---------- 主流程 ----------
def solve(question: str, section: str = "", page: int = None, ip: str = "local", image: str = "", mode: str = ""):
    if mode == "extract" and image:
        return extract_image(image, section, page)
    question = (question or "").strip()
    if not question:
        return {"ok": False, "error": "题目是空的"}
    if len(question) > CFG["max_question_chars"]:
        return {"ok": False, "error": f"题目太长（上限 {CFG['max_question_chars']} 字）"}
    with _LOCK:
        okq, msg, st = check_quota(ip)
    if not okq:
        return {"ok": False, "error": msg, "quota": True}
    chunks = retrieve(question, section)
    try:
        r = call_model(build_messages(question, section, page, chunks))
    except urllib.error.HTTPError as e:
        detail = e.read().decode("utf-8", "ignore")[:300]
        return {"ok": False, "error": f"模型接口报错 {e.code}：{detail}"}
    except Exception as e:
        return {"ok": False, "error": f"请求失败：{e}"}
    answer = (r.get("choices") or [{}])[0].get("message", {}).get("content", "")
    usage = r.get("usage", {}) or {}
    with _LOCK:
        cost = record(ip, usage, _state() if _state().get("day") == st["day"] else st)
    return {"ok": True, "answer": answer,
            "meta": {"model": r.get("model", CFG["model"]), "cost_cny": round(cost, 5),
                     "tokens": usage, "cited": [f"§{c['sec']} p.{c['page']}" for c in chunks]}}


# ---------- 本地开发服务器 ----------
if __name__ == "__main__":
    from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

    class H(BaseHTTPRequestHandler):
        def _send(self, code, obj):
            b = json.dumps(obj, ensure_ascii=False).encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(b)))
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.end_headers()
            self.wfile.write(b)

        def do_OPTIONS(self):
            self._send(204, {})

        def do_GET(self):
            if self.path.startswith("/health"):
                return self._send(200, {"ok": True, "chunks": len(CHUNKS),
                                        "key": bool(load_key()), "model": CFG["model"]})
            self._send(404, {"ok": False, "error": "not found"})

        def do_POST(self):
            if not self.path.startswith("/solve"):
                return self._send(404, {"ok": False, "error": "not found"})
            try:
                n = int(self.headers.get("Content-Length") or 0)
                d = json.loads(self.rfile.read(n).decode("utf-8"))
            except Exception:
                return self._send(400, {"ok": False, "error": "请求体不是合法 JSON"})
            ip = self.client_address[0]
            try:
                return self._send(200, solve(d.get("question", ""), d.get("section", ""),
                                             d.get("page"), ip, d.get("image", ""), d.get("mode", "")))
            except Exception:
                traceback.print_exc()
                return self._send(500, {"ok": False, "error": "服务器内部错误"})

        def log_message(self, *a):
            pass

    port = int(os.environ.get("PORT", "8787"))
    print(f"微积分助手服务端已启动: http://127.0.0.1:{port}  (教材块 {len(CHUNKS)}，key {'已加载' if load_key() else '缺失'})")
    ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
