/* =========================================================
   فحص صورة الطالب — وش واحد، واضح، وكبير كفاية
   PhotoCheck.check(file) → { ok, reason }
   المكتبة بتتحمّل أول مرة بس من الإنترنت وبعدها بتتقفل في المتصفح.
   ========================================================= */
(function () {
  "use strict";
  var LIB = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api/dist/face-api.js";
  var MODEL = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model";
  var loading = null;

  function loadScript() {
    return new Promise(function (res, rej) {
      if (window.faceapi) return res();
      var s = document.createElement("script");
      s.src = LIB;
      s.async = true;
      s.onload = res;
      s.onerror = function () { rej(new Error("مش قادرين نحمّل أداة فحص الصور")); };
      document.head.appendChild(s);
    });
  }

  function ready() {
    if (loading) return loading;
    loading = loadScript()
      .then(function () {
        /* tf.js لازم يجهّز الـbackend قبل أي استخدام */
        if (faceapi.tf && faceapi.tf.setBackend) {
          return faceapi.tf.setBackend("webgl")
            .catch(function () { return faceapi.tf.setBackend("cpu"); })
            .catch(function () {})
            .then(function () { return faceapi.tf.ready(); });
        }
      })
      .then(function () {
        if (faceapi.nets.tinyFaceDetector.isLoaded) return;
        return faceapi.nets.tinyFaceDetector.loadFromUri(MODEL);
      })
      .catch(function (e) { loading = null; throw e; });
    return loading;
  }

  function toImg(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); res(img); };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error("مش قادرين نقرا الصورة")); };
      img.src = url;
    });
  }

  function check(file) {
    if (!file) return Promise.resolve({ ok: false, reason: "مفيش صورة" });
    if (!/^image\//.test(file.type)) return Promise.resolve({ ok: false, reason: "الملف ده مش صورة" });
    if (file.size > 6 * 1024 * 1024) return Promise.resolve({ ok: false, reason: "الصورة كبيرة أوي — أقل من ٦ ميجا" });
    return ready()
      .then(function () { return toImg(file); })
      .then(function (img) {
        if (Math.min(img.naturalWidth, img.naturalHeight) < 240) {
          return { ok: false, reason: "الصورة صغيرة أوي — ارفع صورة أوضح" };
        }
        var opt = new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.45 });
        return faceapi.detectAllFaces(img, opt).then(function (dets) {
          if (!dets.length) return { ok: false, reason: "مش شايفين وش في الصورة — ارفع صورة باين فيها وشك" };
          if (dets.length > 1) return { ok: false, reason: "في أكتر من وش في الصورة — ارفع صورة فيها وشك لوحده" };
          var b = dets[0].box;
          var ratio = Math.max(b.width, b.height) / Math.min(img.naturalWidth, img.naturalHeight);
          if (ratio < 0.18) return { ok: false, reason: "وشك صغير في الصورة — قرّب الكاميرا شوية" };
          return { ok: true, faces: 1 };
        });
      })
      .catch(function (e) { return { ok: false, reason: e.message || "حصلت مشكلة في فحص الصورة" }; });
  }

  window.PhotoCheck = { check: check, ready: ready };
})();
