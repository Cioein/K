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

  const removeAdItems = (list) => {
    if (!Array.isArray(list)) return list;
    return list.filter((item) => {
      if (!item || typeof item !== "object") return true;
      const text = [
        item.typeTitle, item.title, item.name, item.tag,
        item.resourceType, item.bizType, item.showType
      ].filter(Boolean).join(" ");
      return !/(广告|推广|商业推广|开屏广告)/i.test(text) &&
        item.isAd !== true && item.ad === false;
    });
  };

  try {
    if (/\/(?:api\/)?ad\/get$/i.test(path)) {
      if (data && typeof data === "object" && "ads" in data) {
        data.ads = {};
      }
    } else if (/\/homepage\/block\/page$/i.test(path)) {
      const blocks = data?.data?.blocks;
      if (Array.isArray(blocks)) {
        data.data.blocks = blocks.filter((block) => {
          if (!block || typeof block !== "object") return true;
          if (block.isAd === true || block.ad === true) return false;
          if (block.showType === "BANNER" && block.extInfo &&
              Array.isArray(block.extInfo.banners)) {
            block.extInfo.banners = removeAdItems(block.extInfo.banners);
            return block.extInfo.banners.length > 0;
          }
          return true;
        });
      }
    } else if (/\/link\/page\/discovery\/resource\/show$/i.test(path)) {
      if (Array.isArray(data?.data?.blocks)) {
        data.data.blocks = data.data.blocks.filter((block) =>
          block && block.bizCode !== "PAGE_DISCOVERY_BANNER" &&
          block.isAd !== true && block.ad !== true
        );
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
