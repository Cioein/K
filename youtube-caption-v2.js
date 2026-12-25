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

  function readParam(parts, name) {
    for (var i = 0; i < parts.length; i++) {
      var pair = parts[i].split("=");
      if (decode(pair[0]).toLowerCase() === name) {
        return decode(pair.slice(1).join("="));
      }
    }
    return "";
  }

  try {
    var q = path.indexOf("?");
    if (method !== "GET" || path.indexOf("/api/timedtext") < 0 || q < 0) {
      $done({});
      return;
    }

    var base = path.slice(0, q);
    var parts = path.slice(q + 1).split("&");

    // Do not modify caption-track discovery/list requests.
    var source = readParam(parts, "lang");
    var type = readParam(parts, "type").toLowerCase();
    if (!source || type === "list" || type === "track") {
      $done({});
      return;
    }

    // Original Chinese captions should remain untouched.
    if (/^zh(?:[-_]|$)/i.test(source)) {
      $done({});
      return;
    }

    var output = [];
    var hasTarget = false;

    for (var i = 0; i < parts.length; i++) {
      var pair = parts[i].split("=");
      var key = decode(pair[0]).toLowerCase();

      if (key === "tlang") {
        if (!hasTarget) {
          var currentTarget = decode(pair.slice(1).join("="));
          if (currentTarget.toLowerCase() === TARGET.toLowerCase()) {
            output.push(parts[i]);
            hasTarget = true;
          } else {
            output.push("tlang=" + TARGET);
            hasTarget = true;
          }
        }
      } else {
        output.push(parts[i]);
      }
    }

    if (!hasTarget) output.push("tlang=" + TARGET);

    var modifiedPath = base + "?" + output.join("&");
    if (modifiedPath !== path) {
      console.log("[YT-Caption] translation target set: " + TARGET);
      $done({ path: modifiedPath });
    } else {
      $done({});
    }
  } catch (e) {
    console.log("[YT-Caption] request rewrite fallback: " + String(e));
    $done({});
  }
})();