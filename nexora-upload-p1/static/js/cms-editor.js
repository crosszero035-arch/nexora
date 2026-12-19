var $ = function (i) { return document.getElementById(i); }, f = $("f"), ops = [], redo = [], sel = null, path = "/", timer;
function doc() { return f.contentDocument; }
function selector(e) {
  var parts = [];
  while (e && e.tagName !== "BODY") {
    if (e.id) { parts.unshift("#" + CSS.escape(e.id)); return parts.join(">"); }
    var i = 1, s = e; while ((s = s.previousElementSibling)) if (s.tagName === e.tagName) i++;
    parts.unshift(e.tagName.toLowerCase() + ":nth-of-type(" + i + ")"); e = e.parentElement;
  }
  return ["body"].concat(parts).join(">");
}
function api(body) {
  return fetch("/cms/api", {method: "POST", headers: {"Content-Type": "application/json", "X-CSRF-Token": TOKEN}, body: JSON.stringify(body)})
    .then(function (r) { if (!r.ok) throw r.status; $("msg").textContent = {save: "Draft saved", publish: "Published", discard: "Draft discarded", restore: "Version restored to draft"}[body.action]; })
    .catch(function () { $("msg").textContent = "Not saved. Reload the editor, sign in again and check links or styles."; });
}
function save(action) { clearTimeout(timer); return api({path: path, action: action, ops: ops}); }
function changed() { clearTimeout(timer); timer = setTimeout(function () { save("save"); }, 1000); }
function reload() { sel = null; $("props").textContent = "Click anything on the page to edit it."; f.src = path + "?cms=1&t=" + Date.now(); }
function open_() {
  fetch("/cms/api?path=" + encodeURIComponent(path)).then(function (r) { return r.json(); }).then(function (d) {
    ops = d.ops; redo = [];
    $("vers").replaceChildren(new Option("Restore version", ""), ...d.versions.map(function (v) { return new Option(v.slice(2), v); }));
    reload();
  });
}
function add(k, v, extra) {
  var o = Object.assign({s: selector(sel), k: k, v: v}, extra);
  if (k === "text" || k === "del" || k === "dup" || k === "up" || k === "down") o.o = sel.textContent.trim().slice(0, 30);
  ops.push(o); redo = []; changed();
  if (k === "text") sel.textContent = v;
  else if (k === "src" || k === "href" || k === "alt") sel.setAttribute(k, v);
  else reload();
  if (k === "src") sel.removeAttribute("srcset");
}
function field(label, value, fn, list) {
  var l = document.createElement("label"), i = document.createElement("input");
  l.textContent = label; i.value = value || ""; if (list) i.setAttribute("list", list);
  i.onchange = function () { fn(i.value); }; l.appendChild(i); $("props").appendChild(l); return i;
}
function button(label, fn) { var b = document.createElement("button"); b.textContent = label; b.onclick = fn; $("props").appendChild(b); }
function select(e) {
  if (sel) sel.style.outline = "";
  sel = e; e.style.outline = "2px solid #d4af5a"; $("props").textContent = e.tagName.toLowerCase() + " " + e.className;
  if (!e.children.length && e.tagName !== "IMG") field("Text", e.textContent, function (v) { add("text", v); });
  if (e.tagName === "A") field("Link", e.getAttribute("href"), function (v) { add("href", v); });
  if (e.tagName === "IMG") {
    field("Image (pick or paste)", e.getAttribute("src"), function (v) { add("src", v); }, "imgs");
    field("Alt text", e.alt, function (v) { add("alt", v); });
    var up = field("Upload image", "", function () {}); up.type = "file";
    up.onchange = function () {
      var d = new FormData(); d.append("file", up.files[0]);
      fetch("/cms/upload", {method: "POST", headers: {"X-CSRF-Token": TOKEN}, body: d}).then(function (r) { return r.json(); })
        .then(function (j) { if (j.url) add("src", j.url); else $("msg").textContent = j.error; });
    };
  }
  ["color", "background-color", "background-image", "font-family", "font-size", "font-weight", "line-height", "letter-spacing", "text-align",
   "width", "height", "padding", "margin", "border-radius", "opacity", "object-fit", "translate", "scale", "animation"].forEach(function (p) {
    var last = ops.filter(function (o) { return o.k === "css" && o.p === p && o.d === $("dev").value && doc().querySelector(o.s) === e; }).pop();
    var i = field(p, last && last.v, function (v) { add("css", v, {p: p, d: $("dev").value}); });
    i.placeholder = {translate: "10px -20px", scale: "1.1", animation: "nxfade 1s ease 0.2s both (or nxslide, nxzoom)"}[p] || f.contentWindow.getComputedStyle(e).getPropertyValue(p);
  });
  [["Duplicate", "dup"], ["Move up", "up"], ["Move down", "down"], ["Hide", "hide"], ["Delete", "del"]].forEach(function (a) { button(a[0], function () { add(a[1], ""); }); });
  button("Select parent", function () { if (e.parentElement && e.parentElement !== doc().body) select(e.parentElement); });
}
function layers() {
  $("layers").textContent = "";
  doc().querySelectorAll("header,nav,main>*,main section>*,footer").forEach(function (e) {
    var d = document.createElement("div"), h = e.querySelector("h1,h2,h3"), hidden = e.style.display === "none";
    d.textContent = (e.closest("main section") === e ? "" : "· ") + (h ? h.textContent : e.className || e.tagName.toLowerCase()) + (hidden ? " (hidden, click to show)" : "");
    d.onclick = function () { sel = e; if (hidden) add("show", ""); else { e.scrollIntoView({block: "center"}); select(e); } };
    $("layers").appendChild(d);
  });
}
f.onload = function () {
  nxApply(doc(), ops); layers();
  doc().addEventListener("click", function (ev) { ev.preventDefault(); ev.stopPropagation(); select(ev.target); }, true);
  doc().addEventListener("submit", function (ev) { ev.preventDefault(); }, true);
};
$("page").onchange = function () { var next = this.value; save("save").then(function () { path = next; open_(); }); };
$("dev").onchange = function () { f.style.width = {all: "100%", tablet: "820px", mobile: "390px"}[this.value]; if (sel) select(sel); };
$("undo").onclick = function () { if (ops.length) { redo.push(ops.pop()); changed(); reload(); } };
$("redo").onclick = function () { if (redo.length) { ops.push(redo.pop()); changed(); reload(); } };
$("save").onclick = function () { save("save"); };
$("pub").onclick = function () { save("publish"); };
$("discard").onclick = function () { clearTimeout(timer); api({path: path, action: "discard"}).then(open_); };
$("vers").onchange = function () { if (this.value) { clearTimeout(timer); api({path: path, action: "restore", version: this.value}).then(open_); } };
open_();
