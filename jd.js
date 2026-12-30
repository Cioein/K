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
    const isEmptyObject = value => value !== null && typeof value === "object" &&
      !Array.isArray(value) && Object.keys(value).length === 0;
    if (url.includes("api.m.jd.com/client.action?functionId=hotWords")) {
      if (!isEmptyObject(obj.hotwords)) { obj.hotwords = {}; changed = true; }
      if (!isEmptyObject(obj.tabs)) { obj.tabs = {}; changed = true; }
      if (Object.prototype.hasOwnProperty.call(obj, "abver")) {
        delete obj.abver;
        changed = true;
      }
    } else if (url.includes("api.m.jd.com/client.action?functionId=hotSearchTerms")) {
      if (obj.topData && typeof obj.topData === "object" && !Array.isArray(obj.topData) &&
          !isEmptyObject(obj.topData.data)) {
        obj.topData.data = {};
        changed = true;
      }
      if (!isEmptyObject(obj.data)) {
        obj.data = {};
        changed = true;
      }
    } else if (url.includes("api.m.jd.com/api?functionId=delivery_show")) {
      const material = obj.data && obj.data.materialList;
      if (material && typeof material === "object") {
        if (material.startTime !== 3667476800000) {
          material.startTime = 3667476800000;
          changed = true;
        }
        if (material.endTime !== 3667908800000) {
          material.endTime = 3667908800000;
          changed = true;
        }
      }
    }
  } catch (_) { return $done({}); }
  return changed ? $done({ body: JSON.stringify(obj) }) : $done({});
})();
