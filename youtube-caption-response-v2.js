(function () {
  "use strict";
  var MAX_BODY = 2 * 1024 * 1024;
  var MAX_CUES = 120;
  var TARGET = "zh-CN";

  var finished = false;
  var watchdog = null;

  function finish(body) {
    if (finished) return;
    finished = true;
    if (watchdog !== null) clearTimeout(watchdog);
    if (typeof body === "string") $done({ body: body });
    else $done();
  }

  function decodeXml(s) {
    return String(s || "")
      .replace(/&#x([0-9a-f]+);/gi, function (_, n) { return String.fromCodePoint(parseInt(n, 16)); })
      .replace(/&#(\d+);/g, function (_, n) { return String.fromCodePoint(parseInt(n, 10)); })
      .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
      .replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  }

  function encodeXml(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/\r?\n/g, "&#x000A;");
  }

  function metaForRequest() {
    try {
      var rawUrl = $request && $request.url ? String($request.url) : "";
      if (rawUrl) {
        var query = rawUrl.split("#")[0].split("?")[1] || "";
        var params = {};
        query.split("&").forEach(function (part) {
          if (!part) return;
          var pair = part.split("=");
          var key = decodeURIComponent(pair.shift().replace(/\+/g, " "));
          var value = decodeURIComponent(pair.join("=").replace(/\+/g, " "));
          params[key] = value;
        });
        var lang = String(params.lang || "").trim();
        var source = lang.toLowerCase().replace(/_/g, "-").split("-")[0];
        if (lang && /^(zh|cmn|yue)$/.test(source)) return null;
        if (lang && !/^(und|unknown|mul)$/.test(source)) {
          return { sourceLang: source };
        }
      }
      var session = ($response && $response.sessionIndex !== undefined) ?
        $response.sessionIndex : ($request && $request.sessionIndex);
      if (session === undefined || session === null || String(session) === "") return null;
      var stored = $prefs.valueForKey("yt_caption_v2_" + String(session));
      if (!stored) return null;
      var meta = JSON.parse(stored);
      if (!meta || !meta.expiresAt || Date.now() > meta.expiresAt) return null;
      return meta;
    } catch (_) { return null; }
  }

  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16);
  }

  function cacheKey(text, source) {
    return "yt_caption_v2_cache_" + hash(source + "|" + TARGET + "|" + text);
  }

  function getCache(text, source) {
    try {
      var raw = $prefs.valueForKey(cacheKey(text, source));
      if (!raw) return "";
      var item = JSON.parse(raw);
      return item && item.expiresAt > Date.now() ? item.value || "" : "";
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
    var output = "";
    for (var i = 0; i < data[0].length; i++) {
      if (data[0][i] && typeof data[0][i][0] === "string") output += data[0][i][0];
    }
    return output;
  }

  function parseMarked(text) {
    var result = {}, re = /@@QX(\d{1,3})@@([\s\S]*?)(?=@@QX\d{1,3}@@|$)/g, match;
    while ((match = re.exec(text)) !== null) {
      var value = String(match[2] || "").replace(/^\s+|\s+$/g, "");
      if (value) result[Number(match[1])] = value;
    }
    return result;
  }

  function getOne(text, source) {
    var url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=" +
      encodeURIComponent(source || "en") + "&tl=" + TARGET + "&dt=t&q=" + encodeURIComponent(text);
    return $task.fetch({ url: url, method: "GET", timeout: 5000, headers: { "Accept": "application/json" } })
      .then(function (response) {
        if (!response || response.statusCode !== 200 || !response.body) return "";
        return parseGoogle(response.body);
      }).catch(function () { return ""; });
  }

  function translate(cues, source) {
    var output = new Array(cues.length);
    var fallbackQueue = [];
    var fallbackActive = 0;

    function pumpFallback() {
      while (fallbackActive < 6 && fallbackQueue.length) {
        (function (job) {
          fallbackActive++;
          Promise.resolve().then(function () {
            return getOne(job.item.text, source);
          }).then(function (translated) {
            if (translated) {
              output[job.item.index] = translated;
              putCache(job.item.text, source, translated);
            }
          }).then(function () {
            fallbackActive--;
            job.resolve();
            pumpFallback();
          }, function () {
            fallbackActive--;
            job.resolve();
            pumpFallback();
          });
        })(fallbackQueue.shift());
      }
    }

    function runFallback(items) {
      return Promise.all(items.map(function (item) {
        return new Promise(function (resolve) {
          fallbackQueue.push({ item: item, resolve: resolve });
          pumpFallback();
        });
      }));
    }

    var missing = [];
    var duplicates = [];
    var pendingByText = Object.create(null);
    for (var i = 0; i < cues.length; i++) {
      var cached = getCache(cues[i].text, source);
      if (cached) {
        output[i] = cached;
        continue;
      }
      var textKey = JSON.stringify([source || "en", cues[i].text]);
      if (Object.prototype.hasOwnProperty.call(pendingByText, textKey)) {
        duplicates.push({ index: i, primary: pendingByText[textKey] });
      } else {
        pendingByText[textKey] = i;
        missing.push({ index: i, text: cues[i].text });
      }
    }

    var groups = [];
    var currentGroup = [];
    var currentChars = 0;
    for (var offset = 0; offset < missing.length; offset++) {
      var candidate = missing[offset];
      var candidateSize = candidate.text.length + 16;
      if (currentGroup.length && (currentGroup.length >= 30 || currentChars + candidateSize > 2800)) {
        groups.push(currentGroup);
        currentGroup = [];
        currentChars = 0;
      }
      currentGroup.push(candidate);
      currentChars += candidateSize;
    }
    if (currentGroup.length) groups.push(currentGroup);

    function runGroup(group) {
      if (!group.length) return Promise.resolve();
      var lines = group.map(function (item) {
        return "@@QX" + item.index + "@@ " + item.text;
      });
      var url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=" +
        encodeURIComponent(source || "en") + "&tl=" + TARGET + "&dt=t";
      return $task.fetch({
        url: url, method: "POST", timeout: 5000,
        headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8", "Accept": "application/json" },
        body: "q=" + encodeURIComponent(lines.join("\n"))
      }).then(function (response) {
        var marked = {};
        if (response && response.statusCode === 200 && response.body) {
          try { marked = parseMarked(parseGoogle(response.body)); } catch (_) {}
        }
        var failed = [];
        for (var j = 0; j < group.length; j++) {
          var item = group[j];
          var translated = marked[item.index] || "";
          if (translated) {
            output[item.index] = translated;
            putCache(item.text, source, translated);
          } else failed.push(item);
        }
        if (!failed.length) return;
        return runFallback(failed);
      }).catch(function (error) {
        return runFallback(group);
      });
    }

    var nextGroup = 0;
    function worker() {
      if (nextGroup >= groups.length) return Promise.resolve();
      var group = groups[nextGroup++];
      return runGroup(group).then(worker);
    }
    var workers = [];
    var workerCount = Math.min(6, groups.length);
    for (var w = 0; w < workerCount; w++) workers.push(worker());
    return Promise.all(workers).then(function () {
      for (var i = 0; i < duplicates.length; i++) {
        var duplicate = duplicates[i];
        output[duplicate.index] = output[duplicate.primary] || "";
      }
      return output;
    });
  }

  function xmlCues(body) {
    var cues = [], mode = "", match;
    var pRe = /<p\b([^>]*)>([\s\S]*?)<\/p>/gi;
    var tRe = /<text\b([^>]*)>([\s\S]*?)<\/text>/gi;
    while ((match = pRe.exec(body)) !== null && cues.length < MAX_CUES) {
      var parts = [], sr = /<s\b[^>]*>([\s\S]*?)<\/s>/gi, sm;
      while ((sm = sr.exec(match[2])) !== null) parts.push(decodeXml(sm[1]));
      var text = (parts.length ? parts.join("") : decodeXml(match[2].replace(/<[^>]*>/g, ""))).trim();
      if (text) cues.push({ text: text, start: match.index, end: pRe.lastIndex, attrs: match[1] });
    }
    if (cues.length) return { mode: "p", cues: cues };
    while ((match = tRe.exec(body)) !== null && cues.length < MAX_CUES) {
      var value = decodeXml(match[2].replace(/<[^>]*>/g, "")).trim();
      if (value) cues.push({ text: value, start: match.index, end: tRe.lastIndex, attrs: match[1] });
    }
    return cues.length ? { mode: "text", cues: cues } : null;
  }

  try {
    if (!$response || typeof $response.body !== "string") { finish(); return; }
    var meta = metaForRequest();
    var original = $response.body;
    if (!meta || !original || original.length > MAX_BODY) {
      finish();
      return;
    }

    // Always return the untouched captions before QX's script execution limit.
    watchdog = setTimeout(function () { finish(original); }, 7500);

    var json = null;
    try { json = JSON.parse(original); } catch (_) {}
    if (json && Array.isArray(json.events)) {
      var events = [];
      for (var i = 0; i < json.events.length && events.length < MAX_CUES; i++) {
        var event = json.events[i];
        if (!event || !Array.isArray(event.segs)) continue;
        var text = event.segs.map(function (seg) { return seg && typeof seg.utf8 === "string" ? seg.utf8 : ""; }).join("").trim();
        if (text) events.push({ event: event, text: text });
      }
      if (!events.length) { finish(); return; }
      translate(events.map(function (x) { return { text: x.text }; }), meta.sourceLang || "en").then(function (translations) {
        for (var j = 0; j < events.length; j++) {
          if (!translations[j]) continue;
          events[j].event.segs = [{ utf8: translations[j] }];
        }
        finish(JSON.stringify(json));
      }).catch(function (error) {
        finish();
      });
      return;
    }

    var parsed = xmlCues(original);
    if (!parsed) {
      finish();
      return;
    }
    translate(parsed.cues, meta.sourceLang || "en").then(function (translations) {
      var result = "";
      var cursor = 0;
      for (var k = 0; k < parsed.cues.length; k++) {
        var cue = parsed.cues[k];
        result += original.slice(cursor, cue.start);
        if (!translations[k]) result += original.slice(cue.start, cue.end);
        else if (parsed.mode === "p") result += "<p" + cue.attrs + "><s ac=\"0\">" + encodeXml(translations[k]) + "</s></p>";
        else result += "<text" + cue.attrs + ">" + encodeXml(translations[k]) + "</text>";
        cursor = cue.end;
      }
      result += original.slice(cursor);
      finish(result !== original ? result : undefined);
    }).catch(function (error) {
      finish();
    });
  } catch (error) {
    finish();
  }
})();