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
    if (url.includes("ccsp-egmas.sf-express.com/cx-app-base/base/app/ad/queryInfoFlow") && obj.obj && typeof obj.obj === "object") {
      const kept = filterCollection(obj.obj, item => item && item.adverId == 2833);
      if (size(kept) !== size(obj.obj)) { obj.obj = kept; changed = true; }
    }
  } catch (_) { return $done({}); }
  return changed ? $done({ body: JSON.stringify(obj) }) : $done({});
})();
