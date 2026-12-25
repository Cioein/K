(function () {
  "use strict";

  var TARGET = "zh-Hans";
  var request = $request || {};
  var path = String(request.path || "");
  var method = String(request.method || "GET").toUpperCase();

  function decode(value) {
    try { return decodeURIComponent(String(value).replace(/\+/g, " ")); }
    catch (_) { return String(value); }
  }

  function getParam(parts, name) {
    for (var i = 0; i < parts.length; i++) {
      var pair = parts[i].split("=");
      if (decode(pair[0]).toLowerCase() === name) {
        return decode(pair.slice(1).join("="));
      }
    }
    return "";
  }

  try {
    if (method !== "GET" || path.indexOf("/api/timedtext") < 0) {
      $done({});
      return;
    }

    var q = path.indexOf("?");
    if (q < 0) {
      $done({});
      return;
    }

    var base = path.slice(0, q);
    var query = path.slice(q + 1);
    var parts = query ? query.split("&") : [];
    var source = getParam(parts, "lang");

    if (/^zh(?:[-_]|$)/i.test(source)) {
      $done({});
      return;
    }

    var output = [];
    var inserted = false;

    for (var i = 0; i < parts.length; i++) {
      var key = decode(parts[i].split("=")[0]).toLowerCase();
      if (key === "tlang") {
        if (!inserted) {
          output.push("tlang=" + TARGET);
          inserted = true;
        }
      } else {
        output.push(parts[i]);
      }
    }

    if (!inserted) output.push("tlang=" + TARGET);

    var modifiedPath = base + "?" + output.join("&");
    if (modifiedPath !== path) {
      console.log("[YT-Caption] requested translated track: " + TARGET);
      $done({ path: modifiedPath });
    } else {
      $done({});
    }
  } catch (e) {
    console.log("[YT-Caption] request rewrite fallback: " + String(e));
    $done({});
  }
})();