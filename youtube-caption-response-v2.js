(function () {
  "use strict";

  var MAX_BODY = 2 * 1024 * 1024;
  var MAX_CUES = 160;
  var TARGET = "zh-CN";
  var finished = false;
  var watchdog = null;
  var original = ($response && typeof $response.body === "string") ? $response.body : "";

  function finish(body) {
    if (finished) return;
    finished = true;
    if (watchdog !== null) clearTimeout(watchdog);
    $done({ body: typeof body === "string" ? body : original });
  }

  function getParams(url) {
    var result = {};
    var query = String(url || "").split("#")[0].split("?")[1] || "";
    query.split("&").forEach(function (part) {
      if (!part) return;
      var pair = part.split("=");
      try {
        var key = decodeURIComponent(pair.shift().replace(/\+/g, " "));
        var value = decodeURIComponent(pair.join("=").replace(/\+/g, " "));
        result[key] = value;
      } catch (_) {}
    });
    return result;
  }

  function sourceLanguage() {
    var params = getParams($request && $request.url);
    var lang = String(params.lang || "").trim().toLowerCase().replace(/_/g, "-");
    var base = lang.split("-")[0];
    if (String(params.tlang || "").toLowerCase() === "zh-cn") return null;
    if (/^(zh|cmn|yue)$/.test(base)) return null;
    if (/^(und|unknown|mul)$/.test(base)) return "auto";
    return lang ? base : "auto";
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

  function parseGoogle(body) {
    var data = JSON.parse(body);
    if (!Array.isArray(data) || !Array.isArray(data[0])) return "";
    return data[0].map(function (part) {
      return part && typeof part[0] === "string" ? part[0] : "";
    }).join("");
  }

  function parseMarked(value) {
    var found = {};
    var re = /@@QX(\d{3})@@([\s\S]*?)(?=@@QX\d{3}@@|$)/g;
    var match;
    while ((match = re.exec(value)) !== null) {
      var translated = String(match[2] || "").trim();
      if (translated) found[Number(match[1])] = translated;
    }
    return found;
  }

  function translateGroup(items, source) {
    var lines = items.map(function (item, index) {
      return "@@QX" + ("000" + index).slice(-3) + "@@ " + item.text;
    });
    var url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=" +
      encodeURIComponent(source) + "&tl=" + TARGET + "&dt=t";
    return $task.fetch({
      url: url,
      method: "POST",
      timeout: 4500,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
        "Accept": "application/json"
      },
      body: "q=" + encodeURIComponent(lines.join("\n"))
    }).then(function (response) {
      if (!response || response.statusCode !== 200 || !response.body) return {};
      return parseMarked(parseGoogle(response.body));
    }).catch(function () { return {}; });
  }

  function translateCues(cues, source) {
    var output = new Array(cues.length);
    var cache = {};
    var jobs = [];
    var groups = [];
    var current = [];
    var chars = 0;

    for (var i = 0; i < cues.length; i++) {
      var key = source + "|" + cues[i].text;
      if (Object.prototype.hasOwnProperty.call(cache, key)) {
        output[i] = cache[key];
        continue;
      }
      var duplicate = -1;
      for (var d = 0; d < jobs.length; d++) {
        if (jobs[d].key === key) { duplicate = jobs[d].index; break; }
      }
      if (duplicate >= 0) {
        output[i] = { duplicateOf: duplicate };
        continue;
      }
      var job = { index: i, text: cues[i].text, key: key };
      jobs.push(job);
      current.push(job);
      chars += job.text.length + 18;
      if (current.length >= 18 || chars >= 1800) {
        groups.push(current);
        current = [];
        chars = 0;
      }
    }
    if (current.length) groups.push(current);

    var next = 0;
    function worker() {
      if (next >= groups.length) return Promise.resolve();
      var group = groups[next++];
      return translateGroup(group, source).then(function (translated) {
        group.forEach(function (job, index) {
          var value = translated[index];
          if (value) {
            output[job.index] = value;
            cache[job.key] = value;
          }
        });
      }).then(worker);
    }

    return Promise.all([worker(), worker()]).then(function () {
      for (var k = 0; k < output.length; k++) {
        if (output[k] && output[k].duplicateOf !== undefined) {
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
      var pieces = [];
      var segRe = /<s\b[^>]*>([\s\S]*?)<\/s>/gi;
      var seg;
      while ((seg = segRe.exec(match[2])) !== null) pieces.push(decodeXml(seg[1]));
      var text = (pieces.length ? pieces.join("") : decodeXml(match[2].replace(/<[^>]*>/g, ""))).trim();
      if (text) cues.push({ text: text, start: match.index, end: pRe.lastIndex, tag: "p", attrs: match[1] });
    }
    if (cues.length) return cues;

    var tRe = /<text\b([^>]*)>([\s\S]*?)<\/text>/gi;
    while ((match = tRe.exec(body)) !== null && cues.length < MAX_CUES) {
      var value = decodeXml(match[2].replace(/<[^>]*>/g, "")).trim();
      if (value) cues.push({ text: value, start: match.index, end: tRe.lastIndex, tag: "text", attrs: match[1] });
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
    var source = sourceLanguage();
    if (!source) { finish(original); return; }

    // Fail open: the untouched subtitle body is always the fallback.
    watchdog = setTimeout(function () { finish(original); }, 9000);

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
      cues.forEach(function (cue, index) {
        result += original.slice(cursor, cue.start);
        if (translations[index]) {
          result += "<" + cue.tag + cue.attrs + ">" +
            (cue.tag === "p" ? "<s ac=\"0\">" + encodeXml(translations[index]) + "</s>" :
              encodeXml(translations[index])) +
            "</" + cue.tag + ">";
          changed = true;
        } else {
          result += original.slice(cue.start, cue.end);
        }
        cursor = cue.end;
      });
      result += original.slice(cursor);
      finish(changed ? result : original);
    }).catch(function () { finish(original); });
  } catch (_) {
    finish(original);
  }
})();