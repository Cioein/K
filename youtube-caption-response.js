(function () {
  "use strict";
  var MAX_BODY = 1024 * 1024;
  var MAX_PARAGRAPHS = 24;
  var MAX_PARALLEL = 4;
  var TRANSLATE_BUDGET_MS = 6500;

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
      .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
      .replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  }
  function escapeXml(text) {
    return String(text || "").replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/\r?\n/g, "&#x000A;");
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
  function readCache(text, sourceLang, targetLang) {
    try {
      var raw = $prefs.valueForKey("yt_caption_cache_" + hash(sourceLang + "|" + targetLang + "|" + text));
      if (!raw) return "";
      var item = JSON.parse(raw);
      if (!item || !item.expiresAt || Date.now() > item.expiresAt) return "";
      return item.text || "";
    } catch (_) { return ""; }
  }
  function writeCache(text, sourceLang, targetLang, translated) {
    if (!translated) return;
    try {
      var key = "yt_caption_cache_" + hash(sourceLang + "|" + targetLang + "|" + text);
      $prefs.setValueForKey(JSON.stringify({ text: translated, expiresAt: Date.now() + 21600000 }), key);
    } catch (_) {}
  }
  function parseTranslation(body) {
    var data = JSON.parse(body);
    if (!Array.isArray(data) || !Array.isArray(data[0])) return "";
    var output = "";
    for (var i = 0; i < data[0].length; i++) {
      if (data[0][i] && typeof data[0][i][0] === "string") output += data[0][i][0];
    }
    return output.trim();
  }
  function translate(text, sourceLang, targetLang) {
    var cached = readCache(text, sourceLang, targetLang);
    if (cached) return Promise.resolve(cached);
    var url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=" +
      encodeURIComponent(sourceLang || "auto") + "&tl=" + encodeURIComponent(targetLang) +
      "&dt=t&q=" + encodeURIComponent(text);
    var fetchPromise = $task.fetch({
      url: url,
      method: "GET",
      headers: { "User-Agent": "Mozilla/5.0" }
    }).then(function (response) {
      if (!response || response.statusCode !== 200 || !response.body) return "";
      var translated = parseTranslation(response.body);
      if (translated) writeCache(text, sourceLang, targetLang, translated);
      return translated;
    }).catch(function () { return ""; });
    return Promise.race([
      fetchPromise,
      new Promise(function (resolve) { setTimeout(function () { resolve(""); }, 4500); })
    ]);
  }
  function runWorkers(items, sourceLang, targetLang) {
    var results = new Array(items.length);
    var next = 0;
    var deadline = Date.now() + TRANSLATE_BUDGET_MS;
    function worker() {
      if (Date.now() >= deadline) return Promise.resolve();
      var index = next++;
      if (index >= items.length) return Promise.resolve();
      return translate(items[index].text, sourceLang, targetLang).then(function (value) {
        results[index] = value || "";
        return worker();
      });
    }
    var workers = [];
    for (var i = 0; i < Math.min(MAX_PARALLEL, items.length); i++) workers.push(worker());
    return Promise.all(workers).then(function () { return results; });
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
    runWorkers(paragraphs, meta.sourceLang || "en", meta.targetLang || "zh-CN").then(function (translations) {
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