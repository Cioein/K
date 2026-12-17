(function () {
  "use strict";
  const url = ($request && $request.url) || "";
  const raw = $response && $response.body;
  if (typeof raw !== "string" || !url || raw.length > 8 * 1024 * 1024) return $done({});
  let obj;
  try { obj = JSON.parse(raw); } catch (_) { return $done({}); }
  let changed = false;
  const filterCollection = (collection, predicate) => {
    if (Array.isArray(collection)) return collection.filter(predicate);
    if (!collection || typeof collection !== "object") return collection;
    const filtered = {};
    for (const key of Object.keys(collection)) if (predicate(collection[key], key)) filtered[key] = collection[key];
    return filtered;
  };
  const size = value => Array.isArray(value) ? value.length :
    value && typeof value === "object" ? Object.keys(value).length : 0;
  try {
    if (/\/source\/plugin\/mobile\/mobile\.php\?/.test(url)) {
      const detail = obj.Variables && obj.Variables.data && obj.Variables.data.threaddetail;
      if (detail) {
        for (const key of ["tagadv", "pingyouadv", "middleadv", "bottomadv"]) {
          if (detail[key]) { detail[key] = ""; changed = true; }
        }
        for (const key of ["threadapp_ad_video", "appdetailadv"]) {
          if (Array.isArray(detail[key]) && detail[key].length) { detail[key] = []; changed = true; }
        }
      }
    }
  } catch (_) { return $done({}); }
  return changed ? $done({ body: JSON.stringify(obj) }) : $done({});
})();
