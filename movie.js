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
    if (/\/api\/v\d+\/movie\/index_recommend(?:\?|$)/.test(url) && Array.isArray(obj.data)) {
      const kept = obj.data.filter(item => item && item.layout !== "advert_self");
      if (kept.length !== obj.data.length) { obj.data = kept; changed = true; }
      for (const item of obj.data) if (item && Array.isArray(item.list)) {
        const list = item.list.filter(entry => !(entry && entry.type === 3));
        if (list.length !== item.list.length) { item.list = list; changed = true; }
      }
    }
  } catch (_) { return $done({}); }
  return changed ? $done({ body: JSON.stringify(obj) }) : $done({});
})();
