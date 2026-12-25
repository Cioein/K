(function () {
  "use strict";

  var MAX_BODY = 2 * 1024 * 1024;
  var MAX_CUES = 100;
  var TARGET = "zh-CN";
  var CACHE_TTL = 7 * 24 * 60 * 60 * 1000;
  var finished = false;
  var watchdog = null;
  var original = ($response && typeof $response.body === "string") ? $response.body : "";

  function finish(body) {
    if (finished) return;
    finished = true;
    if (watchdog !== null) clearTimeout(watchdog);
    $done({ body: typeof body === "string" ? body : original });
  }

  function paramsFromUrl(url) {
    var result = {};
    var query = String(url || "").split("#")[0].split("?")[1] || "";
    query.split("&").forEach(function (part) {
      if (!part) return;
      var pair = part.split("=");
      try {
        result[decodeURIComponent(pair.shift().replace(/\+/g, " "))] =
          decodeURIComponent(pair.join("=").replace(/\+/g, " "));
      } catch (_) {}
    });
    return result;
  }

  function getSource() {
    var params = paramsFromUrl($request && $request.url);
    var lang = String(params.lang || "").trim().toLowerCase().replace(/_/g, "-");
    var base = lang.split("-")[0];
    if (String(params.tlang || "").toLowerCase() === "zh-cn") return "";
    if (/^(zh|cmn|yue)$/.test(base)) return "";
    if (/^(und|unknown|mul)$/.test(base) || !lang) return "auto";
    return base;
  }

  function decodeXml(value) {
    return String(value || "")
      .replace(/&#x([0-9a-f]+);/gi, function (_, n) {
        var cp = parseInt(n, 16);
        return cp <= 1114111 ? String.fromCodePoint(cp) : _;
      })
      .replace(/&#(\d+);/g, function (_, n) {
        var cp = parseInt(n, 10);
        return cp <= 1114111 ? String.fromCodePoint(cp) : _;
      })
      .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
      .replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  }

  function encodeXml(value) {
    return String(value || "").replace(/&/g, "&amp;")
      .replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/\r?\n/g, "&#x000A;");
  }

  function hash(value) {
    var h = 2166136261;
    for (var i = 0; i < value.length; i++) {
      h ^= value.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16);
  }

  function cacheKey(source, text) {
    return "yt_caption_v2_cache_" + hash(source + "|" + TARGET + "|" + text);
  }

  function readCache(source, text) {
    try {
      var raw = $prefs.valueForKey(cacheKey(source, text));
      if (!raw) return "";
      var item = JSON.parse(raw);
      if (item && item.expiresAt > Date.now() && typeof item.value === "string") return item.value;
    } catch (_) {}
    return "";
  }

  function writeCache(source, text, value) {
    if (!value) return;
    try {
      $prefs.setValueForKey(JSON.stringify({
        value: value,
        expiresAt: Date.now() + CACHE_TTL
      }), cacheKey(source, text));
    } catch (_) {}
  }

  function parseGoogle(body) {
    var data = JSON.parse(body);
    if (!Array.isArray(data) || !Array.isArray(data[0])) return "";
    return data[0].map(function (part) {
      return part && typeof part[0] === "string" ? part[0] : "";
    }).join("").trim();
  }

  function translateOne(text, source) {
    var url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=" +
      encodeURIComponent(source) + "&tl=" + TARGET + "&dt=t&q=" + encodeURIComponent(text);
    return $task.fetch({
      url: url,
      method: "GET",
      timeout: 5000,
      headers: { "Accept": "application/json" }
    }).then(function (response) {
      if (!response || response.statusCode !== 200 || !response.body) return "";
      return parseGoogle(response.body);
    }).catch(function () { return ""; });
  }

  function translateCues(cues, source) {
    var output = new Array(cues.length);
    var jobs = [];
    var seen = {};
    for (var i = 0; i < cues.length; i++) {
      var text = String(cues[i].text || "").trim();
      if (!text) continue;
      var cached = readCache(source, text);
      if (cached) {
        output[i] = cached;
        continue;
      }
      var key = "$" + text;
      if (seen[key] !== undefined) {
        output[i] = { duplicateOf: seen[key] };
      } else {
        seen[key] = i;
        jobs.push({ index: i, text: text });
      }
    }

    var cursor = 0;
    function worker() {
      if (cursor >= jobs.length) return Promise.resolve();
      var job = jobs[cursor++];
      return translateOne(job.text, source).then(function (translated) {
        if (translated) {
          output[job.index] = translated;
          writeCache(source, job.text, translated);
        }
      }).then(worker);
    }

    var workers = [];
    var count = Math.min(12, jobs.length);
    for (var w = 0; w < count; w++) workers.push(worker());
    return Promise.all(workers).then(function () {
      for (var k = 0; k < output.length; k++) {
        if (output[k] && typeof output[k] === "object" &&
            output[k].duplicateOf !== undefined) {
          output[k] = output[output[k].duplicateOf] || "";
        }
      }
      return output;
    });
  }

  function parseXml(body) {
    var cues = [];
    var match;
    var pRe = /<p\b([^>]*)>([\s\S]*?)<\/p>/gi;
    while ((match = pRe.exec(body)) !== null && cues.length < MAX_CUES) {
      var parts = [];
      var sRe = /<s\b[^>]*>([\s\S]*?)<\/s>/gi;
      var seg;
      while ((seg = sRe.exec(match[2])) !== null) parts.push(decodeXml(seg[1]));
      var value = (parts.length ? parts.join("") :
        decodeXml(match[2].replace(/<[^>]*>/g, ""))).trim();
      if (value) cues.push({ text: value, start: match.index, end: pRe.lastIndex, tag: "p", attrs: match[1] });
    }
    if (cues.length) return cues;

    var tRe = /<text\b([^>]*)>([\s\S]*?)<\/text>/gi;
    while ((match = tRe.exec(body)) !== null && cues.length < MAX_CUES) {
      var text = decodeXml(match[2].replace(/<[^>]*>/g, "")).trim();
      if (text) cues.push({ text: text, start: match.index, end: tRe.lastIndex, tag: "text", attrs: match[1] });
    }
    return cues;
  }

  function parseJson3(body) {
    var data;
    try { data = JSON.parse(body); } catch (_) { return null; }
    if (!data || !Array.isArray(data.events)) return null;
    var events = [];
    for (var i = 0; i < data.events.length && events.length < MAX_CUES; i++) {
      var event = data.events[i];
      if (!event || !Array.isArray(event.segs)) continue;
      var text = event.segs.map(function (seg) {
        return seg && typeof seg.utf8 === "string" ? seg.utf8 : "";
      }).join("").trim();
      if (text) events.push({ event: event, text: text });
    }
    return { data: data, events: events };
  }

  try {
    if (!original || original.length > MAX_BODY) { finish(original); return; }
    var source = getSource();
    if (!source) { finish(original); return; }

    // Keep the original caption body as a guaranteed fallback.
    watchdog = setTimeout(function () { finish(original); }, 11000);

    var json = parseJson3(original);
    if (json) {
      if (!json.events.length) { finish(original); return; }
      translateCues(json.events.map(function (item) { return { text: item.text }; }), source)
        .then(function (translations) {
          if (finished) return;
          var changed = false;
          json.events.forEach(function (item, index) {
            if (!translations[index]) return;
            item.event.segs = [{ utf8: translations[index] }];
            changed = true;
          });
          finish(changed ? JSON.stringify(json.data) : original);
        }).catch(function () { finish(original); });
      return;
    }

    var cues = parseXml(original);
    if (!cues.length) { finish(original); return; }
    translateCues(cues, source).then(function (translations) {
      if (finished) return;
      var result = "";
      var cursor = 0;
      var changed = false;
      for (var i = 0; i < cues.length; i++) {
        var cue = cues[i];
        result += original.slice(cursor, cue.start);
        if (translations[i]) {
          result += "<" + cue.tag + cue.attrs + ">" +
            (cue.tag === "p" ?
              "<s ac=\"0\">" + encodeXml(translations[i]) + "</s>" :
              encodeXml(translations[i])) +
            "</" + cue.tag + ">";
          changed = true;
        } else {
          result += original.slice(cue.start, cue.end);
        }
        cursor = cue.end;
      }
      result += original.slice(cursor);
      finish(changed ? result : original);
    }).catch(function () { finish(original); });
  } catch (_) {
    finish(original);
  }
})();