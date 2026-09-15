# -*- coding: utf-8 -*-
# 微积分助手 · 腾讯云 SCF 函数（Web 函数专用版，无 f-string）
# 部署：上传 zip（含 index.py + sections.json + scf_bootstrap）→ 部署
# 环境变量: DEEPSEEK_API_KEY (必填)
import json, os, time, math, re, urllib.request, urllib.error, base64

CFG = {"model": os.environ.get("MODEL", "deepseek-v4-flash"),
       "thinking": "enabled", "reasoning_effort": "low", "max_tokens": 8000,
       "top_k_chunks": 4, "per_ip_per_day": 30, "daily_budget_cny": 5.0}

SYS = ("你是「微积分助手」，给使用 Thomas' Calculus 14e 教材的中文大一学生讲题。"
       "1. 全程中文，分步推导，每一步说明依据。"
       "2. 结构：**思路** → **步骤** → **检验**。"
       "3. 公式用 LaTeX：行内 $...$，独立 $$...$$。"
       "4. 有【教材定位】就用该节术语讲，注明「见教材 §x.x（p.xxx）」。"
       "5. 【教材原文摘录】只用来对齐术语/定义/顺序；数学以你自己推导为准。摘录没说的事就说「教材这节没有讲到」。"
       "6. 结尾不要客套话。")

STOP = set("the a an of to in and or for with on at by is are was were be been "
           "this that these those from as it its if then than so such not no do does "
           "did can could would should may might we you they he she i find show use "
           "using given let value values".split())

_bucket = {}
_budget = {}
_data = None

def load_data():
    global _data
    if _data is not None: return _data
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sections.json")
    if os.path.exists(p):
        _data = json.load(open(p, encoding="utf-8"))
    else:
        _data = {"chunks": [], "meta": {"chunk_count": 0}}
    return _data

def tokens(s):
    s = s.lower()
    s = re.sub(r"\$[^$]*\$", lambda m: " " + m.group(0).strip("$") + " ", s)
    en = re.findall(r"[a-z]{3,}", s)
    sym = re.findall(r"(?:lim|sin|cos|tan|log|ln|exp|integral|derivative|"
                     r"continuous|limit|tangent|asymptote|domain|range|"
                     r"inverse|hyperbolic|trigonometric)", s)
    return [w for w in en + sym if w not in STOP]

def retrieve(question, section="", k=None):
    k = k or CFG["top_k_chunks"]
    chunks = load_data()["chunks"]
    picked, seen = [], set()
    def add(ch):
        key = (ch["sec"], ch["page"])
        if key not in seen:
            seen.add(key); picked.append(ch)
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
            low = c["text"].lower(); sc = 0.0
            for w in qs:
                if w in low: sc += math.log(1 + len(chunks) / (1 + df.get(w, 1)))
            if c["sec"] and section and c["sec"] == section: sc *= 1.15
            if sc > 0: scored.append((sc, c))
        for _, c in sorted(scored, key=lambda x: -x[0])[:k*2]: add(c)
    if section:
        for c in chunks:
            if c["sec"] == section: add(c); break
    return picked[:k]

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

def extract_image(image_data_url):
    if not isinstance(image_data_url, str) or not image_data_url.startswith("data:image/") or len(image_data_url) > 8 * 1024 * 1024:
        return {"ok": False, "error": "图片格式不支持或文件过大（上限 6MB）"}
    prompt = ("请识别这张微积分教材截图中的题目，只返回可直接粘贴到题目输入框的纯文本。"
              "保留题号、小问、函数、上下标、根号、分式和积分等数学信息；"
              "不要解题，不要添加解释。如果图片中有多道题，请按原顺序分行列出。")
    msgs = [{"role": "system", "content": "你是严谨的数学题目 OCR 助手。"},
            {"role": "user", "content": [{"type": "text", "text": prompt},
              {"type": "image_url", "image_url": {"url": image_data_url}}]}]
    try:
        r = call_ds(msgs)
    except urllib.error.HTTPError as e:
        detail = e.read().decode("utf-8", "ignore")[:200]
        return {"ok": False, "error": "图片识别接口报错 " + str(e.code) + "：" + detail}
    except Exception as e:
        return {"ok": False, "error": "图片识别失败：" + str(e)}
    answer = (r.get("choices") or [{}])[0].get("message", {}).get("content", "").strip()
    if not answer:
        return {"ok": False, "error": "没有识别出题目，请换一张清晰截图"}
    return {"ok": True, "question": answer,
            "meta": {"model": r.get("model", CFG["model"]), "mode": "extract"}}

def calc_cost(usage):
    p = {"input_miss": 0.22, "input_hit": 0.007, "output": 0.66}
    hit = usage.get("prompt_cache_hit_tokens", 0)
    miss = usage.get("prompt_cache_miss_tokens", usage.get("prompt_tokens", 0) - hit)
    return (miss/1e6*p["input_miss"] + hit/1e6*p["input_hit"]
            + usage.get("completion_tokens",0)/1e6*p["output"]) * 7.2

def main_handler(event, context):
    method = (event.get("httpMethod") or "GET").upper()
    if method == "OPTIONS":
        return _resp(204, "")
    path = event.get("path") or "/"
    if method == "GET" and path in ("/", "/health"):
        return _resp(200, {"ok": True, "name": "calc-helper",
                           "chunks": load_data()["meta"]["chunk_count"]})
    if method != "POST":
        return _resp(405, {"error": "只支持 POST 请求"})

    body = event.get("body") or "{}"
    if event.get("isBase64Encoded"):
        try: body = base64.b64decode(body).decode("utf-8")
        except Exception: body = "{}"
    try:
        data = json.loads(body) if isinstance(body, str) else (body or {})
    except Exception:
        return _resp(400, {"error": "请求格式错误"})

    ip = _get_ip(event)
    now = int(time.time())
    min_key = "m:" + str(ip) + ":" + str(now // 60)
    day_key = "d:" + str(ip) + ":" + str(now // 86400)
    _bucket[min_key] = _bucket.get(min_key, 0) + 1
    _bucket[day_key] = _bucket.get(day_key, 0) + 1
    if _bucket[min_key] > 5:
        return _resp(429, {"error": "提问太频繁，每分钟最多 5 次"})
    if _bucket[day_key] > CFG["per_ip_per_day"]:
        return _resp(429, {"error": "今日提问次数用完啦（30 题/人），明天再来～"})

    today = now // 86400
    if _budget.get("d") != today:
        _budget.clear()
        _budget["d"] = today
    if _budget.get("cny", 0) >= CFG["daily_budget_cny"]:
        return _resp(429, {"error": "今日全站额度（¥5.0）已用完，明天恢复～"})

    question = str(data.get("question") or "").strip()
    section = str(data.get("section") or "").strip()
    page = data.get("page")
    if str(data.get("mode") or "") == "extract" and data.get("image"):
        return _resp(200, extract_image(data.get("image")))
    if not question:
        return _resp(400, {"error": "题目不能为空"})

    chunks = retrieve(question, section)
    if section:
        if page:
            sec_label = "教材 §" + section + "（p." + str(page) + "）"
        else:
            sec_label = "教材 §" + section
    else:
        sec_label = "（学生未指定章节）"

    parts = []
    for c in chunks:
        parts.append("[教材 §" + c["sec"] + " " + c["title"] + "（p." + str(c["page"]) + "）]")
        parts.append(c["text"][:2600])
    ctx = "\n\n".join(parts)

    msgs = [{"role": "system", "content": SYS},
            {"role": "user", "content": "【教材定位】" + sec_label
             + "\n\n【教材原文摘录】（仅供参考，符号可能有误）\n" + ctx
             + "\n\n【学生问题】\n" + question + "\n\n请按要求的固定结构作答。"}]
    try:
        r = call_ds(msgs)
    except urllib.error.HTTPError as e:
        detail = e.read().decode("utf-8", "ignore")[:200]
        return _resp(502, {"error": "AI 接口报错 " + str(e.code) + "：" + detail})
    except Exception as e:
        return _resp(502, {"error": "请求失败：" + str(e)})

    answer = (r.get("choices") or [{}])[0].get("message", {}).get("content", "").strip()
    usage = r.get("usage") or {}
    cost = calc_cost(usage)
    _budget["cny"] = _budget.get("cny", 0) + cost
    _budget["count"] = _budget.get("count", 0) + 1

    cited = ["§" + c["sec"] + " p." + str(c["page"]) for c in chunks]
    return _resp(200, {"ok": True, "answer": answer,
                       "meta": {"model": r.get("model", CFG["model"]),
                                "cost_cny": round(cost, 5), "cited": cited}})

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
