(function () {
  "use strict";
  function hash(text) {
    var value = 2166136261;
    for (var i = 0; i < text.length; i++) {
      value ^= text.charCodeAt(i);
      value = Math.imul(value, 16777619);
    }
    return (value >>> 0).toString(16);
  }
  function canonical(url) {
    var pairs = [];
    url.searchParams.forEach(function (value, key) { pairs.push([key, value]); });
    pairs.sort(function (a, b) {
      if (a[0] !== b[0]) return a[0] < b[0] ? -1 : 1;
      return a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0;
    });
    return url.hostname + url.pathname + "?" + pairs.map(function (pair) {
      return encodeURIComponent(pair[0]) + "=" + encodeURIComponent(pair[1]);
    }).join("&");
  }
  try {
    var url = new URL($request.url);
    if (url.hostname !== "www.youtube.com" || url.pathname !== "/api/timedtext") {
      $done({});
      return;
    }
    var sourceLang = url.searchParams.get("lang") || "";
    var kind = url.searchParams.get("kind") || "";
    var requestedTarget = url.searchParams.get("tlang") || "";
    var isEnglishAuto = /^en(?:[-_]|$)/i.test(sourceLang) && kind.toLowerCase() === "asr";
    var isChineseTarget = /^(zh(?:-Hans|-CN)?|zh-Hans-CN)$/i.test(requestedTarget);
    if (!isChineseTarget && !(!requestedTarget && isEnglishAuto)) {
      $done({});
      return;
    }
    url.searchParams.delete("tlang");
    var cleanPath = url.pathname + "?" + url.searchParams.toString();
    var meta = {
      sourceLang: sourceLang || "en",
      targetLang: "zh-CN",
      expiresAt: Date.now() + 180000
    };
    $prefs.setValueForKey(JSON.stringify(meta), "yt_caption_meta_" + hash(canonical(url)));
    if (cleanPath !== $request.path) $done({ path: cleanPath });
    else $done({});
  } catch (error) {
    console.log("YouTube caption request passthrough: " + String(error));
    $done({});
  }
})();