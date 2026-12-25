(function () {
  "use strict";

  // Rewrite the caption request BEFORE it reaches YouTube.
  // This avoids holding the caption response while a third-party translator runs.
  var url = ($request && $request.url) ? String($request.url) : "";
  if (!url || !/^(https?):\/\/(www\.)?youtube\.com\/api\/timedtext(?:\?|$)/i.test(url)) {
    $done({});
    return;
  }

  try {
    var hashAt = url.indexOf("#");
    var hash = hashAt >= 0 ? url.slice(hashAt) : "";
    var base = hashAt >= 0 ? url.slice(0, hashAt) : url;
    var qAt = base.indexOf("?");
    var path = qAt >= 0 ? base.slice(0, qAt) : base;
    var query = qAt >= 0 ? base.slice(qAt + 1) : "";
    var parts = query ? query.split("&") : [];
    var found = false;

    for (var i = 0; i < parts.length; i++) {
      var eq = parts[i].indexOf("=");
      var rawKey = eq >= 0 ? parts[i].slice(0, eq) : parts[i];
      var key;
      try { key = decodeURIComponent(rawKey.replace(/\+/g, " ")); }
      catch (_) { key = rawKey; }

      if (key === "tlang") {
        parts[i] = "tlang=zh-Hans";
        found = true;
      }
    }

    if (!found) parts.push("tlang=zh-Hans");

    var rewritten = path + "?" + parts.join("&") + hash;
    $done({ url: rewritten });
  } catch (_) {
    // Never block native captions if URL parsing fails.
    $done({});
  }
})();
