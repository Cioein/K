const raw = $response.body;
if (!raw) {
  $done({});
} else {
  try {
    const data = JSON.parse(raw);
    const url = ($request && $request.url) || "";
    const path = url.split("?")[0];

    const adKeys = new Set([
      "ad", "ads", "adlist", "ad_list", "advert", "adverts",
      "advertisement", "advertisements", "advertising",
      "adinfo", "ad_info", "addata", "ad_data",
      "splashad", "splash_ad", "bannerad", "banner_ad",
      "commercialad", "commercial_ad", "admaterials", "ad_materials"
    ]);

    const adTypes = new Set([
      "ad", "ads", "advert", "advertisement",
      "splash_ad", "banner_ad", "commercial_ad"
    ]);

    const normalize = value =>
      String(value || "").replace(/[-\s]/g, "").toLowerCase();

    const isMarkedAd = obj => {
      if (!obj || typeof obj !== "object" || Array.isArray(obj)) return false;

      if (obj.is_ad === true || obj.isAd === true ||
          obj.is_advert === true || obj.isAdvert === true ||
          obj.ad_flag === 1 || obj.adFlag === 1) return true;

      const markers = [
        obj.item_type, obj.itemType, obj.card_type, obj.cardType,
        obj.biz_type, obj.bizType, obj.content_type, obj.contentType
      ];

      return markers.some(value => adTypes.has(normalize(value)));
    };

    const clean = value => {
      if (Array.isArray(value)) {
        return value
          .filter(item => !isMarkedAd(item))
          .map(item => clean(item));
      }

      if (!value || typeof value !== "object") return value;

      const result = {};
      for (const [key, child] of Object.entries(value)) {
        if (adKeys.has(normalize(key))) continue;
        if (normalize(key).includes("advert") ||
            normalize(key).includes("splashad") ||
            normalize(key).includes("bannerad")) continue;
        result[key] = clean(child);
      }
      return result;
    };

    const supported =
      /\/luna\/(me|card|search-block|activities|feed\/song-tab)(?:\/|$)/.test(path);

    $done({
      body: JSON.stringify(supported ? clean(data) : data)
    });
  } catch (e) {
    $done({});
  }
}
