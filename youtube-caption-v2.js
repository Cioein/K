(function () {
  "use strict";

  // Quantumult X script-request-header: modify path, not url.
  var requestPath = ($request && $request.path) ? String($request.path) : "";
  if (!/^\/api\/timedtext(?:\?|$)/i.test(requestPath)) {
    $done({});
    return;
  }

  try {
    var hashAt = requestPath.indexOf("#");
    var hash = hashAt >= 0 ? requestPath.slice(hashAt) : "";
    var base = hashAt >= 0 ? requestPath.slice(0, hashAt) : requestPath;
    var qAt = base.indexOf("?");
    var pathname = qAt >= 0 ? base.slice(0, qAt) : base;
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

    // YouTube's timedtext endpoint expects the request target path + query.
    $done({ path: pathname + "?" + parts.join("&") + hash });
  } catch (_) {
    // Fail open: keep the native caption request unchanged.
    $done({});
  }
})();
