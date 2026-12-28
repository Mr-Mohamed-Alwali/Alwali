/* =========================================================
   محرّر الألوان — تبويب «الألوان» في لوحة التحكم
   =========================================================
   بيقرأ من PALETTE (assets/js/palette.js) وبيكتب فيه بس.
   معاينة حيّة جنب كل لون، وحفظ بيطبّق على كل الموقع.
   ========================================================= */
(function () {
  "use strict";

  const P = window.PALETTE;
  if (!P) return;

  const THEME_LABEL = { dark: "الوضع الليلي", light: "الوضع النهاري" };
  let theme = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
  let built = false;
  let el = {};

  const iconSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h5v16H4zM9 4h5v16H9z"/><path d="m14 5 4-1 3 15-4 1z"/></svg>';

  /* ---------- بناء الواجهة ---------- */
  function markup() {
    return `
    <div class="pal-top card-panel">
      <div class="section-head" style="margin-bottom:14px">
        <div>
          <h2 style="font-size:1.15rem; margin:0">الألوان</h2>
          <p style="font-size:.84rem; margin:4px 0 0">
            غيّر أي لون في المنصة من هنا — لكل وضع لوحده. اللي بتشوفه في المعاينة بيتطبّق على كل الموقع بعد «حفظ».
          </p>
        </div>
        <div class="pal-seg" role="tablist" aria-label="الوضع">
          <button type="button" data-pal-theme="dark" class="is-active">الوضع الليلي</button>
          <button type="button" data-pal-theme="light">الوضع النهاري</button>
        </div>
      </div>
      <div class="pal-actions">
        <button class="btn btn-primary btn-sm" id="pal-save" disabled>حفظ الألوان</button>
        <button class="btn btn-ghost btn-sm" id="pal-reset-all">رجّع كل الألوان</button>
        <button class="btn btn-ghost btn-sm" id="pal-backup">نسخة احتياطية</button>
        <a class="btn btn-ghost btn-sm" href="index.html" target="_blank" rel="noopener">شوف الموقع</a>
        <span class="muted" id="pal-status" style="font-size:.82rem">بيحمّل…</span>
      </div>
      <div id="pal-warns" class="pal-warns hide"></div>
      <div id="pal-backup-box" class="pal-backup hide">
        <p class="muted" style="font-size:.8rem; margin:0 0 8px">
          انسخ النص ده واحفظه عندك. لو حصل حاجة، الصقه هنا واضغط «استرجاع» وهترجع كل الألوان زي ما هي.
        </p>
        <textarea id="pal-backup-text" class="input pal-ta" dir="ltr" spellcheck="false"></textarea>
        <div class="btn-row" style="margin-top:8px">
          <button class="btn btn-primary btn-sm" id="pal-backup-copy">انسخ</button>
          <button class="btn btn-ghost btn-sm" id="pal-backup-restore">استرجاع من النص</button>
        </div>
      </div>
    </div>
    <div class="pal-layout">
      <div id="pal-groups"></div>
      <aside class="pal-side">
        <div class="pal-pv" id="pal-preview">
          <div class="pal-pv-bar">
            <span>الرئيسية</span><span>الكورسات</span><span>الأسئلة الشائعة</span>
            <b class="pal-pv-navbtn">تسجيل الدخول</b>
          </div>
          <div class="pal-pv-body">
            <div class="pal-pv-kicker">قبل ما تشترك</div>
            <h4 class="pal-pv-h">الجغرافيا — الصف الثاني الثانوي</h4>
            <p class="pal-pv-p">جغرافيا التنمية: السكان والمواد والأنشطة الاقتصادية.</p>
            <article class="prod-card">
              <div class="prod-cover"><div class="prod-cover-fallback">${iconSvg}
                <span class="pcf-kind">كورس</span>
                <span class="pcf-title">الجغرافيا — الصف الثاني الثانوي</span></div></div>
              <h3 class="prod-title">الجغرافيا — الصف الثاني الثانوي</h3>
              <div class="prod-body">
                <div class="prod-meta"><span class="prod-meta-row"><span>١ درس</span></span></div>
                <span class="prod-chip">٢٥٠ جنيه</span>
              </div>
              <div class="prod-actions">
                <a class="btn btn-brand btn-block" href="javascript:void 0">افتح الكورس</a>
                <a class="btn btn-block" href="javascript:void 0">تفاصيل الكورس</a>
              </div>
            </article>
            <div class="pal-pv-tags">
              <span class="pal-tag" style="color:var(--ok); border-color:var(--ok)">مفعّل</span>
              <span class="pal-tag" style="color:var(--warn); border-color:var(--warn)">مستني</span>
              <span class="pal-tag" style="color:var(--danger); border-color:var(--danger)">موقوف</span>
            </div>
          </div>
        </div>
        <p class="muted pal-pv-note">معاينة حيّة — بتتغيّر وانت بتختار اللون.</p>
      </aside>
    </div>`;
  }

  function rowHTML(t) {
    const val = P.draftValue(theme, t.id);
    const over = P.isOverride(theme, t.id);
    if (t.kind === "px") {
      const num = String(val).replace("px", "");
      return `<div class="pal-row" data-id="${t.id}">
        <div class="pal-lab"><b>${t.label}</b><small class="pal-msg"></small></div>
        <div class="pal-ctl">
          <input class="input pal-num" type="number" min="0" max="40" step="1" value="${num}" aria-label="${t.label}">
          <span class="pal-unit">بكسل</span>
          <button type="button" class="pal-rev${over ? "" : " is-off"}" title="رجّع الافتراضي" aria-label="رجّع الافتراضي">↺</button>
        </div>
      </div>`;
    }
    const hex = P.hexOf(theme, t.id, true) || "#000000";
    return `<div class="pal-row" data-id="${t.id}">
      <div class="pal-lab"><b>${t.label}</b><small class="pal-msg"></small></div>
      <div class="pal-ctl">
        <input class="pal-color" type="color" value="${hex}" aria-label="${t.label}">
        <input class="input pal-hex" dir="ltr" spellcheck="false" value="${hex}" aria-label="${t.label} (كود اللون)">
        <button type="button" class="pal-rev${over ? "" : " is-off"}" title="رجّع الافتراضي" aria-label="رجّع الافتراضي">↺</button>
      </div>
    </div>`;
  }

  function groupsHTML() {
    return P.GROUPS.map(g => {
      const items = P.TOKENS.filter(t => t.group === g.id);
      if (!items.length) return "";
      return `<section class="card-panel pal-group" data-group="${g.id}">
        <h3 class="pal-gh">${g.title}</h3>
        ${g.note ? `<p class="pal-gn">${g.note}</p>` : ""}
        <div class="pal-rows">${items.map(rowHTML).join("")}</div>
      </section>`;
    }).join("");
  }

  /* ---------- المعاينة ---------- */
  function paintPreview() {
    if (!el.preview) return;
    const box = el.preview;
    P.TOKENS.forEach(t => {
      const v = P.draftValue(theme, t.id);
      t.vars.forEach(name => box.style.setProperty(name, v));
    });
    box.style.colorScheme = theme;
    box.classList.toggle("is-light", theme === "light");
  }

  /* ---------- الحالة والتحذيرات ---------- */
  function paintStatus() {
    const dirty = P.isDirty();
    if (el.save) el.save.disabled = !dirty;
    if (el.status) {
      el.status.textContent = dirty
        ? "فيه تعديلات لسه ما اتحفظتش"
        : (P.loaded() ? "الألوان المحفوظة هي اللي شغالة دلوقتي" : "بيحمّل الألوان المحفوظة…");
      el.status.classList.toggle("is-dirty", dirty);
    }
  }

  function paintWarnings() {
    const list = P.problems(theme);
    const box = el.warns;
    if (box) {
      if (!list.length) box.classList.add("hide");
      else {
        box.classList.remove("hide");
        box.innerHTML = `<b>⚠ التباين ضعيف في ${list.length} ${list.length === 1 ? "حالة" : "حالات"} — النص ممكن يبقى صعب يتقري:</b>
          <ul>${list.map(p => `<li>${p.label} — ${p.ratio}:1 (الحد ${p.min}:1)</li>`).join("")}</ul>`;
      }
    }
    document.querySelectorAll(".pal-row").forEach(row => {
      const id = row.dataset.id;
      const msg = row.querySelector(".pal-msg");
      if (!msg) return;
      const hit = list.filter(p => p.id === id || p.on === id);
      row.classList.toggle("is-weak", hit.length > 0);
      msg.textContent = hit.length ? "تباين ضعيف" : "";
    });
  }

  function repaint(what) {
    paintPreview();
    paintStatus();
    paintWarnings();
    if (what === "load") {
      el.groups.innerHTML = groupsHTML();
      paintWarnings();
    }
    document.querySelectorAll(".pal-row").forEach(row => {
      const t = P.TOKENS.find(x => x.id === row.dataset.id);
      if (!t) return;
      const rev = row.querySelector(".pal-rev");
      if (rev) rev.classList.toggle("is-off", !P.isOverride(theme, t.id));
    });
  }

  /* ---------- الأحداث ---------- */
  function bind() {
    el.groups.addEventListener("input", e => {
      const row = e.target.closest(".pal-row");
      if (!row) return;
      const t = P.TOKENS.find(x => x.id === row.dataset.id);
      if (!t) return;

      if (e.target.classList.contains("pal-color")) {
        const v = e.target.value;
        if (P.set(theme, t.id, v)) {
          const hexInput = row.querySelector(".pal-hex");
          if (hexInput) hexInput.value = P.hexOf(theme, t.id, true) || v;
          row.querySelector(".pal-hex").classList.remove("is-bad");
          repaint();
        }
        return;
      }
      if (e.target.classList.contains("pal-hex")) {
        const raw = e.target.value.trim();
        if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(raw)) {
          P.set(theme, t.id, raw);
          const hex = P.hexOf(theme, t.id, true);
          e.target.value = hex || raw;
          e.target.classList.remove("is-bad");
          const picker = row.querySelector(".pal-color");
          if (picker && hex) picker.value = hex;
          repaint();
        } else {
          e.target.classList.add("is-bad");
        }
        return;
      }
      if (e.target.classList.contains("pal-num")) {
        const n = Number(e.target.value);
        if (Number.isFinite(n) && n >= 0 && n <= 40) {
          P.set(theme, t.id, n + "px");
          e.target.classList.remove("is-bad");
          repaint();
        } else {
          e.target.classList.add("is-bad");
        }
      }
    });

    el.groups.addEventListener("click", e => {
      const rev = e.target.closest(".pal-rev");
      if (!rev) return;
      const row = rev.closest(".pal-row");
      P.revert(theme, row.dataset.id);
      const t = P.TOKENS.find(x => x.id === row.dataset.id);
      const fresh = document.createElement("div");
      fresh.innerHTML = rowHTML(t);
      row.replaceWith(fresh.firstElementChild);
      repaint();
    });

    document.querySelectorAll("[data-pal-theme]").forEach(b => {
      b.onclick = () => {
        theme = b.dataset.palTheme;
        document.querySelectorAll("[data-pal-theme]").forEach(x => x.classList.toggle("is-active", x === b));
        el.groups.innerHTML = groupsHTML();
        repaint();
      };
    });

    el.save.onclick = async () => {
      el.save.disabled = true;
      const txt = el.save.textContent;
      el.save.textContent = "بيحفظ…";
      try {
        await P.save();
        UI.toast("اتحفظ ✅ — الألوان اتطبّقت على الموقع", "ok");
        repaint("load");
      } catch (err) {
        UI.toast(err.message || "مش قادر أحفظ", "err");
      } finally {
        el.save.textContent = txt;
        paintStatus();
      }
    };

    el.resetAll.onclick = () => {
      if (!confirm("ترجّع كل الألوان لأصلها في " + THEME_LABEL[theme] + " وباقي الأوضاع؟ (مش هيتحفظ غير لما تدوس «حفظ الألوان»)")) return;
      P.revertAll();
      el.groups.innerHTML = groupsHTML();
      repaint();
    };

    el.backup.onclick = () => {
      el.backupBox.classList.toggle("hide");
      if (!el.backupBox.classList.contains("hide")) el.backupText.value = P.exportText();
    };
    el.backupCopy.onclick = async () => {
      const txt = P.exportText();
      el.backupText.value = txt;
      try {
        await navigator.clipboard.writeText(txt);
        UI.toast("اتنسخ ✅", "ok");
      } catch (e) {
        el.backupText.select();
        UI.toast("اختار النص وانسخه بالكيبورد", "err");
      }
    };
    el.backupRestore.onclick = () => {
      try {
        P.importText(el.backupText.value);
        el.groups.innerHTML = groupsHTML();
        repaint();
        UI.toast("اتقرأ ✅ — دوس «حفظ الألوان» عشان يتطبّق", "ok");
      } catch (err) {
        UI.toast(err.message, "err");
      }
    };
  }

  /* ---------- الدخول ---------- */
  window.loadPaletteEditor = function () {
    const host = document.getElementById("palette-root");
    if (!host) return;
    if (!built) {
      host.innerHTML = markup();
      el = {
        groups: document.getElementById("pal-groups"),
        preview: document.getElementById("pal-preview"),
        save: document.getElementById("pal-save"),
        resetAll: document.getElementById("pal-reset-all"),
        backup: document.getElementById("pal-backup"),
        backupBox: document.getElementById("pal-backup-box"),
        backupText: document.getElementById("pal-backup-text"),
        backupCopy: document.getElementById("pal-backup-copy"),
        backupRestore: document.getElementById("pal-backup-restore"),
        status: document.getElementById("pal-status"),
        warns: document.getElementById("pal-warns")
      };
      el.groups.innerHTML = groupsHTML();
      bind();
      P.onChange(what => { if (what !== "draft") { el.groups.innerHTML = groupsHTML(); } repaint(); });
      built = true;
    }
    repaint("load");
    if (!P.loaded()) P.refresh().catch(() => {});
  };
})();
