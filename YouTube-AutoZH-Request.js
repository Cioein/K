// YouTube Auto Chinese for Quantumult X
// Intercept tlang requests, save translation intent by sessionIndex,
// and fetch the original timedtext without tlang.
(function () {
  var url = String($request.url || "");
  var path = String($request.path || "");
  var sid = String($request.sessionIndex || "");
  var key = "yt_qx_autozh_" + sid;

  function getParam(query, name) {
    var parts = String(query || "").split("&");
    for (var i = 0; i < parts.length; i++) {
      var pair = parts[i].split("=");
      var k = pair[0] || "";
      try { k = decodeURIComponent(k.replace(/\+/g, " ")); } catch (e) {}
      if (k === name) {
        try { return decodeURIComponent((pair.slice(1).join("=") || "").replace(/\+/g, " ")); }
        catch (e2) { return pair.slice(1).join("=") || ""; }
      }
    }
    return "";
  }

  var q = path.indexOf("?");
  if (q < 0 || !sid) {
    console.log("[YT-AutoZH] request skipped: no query/session");
    $done({});
    return;
  }

  var base = path.substring(0, q);
  var parts = path.substring(q + 1).split("&");
  var kept = [];
  var target = "";

  for (var i = 0; i < parts.length; i++) {
    var pair = parts[i].split("=");
    var name = pair[0] || "";
    try { name = decodeURIComponent(name.replace(/\+/g, " ")); } catch (e) {}
    if (name.toLowerCase() === "tlang") {
      target = pair.slice(1).join("=") || "";
    } else {
      kept.push(parts[i]);
    }
  }

  if (!target) {
    $done({});
    return;
  }

  var sourceLang = getParam(path.substring(q + 1), "lang") || "auto";
  var meta = {
    sourceLang: sourceLang,
    targetLang: "zh-CN",
    createdAt: Date.now()
  };

  $prefs.setValueForKey(JSON.stringify(meta), key);
  var cleanPath = base + (kept.length ? "?" + kept.join("&") : "");

  console.log("[YT-AutoZH] captured " + sourceLang + " -> zh-CN; tlang removed");
  $done({ path: cleanPath });
})();
