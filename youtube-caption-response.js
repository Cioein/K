(function () {
  "use strict";

  var MAX_BODY = 1024 * 1024;
  var MAX_PARAGRAPHS = 24;
  var MAX_TRANSLATE_TEXT = 4200;
  var TRANSLATE_TIMEOUT_MS = 5200;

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

  function decodeXml(text) {
    return String(text || "")
      .replace(/&#x([0-9a-f]+);/gi, function (_, hex) { return String.fromCharCode(parseInt(hex, 16)); })
      .replace(/&#(\d+);/g, function (_, num) { return String.fromCharCode(parseInt(num, 10)); })
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, "&");
  }

  function escapeXml(text) {
    return String(text || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\r?\n/g, "&#x000A;");
  }

  function getParagraphText(inner) {
    var parts = [], match;
    var segment = /<s\b[^>]*>([\s\S]*?)<\/s>/gi;
    while ((match = segment.exec(inner)) !== null) parts.push(decodeXml(match[1]));
    if (parts.length) return parts.join("").trim();
    return decodeXml(String(inner).replace(/<[^>]*>/g, "")).trim();
  }

  function readMeta() {
    try {
      var url = new URL($request.url);
      if (url.hostname !== "www.youtube.com" || url.pathname !== "/api/timedtext") return null;
      url.searchParams.delete("tlang");
      var raw = $prefs.valueForKey("yt_caption_meta_" + hash(canonical(url)));
      if (!raw) return null;
      var meta = JSON.parse(raw);
      if (!meta || !meta.expiresAt || Date.now() > meta.expiresAt) return null;
      return meta;
    } catch (_) { return null; }
  }

  function cacheKey(text, sourceLang, targetLang) {
    return "yt_caption_cache_" + hash(sourceLang + "|" + targetLang + "|" + text);
  }

  function readCache(text, sourceLang, targetLang) {
    try {
      var raw = $prefs.valueForKey(cacheKey(text, sourceLang, targetLang));
      if (!raw) return "";
      var item = JSON.parse(raw);
      if (!item || !item.expiresAt || Date.now() > item.expiresAt) return "";
      return item.text || "";
    } catch (_) { return ""; }
  }

  function writeCache(text, sourceLang, targetLang, translated) {
    if (!translated) return;
    try {
      $prefs.setValueForKey(JSON.stringify({
        text: translated,
        expiresAt: Date.now() + 21600000
      }), cacheKey(text, sourceLang, targetLang));
    } catch (_) {}
  }

  function parseTranslation(body) {
    var data = JSON.parse(body);
    if (!Array.isArray(data) || !Array.isArray(data[0])) return "";
    var output = "";
    for (var i = 0; i < data[0].length; i++) {
      if (data[0][i] && typeof data[0][i][0] === "string") output += data[0][i][0];
    }
    return output;
  }

  function parseMarkedTranslations(text) {
    var output = {}, match;
    var marker = /@@QX(\d+)@@\s*([\s\S]*?)(?=@@QX\d+@@|$)/g;
    while ((match = marker.exec(text)) !== null) {
      var value = String(match[2] || "").trim();
      if (value) output[Number(match[1])] = value;
    }
    return output;
  }

  function translateBatch(items, sourceLang, targetLang) {
    var results = new Array(items.length);
    var pending = [], lines = [], totalLength = 0;

    for (var i = 0; i < items.length; i++) {
      var cached = readCache(items[i].text, sourceLang, targetLang);
      if (cached) {
        results[i] = cached;
        continue;
      }
      var line = "@@QX" + i + "@@ " + items[i].text;
      if (totalLength + line.length > MAX_TRANSLATE_TEXT) break;
      totalLength += line.length + 1;
      lines.push(line);
      pending.push({ index: i, text: items[i].text });
    }

    if (!pending.length) return Promise.resolve(results);

    var request = $task.fetch({
      url: "https://translate.googleapis.com/translate_a/single?client=gtx&sl=" +
        encodeURIComponent(sourceLang || "auto") + "&tl=" + encodeURIComponent(targetLang) + "&dt=t",
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
        "User-Agent": "Mozilla/5.0"
      },
      body: "q=" + encodeURIComponent(lines.join("\n"))
    }).then(function (response) {
      if (!response || response.statusCode !== 200 || !response.body) return;
      var translatedText = parseTranslation(response.body);
      var translated = parseMarkedTranslations(translatedText);
      for (var j = 0; j < pending.length; j++) {
        var item = pending[j];
        var value = translated[item.index] || "";
        if (value) {
          results[item.index] = value;
          writeCache(item.text, sourceLang, targetLang, value);
        }
      }
    }).catch(function (error) {
      console.log("YouTube caption translation request failed: " + String(error));
    });

    return Promise.race([
      request,
      new Promise(function (resolve) { setTimeout(resolve, TRANSLATE_TIMEOUT_MS); })
    ]).then(function () { return results; });
  }

  try {
    if (typeof $response === "undefined" || !$response || typeof $response.body !== "string") {
      $done();
      return;
    }

    var meta = readMeta();
    var body = $response.body;
    if (!meta || !body || body.length > MAX_BODY || body.indexOf("<p") === -1 || body.indexOf("</p>") === -1) {
      $done();
      return;
    }

    var paragraphs = [];
    var paragraphRegex = /<p\b([^>]*)>([\s\S]*?)<\/p>/gi;
    var match;
    while ((match = paragraphRegex.exec(body)) !== null && paragraphs.length < MAX_PARAGRAPHS) {
      var text = getParagraphText(match[2]);
      if (text) paragraphs.push({ text: text });
    }

    if (!paragraphs.length) {
      $done();
      return;
    }

    translateBatch(paragraphs, meta.sourceLang || "en", meta.targetLang || "zh-CN").then(function (translations) {
      var index = 0;
      var modified = body.replace(paragraphRegex, function (whole, attrs, inner) {
        var text = getParagraphText(inner);
        if (!text || index >= paragraphs.length) return whole;
        var translated = translations[index++];
        if (!translated) return whole;
        return "<p" + attrs + "><s ac=\"0\">" + escapeXml(translated) + "</s></p>";
      });
      if (modified !== body) $done(modified);
      else $done();
    }).catch(function (error) {
      console.log("YouTube caption translation passthrough: " + String(error));
      $done();
    });
  } catch (error) {
    console.log("YouTube caption response passthrough: " + String(error));
    $done();
  }
})();