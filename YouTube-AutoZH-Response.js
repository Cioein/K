// YouTube Auto Chinese for Quantumult X
// Translate srv3 timedtext cue text and preserve YouTube timing/attributes.
(function () {
  var sid = String($request.sessionIndex || "");
  var key = "yt_qx_autozh_" + sid;
  var rawMeta = sid ? $prefs.valueForKey(key) : "";
  var meta = null;

  try { meta = rawMeta ? JSON.parse(rawMeta) : null; } catch (e) {}
  if (sid && rawMeta) $prefs.removeValueForKey(key);

  var body = String($response.body || "");
  var headers = Object.assign({}, $response.headers || {});

  function finishUnchanged(reason) {
    headers["X-QX-AutoZH"] = reason;
    console.log("[YT-AutoZH] " + reason);
    $done({ body: body, headers: headers });
  }

  if (!meta || !meta.targetLang) {
    finishUnchanged("skip-no-session-meta");
    return;
  }

  if (String(meta.sourceLang || "").toLowerCase().split(/[-_]/)[0] === "zh") {
    finishUnchanged("skip-source-already-chinese");
    return;
  }

  if (!body || body.length > 260000) {
    finishUnchanged("skip-empty-or-body-limit");
    return;
  }

  function decodeXml(s) {
    return String(s || "")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&#39;/g, "'")
      .replace(/&#x27;/g, "'")
      .replace(/&#x([0-9a-f]+);/gi, function (_, n) { return String.fromCharCode(parseInt(n, 16)); })
      .replace(/&#([0-9]+);/g, function (_, n) { return String.fromCharCode(parseInt(n, 10)); })
      .replace(/&amp;/g, "&");
  }

  function encodeXml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  var tagName = "s";
  var segmentRegex = /<s\b([^>]*)>([\s\S]*?)<\/s>/g;
  var segments = [];
  var match;

  while ((match = segmentRegex.exec(body)) !== null) {
    var text = decodeXml(String(match[2] || "").replace(/<[^>]+>/g, "")).trim();
    if (text) {
      segments.push({ text: text, translated: "" });
    } else {
      segments.push({ text: "", translated: "" });
    }
  }

  // Legacy timedtext fallback.
  if (segments.length === 0) {
    tagName = "text";
    segmentRegex = /<text\b([^>]*)>([\s\S]*?)<\/text>/g;
    while ((match = segmentRegex.exec(body)) !== null) {
      var legacyText = decodeXml(String(match[2] || "").replace(/<[^>]+>/g, "")).trim();
      if (legacyText) segments.push({ text: legacyText, translated: "" });
    }
  }

  var translatable = [];
  for (var i = 0; i < segments.length; i++) {
    if (segments[i].text) translatable.push(i);
  }

  if (!translatable.length) {
    finishUnchanged("skip-no-cues");
    return;
  }

  var batches = [];
  var current = [];
  var currentPayload = "";

  for (var j = 0; j < translatable.length; j++) {
    var idx = translatable[j];
    var line = "@@QX" + idx + "@@ " + segments[idx].text;
    var nextPayload = currentPayload ? currentPayload + "\n" + line : line;
    if (current.length && encodeURIComponent(nextPayload).length > 3200) {
      batches.push(current);
      current = [idx];
      currentPayload = line;
    } else {
      current.push(idx);
      currentPayload = nextPayload;
    }
  }
  if (current.length) batches.push(current);

  function parseGoogle(data) {
    var json = JSON.parse(data);
    if (!json || !json[0] || !Array.isArray(json[0])) throw new Error("bad-google-json");
    var out = "";
    for (var i = 0; i < json[0].length; i++) {
      if (json[0][i] && json[0][i][0]) out += json[0][i][0];
    }
    return out;
  }

  function translateBatch(indices) {
    var text = indices.map(function (idx) {
      return "@@QX" + idx + "@@ " + segments[idx].text;
    }).join("\n");

    var url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=zh-CN&dt=t&q=" + encodeURIComponent(text);
    return $task.fetch({
      url: url,
      method: "GET",
      headers: { "User-Agent": "Mozilla/5.0 QuantumultX YouTube Subtitle" }
    }).then(function (resp) {
      var status = Number(resp.statusCode || resp.status || 0);
      if (status !== 200 || !resp.body) throw new Error("google-http-" + status);
      var translated = parseGoogle(resp.body);
      var found = {};
      var re = /@@QX(\d+)@@\s*([\s\S]*?)(?=@@QX\d+@@|$)/g;
      var m;
      while ((m = re.exec(translated)) !== null) {
        var id = Number(m[1]);
        var value = String(m[2] || "").trim();
        if (value) found[id] = value;
      }
      for (var k = 0; k < indices.length; k++) {
        var expected = indices[k];
        if (!found.hasOwnProperty(expected)) throw new Error("translation-marker-missing-" + expected);
        segments[expected].translated = found[expected];
      }
    });
  }

  var nextBatch = 0;
  function worker() {
    return new Promise(function (resolve, reject) {
      function runNext() {
        if (nextBatch >= batches.length) {
          resolve();
          return;
        }
        var batch = batches[nextBatch++];
        translateBatch(batch).then(runNext).catch(reject);
      }
      runNext();
    });
  }

  var workers = [];
  var workerCount = Math.min(3, batches.length);
  for (var w = 0; w < workerCount; w++) workers.push(worker());

  Promise.all(workers).then(function () {
    var cursor = 0;
    var translatedBody = body.replace(segmentRegex, function (full, attrs, inner) {
      var original = decodeXml(String(inner || "").replace(/<[^>]+>/g, "")).trim();
      if (!original) return full;
      var translated = segments[cursor] ? segments[cursor].translated : "";
      cursor++;
      if (!translated) throw new Error("missing-final-cue-translation");
      return "<" + tagName + attrs + ">" + encodeXml(translated) + "</" + tagName + ">";
    });

    headers["X-QX-AutoZH"] = "translated-" + translatable.length + "-cues";
    console.log("[YT-AutoZH] translated " + translatable.length + " cues in " + batches.length + " batches");
    $done({ body: translatedBody, headers: headers });
  }).catch(function (err) {
    finishUnchanged("translate-failed-" + String(err && err.message || err).slice(0, 80));
  });
})();
