(function () {
  "use strict";
  try {
    var headers = ($request && $request.headers) || {};
    var value = "";
    var names = ["channelid","ChannelId"];
    for (var i = 0; i < names.length; i++) {
      var key = names[i];
      if (headers[key] !== undefined && headers[key] !== null) {
        value = String(headers[key]);
        if (value) break;
      }
    }
    if (!value) {
      var lower = {};
      Object.keys(headers).forEach(function (key) { lower[key.toLowerCase()] = headers[key]; });
      for (var j = 0; j < names.length; j++) {
        var candidate = lower[names[j].toLowerCase()];
        if (candidate !== undefined && candidate !== null && String(candidate)) {
          value = String(candidate);
          break;
        }
      }
    }
    if (value && ["getStartParam","getAdverInfo","recommond_center"].some(function (word) { return value.indexOf(word) !== -1; })) {
      return $done({ status: "HTTP/1.1 404 Not Found" });
    }
    return $done({});
  } catch (e) {
    return $done({});
  }
})();