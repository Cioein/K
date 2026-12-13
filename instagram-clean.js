(() => {
  const raw = $response && $response.body;
  if (typeof raw !== "string" || !raw) return $done({});
  if (raw.length > 8 * 1024 * 1024) return $done({});

  try {
    const root = JSON.parse(raw);
    let removed = 0;
    const feedKeys = new Set(["timeline_sections", "feed_items", "medias", "edges"]);

    const truthy = value => value === true || value === 1 || value === "1" || value === "true";
    const present = value => value !== undefined && value !== null && value !== "";

    const isAd = item => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return false;
      if (truthy(item.is_ad) || truthy(item.is_sponsored) ||
          truthy(item.sponsored) || truthy(item.is_promoted) ||
          truthy(item.is_ads)) return true;

      if (present(item.ad_id) &&
          (present(item.ad_action) || present(item.ad_metadata) ||
           present(item.ad_tracking) || present(item.sponsor))) return true;

      const media = item.media_or_ad;
      if (media && typeof media === "object" && !Array.isArray(media)) {
        if (truthy(media.is_ad) || truthy(media.is_sponsored) ||
            truthy(media.is_ads) ||
            (present(media.ad_id) &&
             (present(media.ad_action) || present(media.ad_metadata) || present(media.sponsor)))) return true;
      }
      return false;
    };

    const walk = (value, inFeed, depth) => {
      if (!value || typeof value !== "object" || depth > 40) return;
      if (Array.isArray(value)) {
        for (let i = value.length - 1; i >= 0; i--) {
          const item = value[i];
          if (inFeed && isAd(item)) {
            value.splice(i, 1);
            removed++;
          } else {
            walk(item, inFeed, depth + 1);
          }
        }
        return;
      }

      for (const key of Object.keys(value)) {
        const child = value[key];
        const feedScope = inFeed || feedKeys.has(key) ||
          (key === "items" && inFeed);
        if (Array.isArray(child)) {
          walk(child, feedScope, depth + 1);
        } else if (child && typeof child === "object") {
          walk(child, feedScope, depth + 1);
        }
      }
    };

    walk(root, false, 0);
    return removed ? $done({ body: JSON.stringify(root) }) : $done({});
  } catch (_) {
    return $done({});
  }
})();