(function () {
  "use strict";

  function decodeBase64Utf8(input) {
    var alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    var clean = String(input || "").replace(/\s/g, "").replace(/-/g, "+").replace(/_/g, "/");
    clean = clean.replace(/[^A-Za-z0-9+/=]/g, "");
    if (!clean || clean.length < 4) return "";

    var bytes = [], buffer = 0, bits = 0;
    for (var i = 0; i < clean.length; i++) {
      var c = clean.charAt(i);
      if (c === "=") break;
      var value = alphabet.indexOf(c);
      if (value < 0) return "";
      buffer = (buffer << 6) | value;
      bits += 6;
      if (bits >= 8) {
        bits -= 8;
        bytes.push((buffer >> bits) & 255);
      }
    }

    var encoded = "";
    for (var j = 0; j < bytes.length; j++) {
      encoded += "%" + ("0" + bytes[j].toString(16)).slice(-2);
    }
    try {
      return decodeURIComponent(encoded);
    } catch (_) {
      return "";
    }
  }

  function getQueryValue(url, key) {
    var query = String(url || "").split("?")[1] || "";
    query = query.split("#")[0];
    var parts = query.split("&");
    for (var i = 0; i < parts.length; i++) {
      var pair = parts[i].split("=");
      var name = pair.shift();
      if (name !== key) continue;
      var value = pair.join("=");
      try {
        return decodeURIComponent(value.replace(/\+/g, "%2B"));
      } catch (_) {
        return value;
      }
    }
    return "";
  }

  function getHost(url) {
    var match = /^https?:\/\/([^/?#]+)/i.exec(String(url || ""));
    if (!match) return "";
    return match[1].replace(/:\d+$/, "").toLowerCase();
  }

  try {
    var body = typeof $response !== "undefined" && $response ? $response.body : "";
    if (typeof body !== "string" || !body || body.length > 2 * 1024 * 1024) {
      $done({});
      return;
    }

    var match = /var\s+cgiData\s*=\s*([\s\S]*?);\s*<\/script>/i.exec(body);
    if (!match) {
      $done({});
      return;
    }

    var data;
    try {
      data = JSON.parse(match[1]);
    } catch (_) {
      $done({});
      return;
    }

    var buttons = data && data.btns;
    if (!Array.isArray(buttons) || !buttons.length ||
        !buttons[0] || typeof buttons[0].url !== "string") {
      $done({});
      return;
    }

    var encoded = getQueryValue(buttons[0].url, "url");
    if (!encoded) {
      $done({});
      return;
    }

    var target = decodeBase64Utf8(encoded);
    if (!/^https?:\/\/[^\s]+$/i.test(target)) {
      $done({});
      return;
    }

    var host = getHost(target);
    if (!host || host === "weixin110.qq.com" || host === "security.wechat.com") {
      $done({});
      return;
    }

    if (typeof $notify === "function") {
      $notify("微信链接", "已提取原始链接", target, {"open-url": target});
    }
    $done({});
  } catch (_) {
    $done({});
  }
})();