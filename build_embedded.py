import os, zipfile, py_compile, shutil, base64, json

# 读 handler
handler = open(r"D:\WYH\微积分助手\server\handler_nofstr.py", encoding="utf-8").read()

# 编码所有前端文件
frontend_files = {}
for root, dirs, fnames in os.walk(r"D:\WYH\微积分助手"):
    for f in fnames:
        full = os.path.join(root, f)
        rel = os.path.relpath(full, r"D:\WYH\微积分助手").replace(os.sep, "/")
        if rel.startswith("server/") or rel.startswith("_") or rel.startswith("DEP") or rel.startswith("pack") or "node_modules" in rel:
            continue
        if rel in ("前端部署.zip", "啟動.cmd", "打包_deploy.cmd"):
            continue
        try:
            with open(full, "rb") as fp:
                frontend_files[rel] = base64.b64encode(fp.read()).decode()
        except:
            pass

print(f"内嵌前端文件: {len(frontend_files)} 个")

ff_json = json.dumps(frontend_files, ensure_ascii=False)

serve_func = f"""# ---- 内嵌前端静态文件 ----
import base64 as _b64, json as _json
_FILES = _json.loads({json.dumps(ff_json, ensure_ascii=False)})

def _serve(path):
    p = path.strip("/")
    if not p:
        p = "index.html"
    if p == "health":
        return (200, {{"Content-Type": "application/json"}}, _json.dumps({{"ok": True, "name": "calc-helper-embedded", "chunks": len(load_data().get("chunks", []))}}), False)
    if p not in _FILES:
        return (404, {{"Content-Type": "text/plain"}}, "Not Found", False)
    raw = _b64.b64decode(_FILES[p])
    ctype = "text/html; charset=utf-8"
    if p.endswith(".css"):
        ctype = "text/css; charset=utf-8"
    elif p.endswith(".js"):
        ctype = "application/javascript; charset=utf-8"
    elif p.endswith(".json"):
        ctype = "application/json"
    elif p.endswith(".woff2"):
        ctype = "font/woff2"
    body_str = raw.decode("utf-8") if isinstance(raw, bytes) else raw
    return (200, {{"Content-Type": ctype, "Cache-Control": "max-age=86400", "Access-Control-Allow-Origin": "*"}}, body_str, False)
"""

# 修改 main_handler 加入路径判断
lines = handler.split("\n")
new_lines = []
in_main = False
patched = False
for line in lines:
    if line.strip().startswith("def main_handler(event, context):"):
        in_main = True
    if in_main and not patched and "path = event.get" in line:
        new_lines.append('    path = event.get("path") or "/"')
        new_lines.append('    if path == "/": path = "/index.html"')
        new_lines.append('    if path == "/solve" or path.startswith("/solve?"):')
        new_lines.append('        pass  # 走下面的解题逻辑')
        new_lines.append('    elif not path.startswith("/solve"):')
        new_lines.append('        st, hdrs, body, _ = _serve(path)')
        new_lines.append('        return {"statusCode": st, "headers": hdrs, "body": body, "isBase64Encoded": False}')
        new_lines.append('    # 原有解题逻辑')
        patched = True
        continue
    new_lines.append(line)

modified_handler = "\n".join(new_lines)
full_code = serve_func + "\n" + modified_handler

os.chdir(r"D:\WYH\微积分助手")
with open("index.py", "w", encoding="utf-8") as f:
    f.write(full_code)
py_compile.compile("index.py", dfile="index.py")
print("index.py 语法正确，大小:", round(os.path.getsize("index.py") / 1024, 1), "KB")

shutil.copy("server/sections.json", "sections.json")

with zipfile.ZipFile("DEPLOY_EMBEDDED.zip", "w", zipfile.ZIP_DEFLATED) as z:
    z.write("index.py")
    z.write("sections.json")
print("DEPLOY_EMBEDDED.zip:", round(os.path.getsize("DEPLOY_EMBEDDED.zip") / 1024, 1), "KB")
os.remove("index.py")
os.remove("sections.json")
print("完成!")
