// YouTube 简体中文字幕翻译（Quantumult X）
// 仅对非中文原字幕请求官方 tlang=zh-Hans 机翻；失败时保留原字幕。
// 不修改 Player / GetWatch，也不改动视频播放请求。
(function () {
  "use strict";
  var originalUrl = ($request && $request.url) ? $request.url : "";
  if (!/^https:\/\/www\.youtube\.com\/api\/timedtext\?/i.test(originalUrl)) {
    $done({});
    return;
  }
  if (/[?&]_ytzhsub=1(?:&|$)/i.test(originalUrl)) {
    $done({});
    return;
  }
  var langMatch = originalUrl.match(/[?&]lang=([^&]+)/i);
  if (!langMatch) {
    $done({});
    return;
  }
  var sourceLang = "";
  try {
    sourceLang = decodeURIComponent(langMatch[1]).toLowerCase().replace(/_/g, "-");
  } catch (e) {
    sourceLang = String(langMatch[1]).toLowerCase();
  }
  if (/^zh(?:-|$)/i.test(sourceLang)) {
    $done({});
    return;
  }
  var translatedUrl;
  if (/[?&]tlang=[^&]*/i.test(originalUrl)) {
    translatedUrl = originalUrl.replace(/([?&]tlang=)[^&]*/i, "$1zh-Hans");
  } else {
    translatedUrl = originalUrl + "&tlang=zh-Hans";
  }
  translatedUrl += "&_ytzhsub=1";
  var headers = {};
  var sourceHeaders = ($request && $request.headers) ? $request.headers : {};
  Object.keys(sourceHeaders).forEach(function (key) {
    var lower = key.toLowerCase();
    if (lower !== "host" && lower !== "cookie") headers[key] = sourceHeaders[key];
  });
  $task.fetch({ url: translatedUrl, method: "GET", headers: headers }).then(function (resp) {
    var status = resp ? (resp.statusCode || resp.status || 0) : 0;
    var body = resp ? resp.body : null;
    if (status >= 200 && status < 300 && typeof body === "string" && body.length > 0) {
      console.log("[YT-ZH] 简体中文字幕获取成功");
      $done({ body: body });
    } else {
      console.log("[YT-ZH] 翻译字幕获取失败，保留原字幕，status=" + status);
      $done({});
    }
  }).catch(function (err) {
    console.log("[YT-ZH] 翻译请求异常，保留原字幕：" + String(err));
    $done({});
  });
})();
