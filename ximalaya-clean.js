(function () {
  const url = ($request && $request.url) || "";
  const raw = $response && $response.body;
  if (!url || typeof raw !== "string") return $done({});
  let obj;
  try { obj = JSON.parse(raw); } catch (_) { return $done({}); }
  let changed = false;
  try {
    if (/discovery-category\/customCategories/.test(url)) {
      const allowed = item => item && ["recommend", "template_category", "single_category"].includes(item.itemType) && item.categoryId !== 1005;
      for (const key of ["customCategoryList", "defaultTabList"]) {
        if (Array.isArray(obj[key])) {
          const filtered = obj[key].filter(allowed);
          if (filtered.length !== obj[key].length) { obj[key] = filtered; changed = true; }
        }
      }
    } else if (/discovery-category\/v\d+\/category/.test(url)) {
      const list = obj.focusImages && obj.focusImages.data;
      if (Array.isArray(list)) {
        const filtered = list.filter(item => !item || typeof item.realLink !== "string" || (item.realLink.includes("open") && !item.isAd));
        if (filtered.length !== list.length) { obj.focusImages.data = filtered; changed = true; }
      }
    } else if (/focus-mobile\/focusPic/.test(url)) {
      const header = obj.header;
      const list = header && header.length <= 1 && header[0] && header[0].item && header[0].item.list && header[0].item.list[0] && header[0].item.list[0].data;
      if (Array.isArray(list)) {
        const filtered = list.filter(item => !item || typeof item.realLink !== "string" || (item.realLink.includes("open") && !item.isAd));
        if (filtered.length !== list.length) { header[0].item.list[0].data = filtered; changed = true; }
      }
    } else if (/discovery-feed\/v\d+\/mix/.test(url)) {
      if (Array.isArray(obj.header) && obj.header.length === 2) { obj.header.splice(0, 1); changed = true; }
      if (Array.isArray(obj.body)) {
        const filtered = obj.body.filter(item => !(item && item.item && (item.item.adInfo || item.item.moduleType === "mix_ad") || item && item.displayClass === "bigCard"));
        if (filtered.length !== obj.body.length) { obj.body = filtered; changed = true; }
      }
    } else if (/mobile-user\/v\d+\/homePage/.test(url)) {
      const entrances = obj.data && obj.data.serviceModule && obj.data.serviceModule.entrances;
      if (Array.isArray(entrances)) {
        const keep = new Set([210, 213, 215]);
        const filtered = entrances.filter(item => item && keep.has(item.id));
        if (filtered.length !== entrances.length) { obj.data.serviceModule.entrances = filtered; changed = true; }
      }
    }
  } catch (_) {
    return $done({});
  }
  return changed ? $done({ body: JSON.stringify(obj) }) : $done({});
})();
