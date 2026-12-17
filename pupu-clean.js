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
    if (url.includes("j1.pupuapi.com/client/marketing/banner/") && obj.data && typeof obj.data === "object") {
      const kept = filterCollection(obj.data, item => !(item && [320, 710, 50].includes(Number(item.position_type))));
      if (size(kept) !== size(obj.data)) { obj.data = kept; changed = true; }
    }
  } catch (_) { return $done({}); }
  return changed ? $done({ body: JSON.stringify(obj) }) : $done({});
})();
