(function () {
  const url = ($request && $request.url) || "";
  const raw = $response && $response.body;
  if (!url || typeof raw !== "string" || raw.length > 8 * 1024 * 1024) return $done({});
  let obj;
  try { obj = JSON.parse(raw); } catch (_) { return $done({}); }

  const isAd = item => {
    if (!item || typeof item !== "object") return false;
    if (item.isAd === true || item.isAd === 1 || item.isAd === "1") return true;
    if (item.adInfo && typeof item.adInfo === "object" && Object.keys(item.adInfo).length) return true;
    if (item.moduleType === "mix_ad") return true;
    if (item.item && typeof item.item === "object") {
      if (item.item.isAd === true || item.item.isAd === 1 || item.item.isAd === "1") return true;
      if (item.item.adInfo && typeof item.item.adInfo === "object" && Object.keys(item.item.adInfo).length) return true;
      if (item.item.moduleType === "mix_ad") return true;
    }
    return false;
  };

  let changed = false;
  try {
    if (/discovery-category\/customCategories/.test(url)) {
      for (const key of ["customCategoryList", "defaultTabList"]) {
        if (Array.isArray(obj[key])) {
          const filtered = obj[key].filter(item => !isAd(item));
          if (filtered.length !== obj[key].length) { obj[key] = filtered; changed = true; }
        }
      }
    } else if (/discovery-category\/v\d+\/category/.test(url)) {
      const list = obj.focusImages && obj.focusImages.data;
      if (Array.isArray(list)) {
        const filtered = list.filter(item => !isAd(item));
        if (filtered.length !== list.length) { obj.focusImages.data = filtered; changed = true; }
      }
    } else if (/focus-mobile\/focusPic/.test(url)) {
      const header = obj.header;
      const list = header && header[0] && header[0].item && header[0].item.list && header[0].item.list[0] && header[0].item.list[0].data;
      if (Array.isArray(list)) {
        const filtered = list.filter(item => !isAd(item));
        if (filtered.length !== list.length) { header[0].item.list[0].data = filtered; changed = true; }
      }
      if (Array.isArray(header)) {
        const filtered = header.filter(item => !isAd(item));
        if (filtered.length !== header.length) { obj.header = filtered; changed = true; }
      }
    } else if (/discovery-feed\/v\d+\/mix/.test(url)) {
      if (Array.isArray(obj.header)) {
        const filtered = obj.header.filter(item => !isAd(item));
        if (filtered.length !== obj.header.length) { obj.header = filtered; changed = true; }
      }
      if (Array.isArray(obj.body)) {
        const filtered = obj.body.filter(item => !isAd(item));
        if (filtered.length !== obj.body.length) { obj.body = filtered; changed = true; }
      }
    } else if (/mobile-user\/v\d+\/homePage/.test(url)) {
      const entrances = obj.data && obj.data.serviceModule && obj.data.serviceModule.entrances;
      if (Array.isArray(entrances)) {
        const filtered = entrances.filter(item => !isAd(item));
        if (filtered.length !== entrances.length) { obj.data.serviceModule.entrances = filtered; changed = true; }
      }
    }
  } catch (_) {
    return $done({});
  }
  return changed ? $done({ body: JSON.stringify(obj) }) : $done({});
})();