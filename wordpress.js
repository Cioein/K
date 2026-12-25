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
    if (/\/wp-json\/[a-zA-Z0-9_-]+\/(?:mp\/)?v\d+\/posts/.test(url)) {
      const clean = (node, depth) => {
        if (!node || typeof node !== "object" || depth > 32) return;
        if (Array.isArray(node)) { for (const item of node) clean(item, depth + 1); return; }
        for (const key of Object.keys(node)) {
          const value = node[key];
          if (key.toLowerCase() === "adunit") { delete node[key]; changed = true; }
          else if ((key === "excitationAd" || key === "Ad") && typeof value === "string" && /^\d$/.test(value) && value !== "0") { node[key] = "0"; changed = true; }
          else if (key === "ad" && value === true) { node[key] = false; changed = true; }
          else if ((key === "AdId" || key === "adid") && typeof value === "string" && value !== "") { node[key] = ""; changed = true; }
          else if (key === "fr_videp_if" && typeof value === "string" && value.charAt(0) === "1") { node[key] = "0" + value.slice(1); changed = true; }
          else if (value && typeof value === "object") clean(value, depth + 1);
        }
      };
      clean(obj, 0);
    }
  } catch (_) { return $done({}); }
  return changed ? $done({ body: JSON.stringify(obj) }) : $done({});
})();
