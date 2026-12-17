(function () {
  "use strict";
  const url = ($request && $request.url) || "";
  const raw = $response && $response.body;
  if (typeof raw !== "string" || !url || raw.length > 8 * 1024 * 1024) return $done({});
  if (/\/commercial_api.*launch_v2/.test(url) && /api\.zhihu\.com/.test(url)) {
    const body = raw
      .replace(/img_play_duration\\\\":\d+/g, 'img_play_duration":0')
      .replace(/launch_timeout\\\\":\d+/g, 'launch_timeout":0');
    if (body !== raw) return $done({ body });
  }
  return $done({});
})();
