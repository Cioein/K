(function () {
  "use strict";
  function finish(value) { $done(value || {}); }
  try {
    var req = $request || {};
    var url = new URL(req.url);
    if (url.hostname !== "www.youtube.com" || url.pathname !== "/api/timedtext") {
      finish({});
      return;
    }

    var lang = (url.searchParams.get("lang") || "").toLowerCase();
    var kind = (url.searchParams.get("kind") || "").toLowerCase();
    var fmt = (url.searchParams.get("fmt") || "").toLowerCase();
    var target = (url.searchParams.get("tlang") || "").toLowerCase();

    var englishAuto = /^en(?:[-_]|$)/.test(lang) && kind === "asr";
    var chineseTarget = /^(zh|zh-cn|zh-hans|zh-hans-cn)$/.test(target);
    if (!englishAuto && !chineseTarget) {
      finish({});
      return;
    }

    var session = req.sessionIndex;
    if (session === undefined || session === null || String(session) === "") {
      console.log("YT caption v2: missing sessionIndex; passthrough");
      finish({});
      return;
    }

    var meta = {
      sourceLang: lang || "en",
      targetLang: "zh-CN",
      format: fmt || "unknown",
      createdAt: Date.now(),
      expiresAt: Date.now() + 90000
    };
    var key = "yt_caption_v2_" + String(session);
    $prefs.setValueForKey(JSON.stringify(meta), key);

    if (url.searchParams.has("tlang")) {
      url.searchParams.delete("tlang");
      var path = url.pathname + (url.searchParams.toString() ? "?" + url.searchParams.toString() : "");
      console.log("YT caption v2: removed tlang for session " + String(session));
      finish({ path: path });
      return;
    }

    console.log("YT caption v2: captured English ASR session " + String(session));
    finish({});
  } catch (error) {
    console.log("YT caption request v2 passthrough: " + String(error));
    finish({});
  }
})();