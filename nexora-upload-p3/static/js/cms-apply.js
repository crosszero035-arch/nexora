function nxApply(doc, ops) {
  var n = 0, css = {all: "", tablet: "", mobile: ""};
  var st = doc.createElement("style");
  st.textContent = "@keyframes nxfade{from{opacity:0}}@keyframes nxslide{from{opacity:0;transform:translateY(40px)}}@keyframes nxzoom{from{opacity:0;transform:scale(.85)}}";
  doc.head.appendChild(st);
  ops.forEach(function (o) {
    var e = doc.querySelector(o.s);
    if (!e || (o.o !== undefined && e.textContent.trim().slice(0, 30) !== o.o)) return;
    if (o.k === "text") e.textContent = o.v;
    else if (o.k === "src") { e.removeAttribute("srcset"); e.setAttribute("src", o.v); }
    else if (o.k === "alt" || o.k === "href") e.setAttribute(o.k, o.v);
    else if (o.k === "hide") e.style.setProperty("display", "none", "important");
    else if (o.k === "show") e.style.removeProperty("display");
    else if (o.k === "del") e.remove();
    else if (o.k === "dup") {
      var c = e.cloneNode(true);
      [c].concat([].slice.call(c.querySelectorAll("*"))).forEach(function (x) { x.removeAttribute("id"); x.removeAttribute("data-nx"); });
      e.after(c);
    }
    else if (o.k === "up" && e.previousElementSibling) e.previousElementSibling.before(e);
    else if (o.k === "down" && e.nextElementSibling) e.nextElementSibling.after(e);
    else if (o.k === "css") {
      if (!e.dataset.nx) e.dataset.nx = ++n;
      css[o.d] += '[data-nx="' + e.dataset.nx + '"]{' + o.p + ":" + o.v + " !important}";
    }
  });
  st.textContent += css.all + "@media(max-width:1024px){" + css.tablet + "}@media(max-width:640px){" + css.mobile + "}";
}
