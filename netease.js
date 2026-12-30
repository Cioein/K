(() => {
  const url = ($request && $request.url) || "";
  const body = $response && $response.body;

  if (typeof body !== "string" || !body) return $done({});

  let data;
  try {
    data = JSON.parse(body);
  } catch (_) {
    return $done({});
  }

  const path = url.replace(/^https?:\/\/[^/]+/i, "").split("?")[0];
  let changed = false;

  const hasValue = value => {
    if (value === undefined || value === null || value === false || value === 0 || value === "") return false;
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "object") return Object.keys(value).length > 0;
    return true;
  };

  const isAd = item => {
    if (!item || typeof item !== "object") return false;
    if (item.isAd === true || item.ad === true || item.isAdvert === true) return true;
    if (hasValue(item.adInfo) || hasValue(item.adData) || hasValue(item.adExtInfo)) return true;
    const code = String(item.bizCode || item.showType || item.resourceType || "").toUpperCase();
    return /(^|[_-])AD([_-]|$)|ADVERTISEMENT|COMMERCIAL/.test(code);
  };

  const filterAds = list => {
    if (!Array.isArray(list) || list.length === 0) return list;
    const filtered = list.filter(item => !isAd(item));
    if (filtered.length !== list.length) changed = true;
    return filtered;
  };

  try {
    if (/\/(?:api\/)?ad\/get$/i.test(path)) {
      if (data && typeof data === "object" &&
          Object.prototype.hasOwnProperty.call(data, "ads") && hasValue(data.ads)) {
        data.ads = {};
        changed = true;
      }
    } else if (/\/homepage\/block\/page$/i.test(path)) {
      const blocks = data?.data?.blocks;
      if (Array.isArray(blocks)) {
        const filtered = blocks.filter(block => {
          if (isAd(block)) return false;
          if (block && block.showType === "BANNER" && block.extInfo &&
              Array.isArray(block.extInfo.banners)) {
            block.extInfo.banners = filterAds(block.extInfo.banners);
            if (block.extInfo.banners.length === 0) {
              changed = true;
              return false;
            }
          }
          return true;
        });
        if (filtered.length !== blocks.length) changed = true;
        data.data.blocks = filtered;
      }
    } else if (/\/link\/page\/discovery\/resource\/show$/i.test(path)) {
      if (Array.isArray(data?.data?.blocks)) {
        const blocks = data.data.blocks;
        const filtered = blocks.filter(block =>
          block && block.bizCode !== "PAGE_DISCOVERY_BANNER" && !isAd(block)
        );
        if (filtered.length !== blocks.length) changed = true;
        data.data.blocks = filtered;
      }
    } else if (/\/link\/page\/rcmd\/resource\/show$/i.test(path)) {
      if (Array.isArray(data?.data?.blocks)) {
        data.data.blocks = filterAds(data.data.blocks);
      }
    } else if (/\/link\/page\/rcmd\/block\/resource\/multi\/refresh$/i.test(path)) {
      if (Array.isArray(data?.data)) {
        data.data = filterAds(data.data);
      }
    } else if (/\/link\/home\/framework\/tab$/i.test(path)) {
      const tabs = data?.data?.commonResourceList;
      if (Array.isArray(tabs)) {
        const filtered = tabs.filter(tab => !isAd(tab));
        if (filtered.length !== tabs.length) changed = true;
        data.data.commonResourceList = filtered;
        for (const tab of filtered) {
          if (Array.isArray(tab?.subCommonResourceList)) {
            tab.subCommonResourceList = filterAds(tab.subCommonResourceList);
          }
        }
      }
    } else if (/\/link\/position\/show\/resource$/i.test(path)) {
      const slot = data?.data?.crossPlatformResource;
      if (slot && slot.positionCode === "MyPageBar") {
        data.data.crossPlatformResource = {};
        changed = true;
      }
    } else {
      return $done({});
    }

    return changed ? $done({ body: JSON.stringify(data) }) : $done({});
  } catch (_) {
    return $done({});
  }
})();