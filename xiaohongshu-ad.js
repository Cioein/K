(() => {
  const tag = "[XHSAdClean]";
  try {
    const url = typeof $request !== "undefined" ? ($request.url || "") : "";
    const body = typeof $response !== "undefined" ? ($response.body || "") : "";
    if (!/^https?:\/\/rec\.xiaohongshu\.com\/api\/sns\/v6\/homefeed(?:\?|$)/i.test(url) || !body) {
      $done({});
      return;
    }

    const root = JSON.parse(body);
    if (!root || typeof root !== "object" || Array.isArray(root) || !Array.isArray(root.data)) {
      $done({});
      return;
    }

    const isAd = item => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return false;
      if (item.is_ads === true) return true;
      if (typeof item.model_type === "string" && item.model_type.trim().toLowerCase() === "advertisement") return true;
      const info = item.ads_info;
      return !!(info && typeof info === "object" && !Array.isArray(info) &&
        (Object.prototype.hasOwnProperty.call(info, "ads_id") ||
         Object.prototype.hasOwnProperty.call(info, "ads_type")));
    };

    const filtered = root.data.filter(item => !isAd(item));
    const removed = root.data.length - filtered.length;
    if (removed > 0) {
      root.data = filtered;
      console.log(tag + " removed=" + removed);
      $done({ body: JSON.stringify(root) });
    } else {
      $done({});
    }
  } catch (e) {
    console.log(tag + " fail-open");
    $done({});
  }
})();
