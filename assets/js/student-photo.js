/* =========================================================
   صورة الطالب — كارت في «صفحتي»: يرفع صورة، والمنصة ترفض أي صورة
   الوش مش باين فيها أو مش واضحة. التصغير والفحص بيحصلوا في المتصفح
   قبل الرفع، فمفيش صور وحشة بتتحفظ.
   ========================================================= */
(function () {
  "use strict";
  var C = window.SITE_CONFIG || {};
  var URL = C.SUPABASE_URL, KEY = C.SUPABASE_ANON_KEY;
  if (!URL || !KEY || !window.supabase) return;
  if (!document.getElementById("avatar")) return; /* مش صفحة «صفحتي» */

  var sb = window.supabase.createClient(URL, KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });

  var MAX_SIDE = 512, QUALITY = 0.86;

  function shrink(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
        var cv = document.createElement("canvas");
        cv.width = Math.round(img.width * scale);
        cv.height = Math.round(img.height * scale);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        res(cv.toDataURL("image/jpeg", QUALITY));
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error("مش قادرين نقرا الصورة")); };
      img.src = url;
    });
  }

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function initials(name) {
    var p = String(name || "").trim().split(/\s+/).slice(0, 2);
    return p.map(function (w) { return w.charAt(0); }).join("") || "؟";
  }

  function paint(photo, name) {
    var pic = document.querySelector(".sp-pic");
    if (pic) pic.innerHTML = photo ? '<img src="' + photo + '" alt="صورتك">' : initials(name);
    var av = document.getElementById("avatar");
    if (av && photo) {
      av.style.backgroundImage = 'url("' + photo + '")';
      av.style.backgroundSize = "cover";
      av.style.backgroundPosition = "center";
      av.textContent = "";
    }
  }

  function card(name) {
    var c = el("div", "sp-card");
    c.innerHTML =
      '<div class="sp-pic">' + initials(name) + "</div>" +
      '<div class="sp-txt"><b>صورتك</b><span>ارفع صورة باين فيها وشك — بتظهر للمستر وللفريق بس.</span></div>' +
      '<button class="btn btn-outline-brand btn-sm sp-btn" type="button">ارفع صورة</button>' +
      '<input type="file" accept="image/*" hidden>' +
      '<div class="sp-msg"></div>';
    return c;
  }

  function boot() {
    var wrap = document.querySelector("main .wrap") || document.querySelector("main");
    if (!wrap) return;
    var anchor = document.getElementById("sub-notice") || document.getElementById("dash-body");
    if (!anchor || document.querySelector(".sp-card")) return;

    var me = (window.DB && DB.me) ? DB.me() : null;
    var name = me ? me.full_name : "";
    var c = card(name);
    anchor.parentNode.insertBefore(c, anchor);

    var btn = c.querySelector(".sp-btn");
    var inp = c.querySelector("input[type=file]");
    var msg = c.querySelector(".sp-msg");
    var pic = c.querySelector(".sp-pic");

    function say(text, kind) {
      msg.textContent = text;
      msg.className = "sp-msg " + (kind === "ok" ? "is-ok" : "is-err");
    }
    function busy(on) {
      btn.classList.toggle("is-busy", !!on);
      btn.textContent = on ? "بيتحقق…" : "ارفع صورة";
    }

    sb.auth.getSession().then(function (r) {
      if (!r.data || !r.data.session) return;
      sb.rpc("my_photo").then(function (x) {
        if (!x.error && x.data) paint(x.data, name);
      }).catch(function () {});
    }).catch(function () {});

    btn.onclick = function () { inp.click(); };

    inp.onchange = function () {
      var f = inp.files && inp.files[0];
      if (!f) return;
      msg.className = "sp-msg";
      busy(true);
      (window.PhotoCheck ? PhotoCheck.check(f) : Promise.resolve({ ok: true }))
        .then(function (res) {
          if (!res.ok) { busy(false); say(res.reason, "err"); return; }
          return shrink(f).then(function (data) {
            return sb.rpc("set_my_photo", { p: data }).then(function (x) {
              busy(false);
              if (x.error) { say("مش قادرين نحفظ الصورة: " + x.error.message, "err"); return; }
              paint(data, name);
              say("تم، صورتك اتحفظت ✅", "ok");
            });
          });
        })
        .catch(function (e) { busy(false); say(e.message || "حصلت مشكلة", "err"); });
      inp.value = "";
    };
  }

  var tries = 0;
  var t = setInterval(function () {
    var ready = window.DB && DB.me && (DB.me() || ++tries > 15);
    if (ready) { clearInterval(t); boot(); }
  }, 200);
})();
