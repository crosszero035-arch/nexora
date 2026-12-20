"""NEXORA visual editor: draft/publish layer over the existing templates."""
import json, os, re, time
from flask import request, session, render_template, jsonify, abort

KINDS = {"text", "src", "alt", "href", "css", "hide", "show", "del", "dup", "up", "down"}
PROPS = {"color", "background-color", "background-image", "font-family", "font-size", "font-weight",
         "line-height", "letter-spacing", "text-align", "width", "height", "padding", "margin",
         "border-radius", "opacity", "object-fit", "translate", "scale", "animation", "display"}

def safe_url(v):
    v = v.strip()
    return v.startswith(("/", "#", "http://", "https://", "mailto:", "tel:")) and not v.startswith("//")

def clean(ops):
    if not isinstance(ops, list) or len(ops) > 2000:
        abort(400)
    for o in ops:
        if not isinstance(o, dict) or o.get("k") not in KINDS or not isinstance(o.get("s"), str):
            abort(400)
        v = str(o.get("v", ""))
        if o["k"] in ("src", "href") and not safe_url(v):
            abort(400, "Unsafe link")
        if o["k"] == "css" and (o.get("p") not in PROPS or o.get("d") not in ("all", "tablet", "mobile")
                                or re.search(r"[<>{};]|expression|javascript:", v)):
            abort(400, "Unsafe style")
    return ops

def register(app, query, execute, admin_required, save_upload, csrf_token):
    with app.app_context():
        execute("CREATE TABLE IF NOT EXISTS cms_docs (path TEXT, state TEXT, data TEXT, PRIMARY KEY (path, state))")

    def load(path, state):
        row = query("SELECT data FROM cms_docs WHERE path=? AND state=?", (path, state), one=True)
        return json.loads(row["data"]) if row else None

    def store(path, state, ops):
        execute("DELETE FROM cms_docs WHERE path=? AND state=?", (path, state))
        execute("INSERT INTO cms_docs (path, state, data) VALUES (?,?,?)", (path, state, json.dumps(ops)))

    @app.route("/cms")
    @admin_required
    def cms_editor():
        pages = ["/", "/about", "/services", "/work", "/pricing", "/team", "/faq", "/contact",
                 "/journal", "/feedback", "/terms-and-conditions"]
        imgs = []
        for folder in ("uploads", "img/work", "img/logo", "img/blobs"):
            d = os.path.join(app.static_folder, folder)
            if os.path.isdir(d):
                imgs += [f"/static/{folder}/{f}" for f in sorted(os.listdir(d)) if f.lower().endswith((".png", ".jpg", ".jpeg", ".webp", ".gif"))]
        return render_template("cms.html", pages=pages, imgs=imgs, token=csrf_token())

    @app.route("/cms/api", methods=["GET", "POST"])
    @admin_required
    def cms_api():
        if request.method == "GET":
            p = request.args["path"]
            draft = load(p, "draft")
            vers = query("SELECT state FROM cms_docs WHERE path=? AND state LIKE ? ORDER BY state DESC", (p, "v:" + "%"))
            return jsonify(ops=draft if draft is not None else load(p, "live") or [], versions=[r["state"] for r in vers][:20])
        b = request.get_json()
        p, action = b["path"], b["action"]
        if action in ("save", "publish"):
            ops = clean(b["ops"])
            store(p, "draft", ops)
            if action == "publish":
                store(p, "live", ops)
                store(p, "v:" + time.strftime("%Y-%m-%d %H:%M:%S"), ops)
        elif action in ("discard", "restore"):
            ops = load(p, "live" if action == "discard" else b["version"]) or []
            store(p, "draft", ops)
        else:
            abort(400)
        return jsonify(ok=True)

    @app.route("/cms/upload", methods=["POST"])
    @admin_required
    def cms_upload():
        try:
            return jsonify(url="/static/" + save_upload(request.files["file"]))
        except (ValueError, KeyError) as e:
            return jsonify(error=str(e)), 400

    @app.after_request
    def inject(resp):
        if (request.method != "GET" or resp.status_code != 200 or resp.mimetype != "text/html"
                or request.path.startswith(("/admin", "/cms", "/static"))
                or (request.args.get("cms") and session.get("admin"))):
            return resp
        ops = load(request.path, "live")
        if ops:
            data = json.dumps(ops).replace("<", "\\u003c")
            tag = f'<script src="/static/js/cms-apply.js"></script><script>nxApply(document,{data})</script></body>'
            resp.set_data(resp.get_data(as_text=True).replace("</body>", tag, 1))
        return resp
