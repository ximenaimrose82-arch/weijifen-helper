# -*- coding: utf-8 -*-
# 微积分助手 · 腾讯云 SCF 函数（国内可达转发层）
# 部署方法：云函数(事件函数) Python 3.9 → 执行方法 index.main_handler
# 环境变量: DEEPSEEK_API_KEY (必填)  MODEL (可选, 默认 deepseek-v4-flash)
# 注意：sections.json 必须同目录部署（SCF 打包 zip 上传时包含）
import json, os, time, math, re, urllib.request, urllib.error, base64

CFG = {
    "model": os.environ.get("MODEL", "deepseek-v4-flash"),
    "thinking": "enabled",
    "reasoning_effort": "low",
    "max_tokens": 8000,
    "top_k_chunks": 4,
    "per_ip_per_day": 30,
    "daily_budget_cny": 5.0,
}

SYS = """你是「微积分助手」，给使用 Thomas' Calculus 14e (SI Units / Global Edition) 教材的中文大一学生讲题。

硬性要求：
1. 全程中文讲解，分步推导，每一步都说明依据（用了哪条定理/公式/法则）。
2. 固定结构：**思路** → **步骤**（第 1 步 / 第 2 步 …）→ **检验**（回代或验证）。
3. 数学公式一律用 LaTeX：行内 $...$，独立成行 $$...$$。
4. 如果给了【教材定位】，就用该节的术语和方法讲，并在合适处注明「见教材 §x.x（p.xxx）」。
5. 【教材原文摘录】来自 PDF 文本层自动抽取，公式符号可能有个别编码错误。**它只用来对齐术语、定义与讲解顺序**；数学表述必须以你自己的推导为准，绝不要照抄摘录里可疑的符号。摘录没提到的事就说「教材这节没有讲到」，不要编造教材内容。
6. 如果题目本身有歧义或条件不全，先说明你按什么理解来解。
7. 结尾不要客套话。"""

STOP = set("the a an of to in and or for with on at by is are was were be been this that these those "
           "from as it its if then than so such not no do does did can could would should may might "
           "we you they he she i find show use using given let value values".split())

_bucket = {}
_budget = {}

# ---- 加载教材原文（同目录 sections.json）----
_data = None
def load_data():
    global _data
    if _data is not None:
        return _data
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sections.json")
    if os.path.exists(p):
        _data = json.load(open(p, encoding="utf-8"))
    else:
        _data = {"chunks": [], "meta": {"chunk_count": 0}}
    return _data

# ---- 检索 ----
def tokens(s):
    s = s.lower()
    s = re.sub(r"\$[^$]*\$", lambda m: " " + m.group(0).strip("$") + " ", s)
    en = re.findall(r"[a-z]{3,}", s)
    sym = re.findall(r"(?:lim|sin|cos|tan|log|ln|exp|integral|derivative|continuous|limit|"
                     r"tangent|asymptote|domain|range|inverse|hyperbolic|trigonometric)", s)
    return [w for w in en + sym if w not in STOP]

def retrieve(question, section="", k=None):
    k = k or CFG["top_k_chunks"]
    chunks = load_data()["chunks"]
    picked, seen = [], set()
    def add(ch):
        key = (ch["sec"], ch["page"])
        if key not in seen:
            seen.add(key)
            picked.append(ch)
    if section:
        secs = [c for c in chunks if c["sec"] == section]
        for c in secs[:2]: add(c)
        pool = secs[2:] + [c for c in chunks if c["sec"] != section]
    else:
        pool = chunks
    qs = tokens(question)
    if qs:
        df = {w: sum(1 for c in chunks if w in c["text"].lower()) for w in set(qs)}
        scored = []
        for c in pool:
            low = c["text"].lower()
            sc = 0.0
            for w in qs:
                if w in low:
                    sc += math.log(1 + len(chunks) / (1 + df.get(w, 1)))
            if c["sec"] and section and c["sec"] == section: sc *= 1.15
            if sc > 0: scored.append((sc, c))
        for _, c in sorted(scored, key=lambda x: -x[0])[:k * 2]: add(c)
    if section:
        for c in chunks:
            if c["sec"] == section: add(c); break
    return picked[:k]

# ---- 调用 DeepSeek ----
def call_ds(messages):
    api_key = os.environ.get("DEEPSEEK_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("DEEPSEEK_API_KEY 环境变量未设置")
    payload = {"model": CFG["model"], "messages": messages, "max_tokens": CFG["max_tokens"],
               "stream": False, "thinking": {"type": CFG["thinking"]}}
    if CFG["thinking"] == "enabled" and CFG.get("reasoning_effort"):
        payload["reasoning_effort"] = CFG["reasoning_effort"]
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request("https://api.deepseek.com/chat/completions", data=body,
                                 headers={"Content-Type": "application/json",
                                          "Authorization": "Bearer " + api_key})
    with urllib.request.urlopen(req, timeout=300) as r:
        return json.loads(r.read().decode("utf-8"))

# ---- 计算费用 ----
def calc_cost(usage):
    p = {"input_miss": 0.22, "input_hit": 0.007, "output": 0.66}
    hit = usage.get("prompt_cache_hit_tokens", 0)
    miss = usage.get("prompt_cache_miss_tokens", usage.get("prompt_tokens", 0) - hit)
    return (miss/1e6*p["input_miss"] + hit/1e6*p["input_hit"]
            + usage.get("completion_tokens",0)/1e6*p["output"]) * 7.2

# ---- 主处理函数 ----
def main_handler(event, context):
    method = (event.get("httpMethod") or "GET").upper()
    if method == "OPTIONS":
        return _resp(204, "")
    path = event.get("path") or "/"
    if method == "GET" and path in ("/", "/health"):
        return _resp(200, {"ok": True, "name": "微积分助手-SCF",
                           "chunks": load_data()["meta"]["chunk_count"]})
    if method != "POST":
        return _resp(405, {"error": "只支持 POST 请求"})

    body = event.get("body") or "{}"
    if event.get("isBase64Encoded"):
        try:
            body = base64.b64decode(body).decode("utf-8")
        except Exception: body = "{}"
    try: data = json.loads(body) if isinstance(body, str) else (body or {})
    except Exception: return _resp(400, {"error": "请求格式错误"})

    ip = _get_ip(event)
    now = int(time.time())
    min_key = f"m:{ip}:{now//60}"
    day_key = f"d:{ip}:{now//86400}"
    _bucket[min_key] = _bucket.get(min_key, 0) + 1
    _bucket[day_key] = _bucket.get(day_key, 0) + 1
    if _bucket[min_key] > 5:
        return _resp(429, {"error": "提问太频繁，每分钟最多 5 次，歇会儿再问～"})
    if _bucket[day_key] > CFG["per_ip_per_day"]:
        return _resp(429, {"error": f"今日提问次数用完啦（{CFG['per_ip_per_day']} 题/人），明天再来～"})

    today = now // 86400
    if _budget.get("d") != today:
        _budget.clear(); _budget["d"] = today
    if _budget.get("cny", 0) >= CFG["daily_budget_cny"]:
        return _resp(429, {"error": f"今日全站额度（¥{CFG['daily_budget_cny']}）已用完，明天恢复～"})

    question = str(data.get("question") or "").strip()
    section = str(data.get("section") or "").strip()
    page = data.get("page")
    if not question:
        return _resp(400, {"error": "题目不能为空"})

    chunks = retrieve(question, section)
    sec_label = f"教材 §{section}" + (f"（p.{page}）" if page else "") if section else "（学生未指定章节）"
    ctx = "\n\n".join(f"[教材 §{c['sec']} {c['title']}（p.{c['page']}）]\n{c['text'][:2600]}"
                      for c in chunks)
    msgs = [{"role": "system", "content": SYS},
            {"role": "user", "content": f"【教材定位】{sec_label}\n\n【教材原文摘录】（仅供参考，符号可能有误）\n{ctx}\n\n【学生问题】\n{question}\n\n请按要求的固定结构作答。"}]

    try:
        r = call_ds(msgs)
    except urllib.error.HTTPError as e:
        detail = e.read().decode("utf-8", "ignore")[:200]
        return _resp(502, {"error": f"AI 接口报错 {e.code}：{detail}"})
    except Exception as e:
        return _resp(502, {"error": f"请求失败：{e}"})

    answer = (r.get("choices") or [{}])[0].get("message", {}).get("content", "").strip()
    usage = r.get("usage") or {}
    cost = calc_cost(usage)

    _budget["cny"] = _budget.get("cny", 0) + cost
    _budget["count"] = _budget.get("count", 0) + 1

    return _resp(200, {"ok": True, "answer": answer,
                       "meta": {"model": r.get("model", CFG["model"]),
                                "cost_cny": round(cost, 5),
                                "cited": [f"§{c['sec']} p.{c['page']}" for c in chunks]}})

def _get_ip(event):
    headers = event.get("headers") or {}
    fwd = headers.get("X-Forwarded-For") or headers.get("x-forwarded-for") or "unknown"
    return str(fwd).split(",")[0].strip() or "unknown"

def _resp(status, obj):
    headers = {"Content-Type": "application/json; charset=utf-8",
               "Access-Control-Allow-Origin": "*",
               "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
               "Access-Control-Allow-Headers": "Content-Type"}
    return {"statusCode": status, "headers": headers,
            "body": json.dumps(obj, ensure_ascii=False), "isBase64Encoded": False}
