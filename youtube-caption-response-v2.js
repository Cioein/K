(function () {
  "use strict";
  var MAX_BODY = 1024 * 1024;
  var MAX_CUES = 36;
  var MAX_BATCH_CHARS = 3200;
  var TIMEOUT_MS = 6200;
  var TARGET = "zh-CN";

  function done(body) {
    if (typeof body === "string") $done(body);
    else $done();
  }

  function xmlDecode(s) {
    return String(s || "")
      .replace(/&#x([0-9a-f]+);/gi, function (_, n) { return String.fromCodePoint(parseInt(n, 16)); })
      .replace(/&#(\d+);/g, function (_, n) { return String.fromCodePoint(parseInt(n, 10)); })
      .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
      .replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  }

  function xmlEncode(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/\r?\n/g, "&#x000A;");
  }

  function sessionMeta() {
    try {
      var session = $request && $request.sessionIndex;
      if (session === undefined || session === null || String(session) === "") return null;
      var key = "yt_caption_v2_" + String(session);
      var raw = $prefs.valueForKey(key);
      if (!raw) return null;
      $prefs.removeValueForKey(key);
      var meta = JSON.parse(raw);
      if (!meta || !meta.expiresAt || Date.now() > meta.expiresAt) return null;
      return meta;
    } catch (_) { return null; }
  }

  function cacheKey(text, source) {
    var s = source + "|" + TARGET + "|" + text;
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return "yt_caption_v2_cache_" + (h >>> 0).toString(16);
  }

  function getCache(text, source) {
    try {
      var raw = $prefs.valueForKey(cacheKey(text, source));
      if (!raw) return "";
      var item = JSON.parse(raw);
      if (!item || item.expiresAt < Date.now()) return "";
      return item.value || "";
    } catch (_) { return ""; }
  }

  function putCache(text, source, value) {
    if (!value) return;
    try {
      $prefs.setValueForKey(JSON.stringify({
        value: value,
        expiresAt: Date.now() + 86400000
      }), cacheKey(text, source));
    } catch (_) {}
  }

  function parseGoogle(body) {
    var data = JSON.parse(body);
    if (!Array.isArray(data) || !Array.isArray(data[0])) return "";
    var out = "";
    for (var i = 0; i < data[0].length; i++) {
      if (data[0][i] && typeof data[0][i][0] === "string") out += data[0][i][0];
    }
    return out;
  }

  function parseMarked(text) {
    var out = {}, re = /@@QX(\d{1,3})@@([\s\S]*?)(?=@@QX\d{1,3}@@|$)/g, m;
    while ((m = re.exec(text)) !== null) {
      var value = String(m[2] || "").trim();
      if (value) out[Number(m[1])] = value;
    }
    return out;
  }

  function translate(cues, source) {
    var result = new Array(cues.length);
    var missing = [];
    var lines = [];
    var total = 0;
    for (var i = 0; i < cues.length; i++) {
      var cached = getCache(cues[i].text, source);
      if (cached) result[i] = cached;
      else {
        var line = "@@QX" + i + "@@ " + cues[i].text;
        if (total + line.length > MAX_BATCH_CHARS) break;
        total += line.length + 1;
        lines.push(line);
        missing.push({ index: i, text: cues[i].text });
      }
    }
    if (!missing.length) return Promise.resolve(result);

    var task = $task.fetch({
      url: "https://translate.googleapis.com/translate_a/single?client=gtx&sl=" +
        encodeURIComponent(source || "en") + "&tl=" + TARGET + "&dt=t",
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
        "Accept": "application/json"
      },
      body: "q=" + encodeURIComponent(lines.join("\n"))
    }).then(function (response) {
      var marked = {};
      if (response && response.statusCode === 200 && response.body) {
        try { marked = parseMarked(parseGoogle(response.body)); } catch (_) {}
      }

      var fallbackItems = [];
      for (var j = 0; j < missing.length; j++) {
        var item = missing[j];
        var value = marked[item.index] || "";
        if (value) {
          result[item.index] = value;
          putCache(item.text, source, value);
        } else if (fallbackItems.length < 8) {
          fallbackItems.push(item);
        }
      }

      var cursor = 0;
      function fallbackNext() {
        var group = fallbackItems.slice(cursor, cursor + 3);
        cursor += 3;
        if (!group.length) return Promise.resolve();
        return Promise.all(group.map(function (item) {
          var url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=" +
            encodeURIComponent(source || "en") + "&tl=" + TARGET + "&dt=t&q=" +
            encodeURIComponent(item.text);
          return $task.fetch({ url: url, method: "GET", headers: { "Accept": "application/json" } })
            .then(function (fallbackResponse) {
              if (!fallbackResponse || fallbackResponse.statusCode !== 200 || !fallbackResponse.body) return;
              var translated = parseGoogle(fallbackResponse.body);
              if (translated) {
                result[item.index] = translated;
                putCache(item.text, source, translated);
              }
            }).catch(function (error) {
              console.log("YT caption v2 fallback failed: " + String(error));
            });
        })).then(fallbackNext);
      }
      return fallbackNext();
    }).catch(function (error) {
      console.log("YT caption v2 translate failed: " + String(error));
    });

    return Promise.race([
      task,
      new Promise(function (resolve) { setTimeout(resolve, TIMEOUT_MS); })
    ]).then(function () { return result; });
  }

  try {
    if (!$response || typeof $response.body !== "string") {
      done();
      return;
    }
    var meta = sessionMeta();
    var original = $response.body;
    if (!meta || !original || original.length > MAX_BODY) {
      done();
      return;
    }

    var cues = [];
    var mode = "";
    var pRe = /<p\b([^>]*)>([\s\S]*?)<\/p>/gi;
    var tRe = /<text\b([^>]*)>([\s\S]*?)<\/text>/gi;
    var match;

    while ((match = pRe.exec(original)) !== null && cues.length < MAX_CUES) {
      var parts = [], sRe = /<s\b[^>]*>([\s\S]*?)<\/s>/gi, sm;
      while ((sm = sRe.exec(match[2])) !== null) parts.push(xmlDecode(sm[1]));
      var cueText = (parts.length ? parts.join("") : xmlDecode(match[2].replace(/<[^>]*>/g, ""))).trim();
      if (cueText) cues.push({ text: cueText, start: match.index, end: pRe.lastIndex, attrs: match[1], mode: "p" });
    }

    if (cues.length) mode = "p";
    else {
      while ((match = tRe.exec(original)) !== null && cues.length < MAX_CUES) {
        var text = xmlDecode(match[2].replace(/<[^>]*>/g, "")).trim();
        if (text) cues.push({ text: text, start: match.index, end: tRe.lastIndex, attrs: match[1], mode: "text" });
      }
      if (cues.length) mode = "text";
    }

    if (!cues.length) {
      console.log("YT caption v2: unsupported caption XML; passthrough");
      done();
      return;
    }

    translate(cues, meta.sourceLang || "en").then(function (translations) {
      var output = "";
      var cursor = 0;
      for (var i = 0; i < cues.length; i++) {
        var cue = cues[i];
        output += original.slice(cursor, cue.start);
        var translated = translations[i];
        if (!translated) {
          output += original.slice(cue.start, cue.end);
        } else if (mode === "p") {
          output += "<p" + cue.attrs + "><s ac=\"0\">" + xmlEncode(translated) + "</s></p>";
        } else {
          output += "<text" + cue.attrs + ">" + xmlEncode(translated) + "</text>";
        }
        cursor = cue.end;
      }
      output += original.slice(cursor);
      done(output !== original ? output : undefined);
    }).catch(function (error) {
      console.log("YT caption v2 response passthrough: " + String(error));
      done();
    });
  } catch (error) {
    console.log("YT caption v2 fatal passthrough: " + String(error));
    done();
  }
})();