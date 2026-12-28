/* =========================================================
   كارت واحد لكل حاجة على المنصة: كورس، باقة، حصة فردية، امتحان.
   الشكل الرسمي: غلاف جوه الكارت، الاسم، شيب (حالة/سعر)، سطر أو
   اتنين معلومات بأيقونات، وصف قصير، وزرار بعرض الكارت.
   كل صفحة بتعرض منتجات بتبني الكارت من هنا — مفيش تصميم تاني.
   ========================================================= */
(function () {
  "use strict";
  const esc = s => (window.UI && UI.esc) ? UI.esc(s) : String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const icon = n => (window.UI && UI.icon) ? UI.icon(n) : "";

  function coverHTML(o) {
    const inner = o.cover
      ? `<img src="${esc(o.cover)}" alt="${esc(o.title || "")}" loading="lazy">`
      : `<div class="prod-cover-fallback">${icon(o.coverIcon || "books")}<span class="pcf-kind">${esc(o.coverKind || "")}</span><span class="pcf-title">${esc(o.title || "")}</span></div>`;
    return o.href
      ? `<a class="prod-cover" href="${esc(o.href)}" aria-label="${esc(o.title || "")}">${inner}</a>`
      : `<div class="prod-cover">${inner}</div>`;
  }

  function chipHTML(c) {
    if (!c || (!c.text && !c.icon)) return "";
    return `<span class="prod-chip${c.cls ? " " + c.cls : ""}">${c.icon ? icon(c.icon) : ""}${esc(c.text || "")}</span>`;
  }

  function metaHTML(rows) {
    const list = (rows || []).filter(r => r && (r.text || r.icon));
    if (!list.length) return "";
    return `<div class="prod-meta">${list.map(r =>
      `<span class="prod-meta-row">${r.icon ? icon(r.icon) : ""}<span>${esc(r.text || "")}</span></span>`).join("")}</div>`;
  }

  function ctasHTML(o) {
    const list = [o.cta, o.cta2].filter(Boolean);
    if (!list.length) return "";
    return `<div class="prod-actions">${list.map(c =>
      `<a class="btn ${c.cls || "btn-brand"} btn-block${c.muted ? " is-muted" : ""}" href="${esc(c.href || "#")}">${esc(c.label || "")}</a>`).join("")}</div>`;
  }

  function render(o) {
    o = o || {};
    /* نسخة صفّية للوحات التحكم: نفس المحتوى (غلاف، اسم، شيب، معلومات) + أزرار إدارة */
    if (o.variant === "row") {
      return `<div class="admin-item pc-row"${o.id ? ` id="${esc(o.id)}"` : ""}>
        <div class="pc-row-cover">${o.cover ? `<img src="${esc(o.cover)}" alt="">` : icon(o.coverIcon || "books")}</div>
        <div class="t">
          <h4>${esc(o.title || "")}</h4>
          ${o.chip ? `<div class="pc-row-chip">${chipHTML(o.chip)}</div>` : ""}
          <div class="s">${(o.meta || []).map(m => esc(m && m.text || "")).filter(Boolean).join(" · ")}</div>
        </div>
        ${o.actions ? `<div class="row-actions">${o.actions}</div>` : ""}
      </div>`;
    }
    return `<article class="prod-card${o.cls ? " " + o.cls : ""}"${o.id ? ` id="${esc(o.id)}"` : ""}>
      ${coverHTML(o)}
      <h3 class="prod-title">${o.href ? `<a href="${esc(o.href)}">${esc(o.title || "")}</a>` : esc(o.title || "")}</h3>
      <div class="prod-body">${metaHTML(o.meta)}${chipHTML(o.chip)}</div>
      ${o.desc ? `<p class="prod-desc">${esc(o.desc)}</p>` : ""}
      ${ctasHTML(o)}
    </article>`;
  }

  window.ProductCard = { render, coverHTML, chipHTML, metaHTML };
})();
