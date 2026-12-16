(() => {
  const url = $request.url || "";
  const body = $response.body;

  if (typeof body !== "string" || !body) {
    $done({});
    return;
  }

  let data;
  try {
    data = JSON.parse(body);
  } catch (_) {
    $done({});
    return;
  }

  const path = url.replace(/^https?:\/\/[^/]+/i, "").split("?")[0];

  const isAd = (item) => {
    if (!item || typeof item !== "object") return false;
    if (item.isAd === true || item.ad === true || item.isAdvert === true) return true;
    if (item.adInfo || item.adData || item.adExtInfo) return true;
    const code = String(item.bizCode || item.showType || item.resourceType || "").toUpperCase();
    return /(^|[_-])AD([_-]|$)|ADVERTISEMENT|COMMERCIAL/.test(code);
  };

  const filterAds = (list) => {
    if (!Array.isArray(list)) return list;
    return list.filter((item) => !isAd(item));
  };

  try {
    if (/\/(?:api\/)?ad\/get$/i.test(path)) {
      if (data && typeof data === "object" && Object.prototype.hasOwnProperty.call(data, "ads")) {
        data.ads = {};
      }
    } else if (/\/homepage\/block\/page$/i.test(path)) {
      const blocks = data?.data?.blocks;
      if (Array.isArray(blocks)) {
        data.data.blocks = blocks.filter((block) => {
          if (isAd(block)) return false;
          if (block && block.showType === "BANNER" && block.extInfo &&
              Array.isArray(block.extInfo.banners)) {
            block.extInfo.banners = filterAds(block.extInfo.banners);
            return block.extInfo.banners.length > 0;
          }
          return true;
        });
      }
    } else if (/\/link\/page\/discovery\/resource\/show$/i.test(path)) {
      if (Array.isArray(data?.data?.blocks)) {
        data.data.blocks = data.data.blocks.filter((block) =>
          block && block.bizCode !== "PAGE_DISCOVERY_BANNER" && !isAd(block)
        );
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
        data.data.commonResourceList = tabs.filter((tab) => !isAd(tab));
        data.data.commonResourceList.forEach((tab) => {
          if (Array.isArray(tab?.subCommonResourceList)) {
            tab.subCommonResourceList = filterAds(tab.subCommonResourceList);
          }
        });
      }
    } else if (/\/link\/position\/show\/resource$/i.test(path)) {
      const slot = data?.data?.crossPlatformResource;
      if (slot && slot.positionCode === "MyPageBar") {
        data.data.crossPlatformResource = {};
      }
    } else {
      $done({});
      return;
    }

    $done({ body: JSON.stringify(data) });
  } catch (_) {
    $done({});
  }
})();
