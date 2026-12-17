(function () {
  "use strict";
  const url = ($request && $request.url) || "";
  const raw = $response && $response.body;
  if (typeof raw !== "string" || !url || raw.length > 8 * 1024 * 1024) return $done({});
  if (!url.includes("gg.caixin.com/s?z=caixin&op=1&c=3362")) return $done({});
  let body = raw;
  body = body.replace(/sday":"[^"]*"/g, 'sday":"2029-12-01 00:00:00"');
  body = body.replace(/eday":"[^"]*"/g, 'eday":"2029-12-30 00:00:00"');
  body = body.replace(/intval":\d+/g, 'intval":0');
  return body !== raw ? $done({ body }) : $done({});
})();