(function () {
  "use strict";

  function parseUrl(raw) {
    var match = String(raw || "").match(/^https?:\/\/([^\/?#]+)(\/[^?#]*)?(?:\?([^#]*))?/i);
    if (!match) return null;
    var query = {};
    var pairs = (match[3] || "").split("&");
    for (var i = 0; i < pairs.length; i++) {
      if (!pairs[i]) continue;
      var split = pairs[i].split("=");
      var key = decodeURIComponent(split.shift().replace(/\+/g, " "));
      var value = decodeURIComponent(split.join("=").replace(/\+/g, " "));
      query[key] = value;
    }
    return { host: match[1].toLowerCase(), path: match[2] || "/", query: query, rawPath: (match[2] || "/") + (match[3] ? "?" + match[3] : "") };
  }

  function cleanPath(rawPath) {
    var parts = String(rawPath || "").split("?");
    if (parts.length < 2) return parts[0];
    var kept = parts.slice(1).join("?").split("&").filter(function (item) {
      return !/^tlang=/i.test(item);
    });
    return parts[0] + (kept.length ? "?" + kept.join("&") : "");
  }

  function finish(value) { $done(value || {}); }

  try {
    var req = $request || {};
    var parsed = parseUrl(req.url);
    if (!parsed || !(parsed.host === "youtube.com" || parsed.host === "www.youtube.com" || parsed.host.slice(-12) === ".youtube.com") || parsed.path !== "/api/timedtext") {
      finish({});
      return;
    }

    var lang = String(parsed.query.lang || "").toLowerCase();
    var kind = String(parsed.query.kind || "").toLowerCase();
    var fmt = String(parsed.query.fmt || "").toLowerCase();
    var target = String(parsed.query.tlang || "").toLowerCase();
    var english = /^en(?:[-_]|$)/.test(lang);
    var englishAuto = english;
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

    var now = Date.now();
    var meta = {
      sourceLang: "en",
      targetLang: "zh-CN",
      format: fmt || "unknown",
      createdAt: now,
      expiresAt: now + 90000
    };
    $prefs.setValueForKey(JSON.stringify(meta), "yt_caption_v2_" + String(session));

    if (target) {
      var path = cleanPath(req.path || parsed.rawPath);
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