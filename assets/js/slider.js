/* =========================================================
   سلايدر الكورسات — بيحوّل شبكة #featured لصف بيتسحب بسهمين
   بيشتغل لوحده بعد ما الكورسات تتحمّل، ومش بيلغي أي حاجة في الشبكة.
   ========================================================= */
(function () {
  "use strict";
  var host = document.getElementById("featured");
  if (!host) return;

  function step() {
    var c = host.firstElementChild;
    return c ? c.getBoundingClientRect().width + 26 : 320;
  }
  var ARROW_L = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>';
  var ARROW_R = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';

  function addArrows(wrap) {
    var prev = document.createElement("button");
    var next = document.createElement("button");
    prev.type = next.type = "button";
    prev.className = "slider-arrow is-prev";
    next.className = "slider-arrow is-next";
    prev.setAttribute("aria-label", "السابق");
    next.setAttribute("aria-label", "التالي");
    prev.innerHTML = ARROW_L;
    next.innerHTML = ARROW_R;
    prev.onclick = function () { host.scrollBy({ left: step(), behavior: "smooth" }); };
    next.onclick = function () { host.scrollBy({ left: -step(), behavior: "smooth" }); };
    wrap.appendChild(prev);
    wrap.appendChild(next);

    function upd() {
      var max = host.scrollWidth - host.clientWidth - 2;
      var x = Math.abs(host.scrollLeft);
      prev.disabled = x <= 2;
      next.disabled = x >= max;
    }
    host.addEventListener("scroll", upd, { passive: true });
    window.addEventListener("resize", upd);
    setTimeout(upd, 400);
    host.__sliderUpd = upd;
  }

  function build() {
    if (host.dataset.slider) return;
    /* السلايدر بيفتح لما يبقى فيه أكتر من ٣ كورسات — أقل من كده الشبكة أحسن */
    if (host.children.length < 4) return;
    host.dataset.slider = "1";
    var wrap = document.createElement("div");
    wrap.className = "slider";
    host.parentNode.insertBefore(wrap, host);
    wrap.appendChild(host);
    host.classList.add("slider-track");
    addArrows(wrap);
    if (host.__sliderUpd) host.__sliderUpd();
  }

  build();
  try { new MutationObserver(build).observe(host, { childList: true }); } catch (e) {}
})();
