import os, zipfile, py_compile, shutil, base64, json

ROOT = os.path.dirname(os.path.abspath(__file__))   # 构建脚本所在目录＝项目根（原版硬编码 D:\WYH\微积分助手，换个副本就会读到旧 handler）
handler_path = os.path.join(ROOT, "server", "handler_nofstr.py")
handler = open(handler_path, encoding="utf-8").read()

# 编码前端文件
frontend_files = {}
for root, dirs, fnames in os.walk(ROOT):
    for f in fnames:
        full = os.path.join(root, f)
        rel = os.path.relpath(full, ROOT).replace(os.sep, "/")
        if rel.startswith("server/") or rel.startswith("_") or rel.startswith("DEP") or rel.startswith("pack") or "node_modules" in rel or rel.startswith(".git/"):
            continue
        if rel in ("前端部署.zip", "啟動.cmd", "启动.cmd", "打包_deploy.cmd", "build_embedded.py", "HANDOFF.md", ".gitignore"):
            continue
        try:
            with open(full, "rb") as fp:
                frontend_files[rel] = base64.b64encode(fp.read()).decode()
        except:
            pass

print(f"内嵌 {len(frontend_files)} 个文件")

ff_json = json.dumps(frontend_files, ensure_ascii=False)

serve_func = f"""# ---- 内嵌静态文件 ----
import base64 as _b64, json as _json
_FILES = _json.loads({json.dumps(ff_json, ensure_ascii=False)})

def _serve(path):
    p = path.strip("/")
    if not p:
        p = "index.html"
    if p == "health":
        return 200, {{"Content-Type": "application/json"}}, _json.dumps({{"ok": True}})
    if p not in _FILES:
        return 404, {{"Content-Type": "text/plain"}}, "Not Found"
    raw = _b64.b64decode(_FILES[p])
    ctype = "text/html; charset=utf-8"
    if p.endswith(".css"): ctype = "text/css; charset=utf-8"
    elif p.endswith(".js"): ctype = "application/javascript; charset=utf-8"
    elif p.endswith(".json"): ctype = "application/json"
    elif p.endswith(".woff2"): ctype = "font/woff2"
    body = raw.decode("utf-8") if isinstance(raw, bytes) else raw
    return 200, {{"Content-Type": ctype, "Cache-Control": "max-age=86400"}}, body
"""

# 修改 main_handler：先判断静态文件，再走解题逻辑；返回前清理重复头
lines = handler.split("\n")
new_lines = []
in_main = False
patched_serve = False
patched_return = False

for line in lines:
    stripped = line.strip()
    
    if stripped.startswith("def main_handler(event, context):"):
        in_main = True
    
    # 在 path = event.get 后面插入静态文件判断
    if in_main and not patched_serve and "path = event.get" in line:
        new_lines.append('    path = event.get("path") or "/"')
        new_lines.append('    if path == "/":')
        new_lines.append('        path = "/index.html"')
        new_lines.append('    if path.startswith("/solve") or path.startswith("/solve?"):')
        new_lines.append('        pass')
        new_lines.append('    else:')
        new_lines.append('        status, hdrs, body = _serve(path)')
        new_lines.append('        # 返回时只包含自己设的头，不含重复')
        new_lines.append('        return _resp_serve(status, hdrs, body)')
        new_lines.append('    # 原有解题逻辑')
        patched_serve = True
        continue

    # 替换 _resp 引用——需要在文件末尾加一个 _resp_serve 函数
    # 加一个标记
    new_lines.append(line)

# 在文件末尾加 _resp_serve 函数（避免与原有 _resp 混淆）
new_lines.append('''
def _resp_serve(status, hdrs, body):
    """返回静态文件，只保留自己设的 headers"""
    return {
        "statusCode": status,
        "headers": hdrs,
        "body": body,
        "isBase64Encoded": False,
    }
''')

modified_handler = "\n".join(new_lines)
full_code = serve_func + "\n" + modified_handler

os.chdir(ROOT)
with open("index.py", "w", encoding="utf-8") as f:
    f.write(full_code)
py_compile.compile("index.py", dfile="index.py")
print("语法正确，大小:", round(os.path.getsize("index.py")/1024, 1), "KB")

shutil.copy("server/sections.json", "sections.json")
with zipfile.ZipFile("DEPLOY_EMBEDDED.zip", "w", zipfile.ZIP_DEFLATED) as z:
    z.write("index.py")
    z.write("sections.json")
print("DEPLOY_EMBEDDED.zip:", round(os.path.getsize("DEPLOY_EMBEDDED.zip")/1024, 1), "KB")
os.remove("index.py"); os.remove("sections.json")
print("完成!")
