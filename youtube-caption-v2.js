(function () {
  "use strict";

  var TARGET = "zh-CN";
  var MAX_BODY = 3 * 1024 * 1024;
  var MAX_CUES = 300;
  var MAX_TEXT = 450;
  var CONCURRENCY = 5;
  var REQUEST_TIMEOUT = 6500;
  var TOTAL_TIMEOUT = 19000;
  var CACHE_TTL = 7 * 24 * 60 * 60 * 1000;
  var finished = false;
  var timer = null;
  var original = ($response && typeof $response.body === "string") ? $response.body : "";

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
      var pos = part.indexOf("=");
      var key = pos < 0 ? part : part.slice(0, pos);
      var value = pos < 0 ? "" : part.slice(pos + 1);
      try {
        key = decodeURIComponent(key.replace(/\+/g, " "));
        value = decodeURIComponent(value.replace(/\+/g, " "));
        out[key] = value;
      } catch (_) {}
    });
    return out;
  }

  function sourceLanguage() {
    var p = paramsFromUrl($request && $request.url);
    var lang = String(p.lang || "").toLowerCase().replace(/_/g, "-");
    var target = String(p.tlang || "").toLowerCase().replace(/_/g, "-");
    if (/^zh(?:-|$)/.test(target) || /^zh(?:-|$)/.test(lang)) return "";
    if (!lang || /^(auto|und|unknown|mul)$/.test(lang)) return "auto";
    return lang.split("-")[0];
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
    return String(s || "").replace(/&/g, "&amp;")
      .replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/\r\n|\r|\n/g, "&#10;");
  }

  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = (h * 16777619) >>> 0;
    }
    return h.toString(16);
  }

  function cacheKey(lang, text) {
    return "yt_caption_v3_" + hash(lang + "|" + TARGET + "|" + text);
  }

  function cacheGet(lang, text) {
    try {
      var raw = $prefs.valueForKey(cacheKey(lang, text));
      if (!raw) return "";
      var item = JSON.parse(raw);
      if (item && item.until > Date.now() && typeof item.text === "string") return item.text;
    } catch (_) {}
    return "";
  }

  function cacheSet(lang, text, translated) {
    if (!translated || translated === text) return;
    try {
      $prefs.setValueForKey(JSON.stringify({
        text: translated,
        until: Date.now() + CACHE_TTL
      }), cacheKey(lang, text));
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
    } catch (_) {
      return "";
    }
  }

  function translate(text, lang) {
    if (!text || text.length > MAX_TEXT) return Promise.resolve("");
    var url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=" +
      encodeURIComponent(lang) + "&tl=" + TARGET + "&dt=t&q=" + encodeURIComponent(text);
    return $task.fetch({
      url: url,
      method: "GET",
      timeout: REQUEST_TIMEOUT,
      headers: { "Accept": "application/json" }
    }).then(function (r) {
      if (!r || r.statusCode !== 200 || typeof r.body !== "string") return "";
      return parseGoogle(r.body);
    }).catch(function () {
      return "";
    });
  }

  function translateAll(cues, lang) {
    var results = new Array(cues.length);
    var jobs = [];
    var unique = {};
    for (var i = 0; i < cues.length; i++) {
      var value = String(cues[i].text || "").trim();
      if (!value) continue;
      var cached = cacheGet(lang, value);
      if (cached) {
        results[i] = cached;
      } else if (Object.prototype.hasOwnProperty.call(unique, "$" + value)) {
        results[i] = { same: unique["$" + value] };
      } else {
        unique["$" + value] = i;
        jobs.push({ index: i, text: value });
      }
    }

    var cursor = 0;
    function worker() {
      if (cursor >= jobs.length || finished) return Promise.resolve();
      var job = jobs[cursor++];
      return translate(job.text, lang).then(function (translated) {
        if (translated) {
          results[job.index] = translated;
          cacheSet(lang, job.text, translated);
        }
      }).then(worker);
    }

    var pool = [];
    for (var n = 0; n < Math.min(CONCURRENCY, jobs.length); n++) pool.push(worker());
    return Promise.all(pool).then(function () {
      for (var j = 0; j < results.length; j++) {
        if (results[j] && typeof results[j] === "object" && results[j].same !== undefined) {
          results[j] = results[results[j].same] || "";
        }
      }
      return results;
    });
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
      if (plain) {
        cues.push({
          start: m.index,
          end: re.lastIndex,
          tag: m[1],
          attrs: m[2],
          inner: inner,
          text: plain
        });
      }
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
    for (var i = 0; i < cues.length; i++) {
      var cue = cues[i];
      out += body.slice(pos, cue.start);
      var translated = translations[i];
      if (translated) {
        var inner;
        if (cue.tag.toLowerCase() === "p") {
          var first = /<s\b([^>]*)>[\s\S]*?<\/s>/i.exec(cue.inner);
          var attrs = first ? first[1] : ' ac="0"';
          inner = "<s" + attrs + ">" + encodeXml(translated) + "</s>";
        } else {
          inner = encodeXml(translated);
        }
        out += "<" + cue.tag + cue.attrs + ">" + inner + "</" + cue.tag + ">";
        changed = true;
      } else {
        out += body.slice(cue.start, cue.end);
      }
      pos = cue.end;
    }
    out += body.slice(pos);
    return changed ? out : body;
  }

  try {
    if (!original || original.length > MAX_BODY) {
      finish(original);
      return;
    }

    var lang = sourceLanguage();
    if (!lang) {
      finish(original);
      return;
    }

    timer = setTimeout(function () {
      finish(original);
    }, TOTAL_TIMEOUT);

    var parsed = json3Cues(original);
    if (parsed) {
      if (!parsed.cues.length) {
        finish(original);
        return;
      }
      translateAll(parsed.cues, lang).then(function (translations) {
        if (finished) return;
        var changed = false;
        parsed.cues.forEach(function (cue, i) {
          if (!translations[i]) return;
          var segs = cue.event.segs;
          if (!segs.length) return;
          // Keep segment metadata and event timing; place the translated line in the first segment.
          var first = {};
          Object.keys(segs[0]).forEach(function (key) { first[key] = segs[0][key]; });
          first.utf8 = translations[i];
          cue.event.segs = [first];
          changed = true;
        });
        finish(changed ? JSON.stringify(parsed.data) : original);
      }).catch(function () { finish(original); });
      return;
    }

    var cues = xmlCues(original);
    if (!cues.length) {
      finish(original);
      return;
    }
    translateAll(cues, lang).then(function (translations) {
      if (finished) return;
      finish(replaceXml(original, cues, translations));
    }).catch(function () {
      finish(original);
    });
  } catch (_) {
    finish(original);
  }
})();