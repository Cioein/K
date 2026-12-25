(function () {
  "use strict";

  // YouTube caption response translator: preserve original captions on any failure.
  var TARGET = "zh-CN";
  var MAX_BODY = 8 * 1024 * 1024;
  var MAX_CUES = 1600;
  var MAX_TEXT = 1500;
  var CONCURRENCY = 16;
  var RETRIES = 1;
  var REQUEST_TIMEOUT = 6000;
  var TOTAL_TIMEOUT = 12000;
  var CACHE_TTL = 14 * 24 * 60 * 60 * 1000;
  var CACHE_PREFIX = "yt_caption_v5_";
  var original = ($response && typeof $response.body === "string") ? $response.body : "";
  var finished = false;
  var timer = null;

  function finish(body) {
    if (finished) return;
    finished = true;
    if (timer !== null) clearTimeout(timer);
    $done({ body: typeof body === "string" ? body : original });
  }

  function paramsFromUrl(url) {
    var out = {};
    var query = String(url || "").split("#")[0].split("?")[1] || "";
    query.split("&").forEach(function (part) {
      if (!part) return;
      var p = part.indexOf("=");
      try {
        var k = decodeURIComponent((p < 0 ? part : part.slice(0, p)).replace(/\+/g, " "));
        var v = decodeURIComponent((p < 0 ? "" : part.slice(p + 1)).replace(/\+/g, " "));
        out[k] = v;
      } catch (_) {}
    });
    return out;
  }

  function decodeXml(s) {
    return String(s || "")
      .replace(/&#x([0-9a-f]+);/gi, function (m, n) {
        var cp = parseInt(n, 16);
        try { return cp <= 1114111 ? String.fromCodePoint(cp) : m; } catch (_) { return m; }
      })
      .replace(/&#(\d+);/g, function (m, n) {
        var cp = parseInt(n, 10);
        try { return cp <= 1114111 ? String.fromCodePoint(cp) : m; } catch (_) { return m; }
      })
      .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
      .replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  }

  function encodeXml(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;")
      .replace(/\r\n|\r|\n/g, "&#10;");
  }

  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul ? Math.imul(h, 16777619) >>> 0 : (h * 16777619) >>> 0;
    }
    return (h >>> 0).toString(36);
  }

  function isChinese(s) {
    var chars = String(s || "");
    // Japanese kana and Korean Hangul must never be mistaken for Chinese.
    if (/[\u3040-\u30ff\uac00-\ud7af]/.test(chars)) return false;
    var han = (chars.match(/[\u3400-\u9fff\uf900-\ufaff]/g) || []).length;
    var otherLetters = (chars.match(/[A-Za-z\u00c0-\u024f\u0400-\u04ff]/g) || []).length;
    return han >= 2 && han >= otherLetters * 0.35;
  }

  function cacheKey(text) {
    return CACHE_PREFIX + hash(TARGET + "|" + text);
  }

  function cacheGet(text) {
    try {
      var raw = $prefs.valueForKey(cacheKey(text));
      if (!raw) return "";
      var item = JSON.parse(raw);
      if (item && item.until > Date.now() && typeof item.text === "string") return item.text;
    } catch (_) {}
    return "";
  }

  function cacheSet(text, translated) {
    if (!translated || translated === text) return;
    try {
      $prefs.setValueForKey(JSON.stringify({
        text: translated,
        until: Date.now() + CACHE_TTL
      }), cacheKey(text));
    } catch (_) {}
  }

  function parseGoogle(body) {
    try {
      var data = JSON.parse(body);
      if (!Array.isArray(data) || !Array.isArray(data[0])) return "";
      var out = "";
      data[0].forEach(function (part) {
        if (part && typeof part[0] === "string") out += part[0];
      });
      return out.trim();
    } catch (_) { return ""; }
  }

  function delay(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function requestTranslation(text, attempt) {
    var url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=" +
      TARGET + "&dt=t&q=" + encodeURIComponent(text);
    return $task.fetch({
      url: url,
      method: "GET",
      timeout: REQUEST_TIMEOUT,
      headers: { "Accept": "application/json", "User-Agent": "Mozilla/5.0" }
    }).then(function (r) {
      if (r && r.statusCode === 200 && typeof r.body === "string") {
        var translated = parseGoogle(r.body);
        if (translated) return translated;
      }
      throw new Error("translation response unavailable");
    }).catch(function () {
      if (attempt >= RETRIES || finished) return "";
      return delay(350 * Math.pow(2, attempt)).then(function () {
        return requestTranslation(text, attempt + 1);
      });
    });
  }

  function translate(text) {
    text = String(text || "").trim();
    if (!text || text.length > MAX_TEXT || isChinese(text)) return Promise.resolve("");
    var cached = cacheGet(text);
    if (cached) return Promise.resolve(cached);
    return requestTranslation(text, 0).then(function (translated) {
      if (translated && !isChinese(text)) cacheSet(text, translated);
      return translated;
    });
  }

  function translateAll(cues, onProgress) {
    var results = new Array(cues.length);
    var jobs = [];
    var seen = Object.create(null);
    cues.forEach(function (cue, i) {
      var text = String(cue.text || "").trim();
      if (!text || isChinese(text)) return;
      var key = "$" + text;
      if (Object.prototype.hasOwnProperty.call(seen, key)) {
        results[i] = { same: seen[key] };
        return;
      }
      seen[key] = i;
      jobs.push({ index: i, text: text });
    });

    var duplicates = Object.create(null);
    cues.forEach(function (cue, i) {
      var text = String(cue.text || "").trim();
      if (!text || isChinese(text)) return;
      var key = "$" + text;
      if (Object.prototype.hasOwnProperty.call(seen, key)) {
        if (!duplicates[seen[key]]) duplicates[seen[key]] = [];
        duplicates[seen[key]].push(i);
      } else {
        seen[key] = i;
      }
    });
    cues.forEach(function (cue, i) {
      var text = String(cue.text || "").trim();
      if (!text || isChinese(text)) return;
      if (seen["$" + text] === i) jobs.push({ index: i, text: text });
    });

    var cursor = 0;
    function worker() {
      if (finished || cursor >= jobs.length) return Promise.resolve();
      var job = jobs[cursor++];
      return translate(job.text).then(function (translated) {
        if (translated) {
          results[job.index] = translated;
          (duplicates[job.index] || []).forEach(function (i) { results[i] = translated; });
        }
        if (typeof onProgress === "function") onProgress(results.slice());
      }).then(worker);
    }
    var pool = [];
    for (var n = 0; n < Math.min(CONCURRENCY, jobs.length); n++) pool.push(worker());
    return Promise.all(pool).then(function () { return results; });
  }

  function xmlCues(body) {
    var cues = [];
    var re = /<(p|text)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
    var m;
    while ((m = re.exec(body)) && cues.length < MAX_CUES) {
      var inner = m[3];
      var pieces = [];
      if (m[1].toLowerCase() === "p") {
        var sr = /<s\b[^>]*>([\s\S]*?)<\/s>/gi;
        var sm;
        while ((sm = sr.exec(inner))) pieces.push(decodeXml(sm[1].replace(/<[^>]*>/g, "")));
      }
      var plain = pieces.length ? pieces.join("") : decodeXml(inner.replace(/<[^>]*>/g, ""));
      plain = plain.replace(/\s+/g, " ").trim();
      if (plain) cues.push({
        start: m.index, end: re.lastIndex, tag: m[1], attrs: m[2],
        inner: inner, text: plain
      });
    }
    return cues;
  }

  function json3Cues(body) {
    var data;
    try { data = JSON.parse(body); } catch (_) { return null; }
    if (!data || !Array.isArray(data.events)) return null;
    var cues = [];
    data.events.forEach(function (event, index) {
      if (cues.length >= MAX_CUES || !event || !Array.isArray(event.segs)) return;
      var text = event.segs.map(function (seg) {
        return seg && typeof seg.utf8 === "string" ? seg.utf8 : "";
      }).join("").trim();
      if (text) cues.push({ index: index, event: event, text: text });
    });
    return { data: data, cues: cues };
  }

  function replaceXml(body, cues, translations) {
    var out = "";
    var pos = 0;
    var changed = false;
    cues.forEach(function (cue, i) {
      out += body.slice(pos, cue.start);
      var translated = translations[i];
      if (translated) {
        var inner;
        if (cue.tag.toLowerCase() === "p") {
          var first = /<s\b([^>]*)>[\s\S]*?<\/s>/i.exec(cue.inner);
          inner = "<s" + (first ? first[1] : ' ac="0"') + ">" +
            encodeXml(translated) + "</s>";
        } else {
          inner = encodeXml(translated);
        }
        out += "<" + cue.tag + cue.attrs + ">" + inner + "</" + cue.tag + ">";
        changed = true;
      } else {
        out += body.slice(cue.start, cue.end);
      }
      pos = cue.end;
    });
    out += body.slice(pos);
    return changed ? out : body;
  }

  try {
    if (!original || original.length > MAX_BODY) {
      finish(original);
      return;
    }

    var requestParams = paramsFromUrl($request && $request.url);
    // Do not trust tlang alone: some app versions request a Chinese track but
    // still return foreign-language text. Detect the actual cue text instead.
    var parsed = json3Cues(original);
    if (parsed) {
      if (!parsed.cues.length) { finish(original); return; }
      var foreignCount = parsed.cues.filter(function (c) { return !isChinese(c.text); }).length;
      if (!foreignCount) { finish(original); return; }
      var latestTranslations = [];
      function buildJson3(translations) {
        var data = JSON.parse(JSON.stringify(parsed.data));
        var changed = false;
        parsed.cues.forEach(function (cue, i) {
          if (!translations[i]) return;
          var event = data.events[cue.index];
          var segs = event && event.segs;
          if (!segs || !segs.length) return;
          var first = {};
          Object.keys(segs[0]).forEach(function (key) { first[key] = segs[0][key]; });
          first.utf8 = translations[i];
          event.segs = [first];
          changed = true;
        });
        return changed ? JSON.stringify(data) : original;
      }
      timer = setTimeout(function () { finish(buildJson3(latestTranslations)); }, TOTAL_TIMEOUT);
      translateAll(parsed.cues, function (partial) {
        latestTranslations = partial;
      }).then(function (translations) {
        if (!finished) finish(buildJson3(translations));
      }).catch(function () { finish(buildJson3(latestTranslations)); });
      return;
    }

    var cues = xmlCues(original);
    if (!cues.length) { finish(original); return; }
    var xmlForeignCount = cues.filter(function (c) { return !isChinese(c.text); }).length;
    if (!xmlForeignCount) { finish(original); return; }
    var latestXmlTranslations = [];
    timer = setTimeout(function () {
      finish(replaceXml(original, cues, latestXmlTranslations));
    }, TOTAL_TIMEOUT);
    translateAll(cues, function (partial) {
      latestXmlTranslations = partial;
    }).then(function (translations) {
      if (!finished) finish(replaceXml(original, cues, translations));
    }).catch(function () {
      finish(replaceXml(original, cues, latestXmlTranslations));
    });
  } catch (_) {
    finish(original);
  }
})();