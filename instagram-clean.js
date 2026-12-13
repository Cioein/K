/*
 * Instagram feed ad filter for Quantumult X.
 * Removes only feed entries carrying explicit advertising markers.
 */
const response = $response;
if (!response || typeof response.body !== "string" || !response.body) {
  $done({});
} else {
  try {
    const data = JSON.parse(response.body);
    let removed = 0;

    const isAdEntry = (item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return false;

      const truthy = (value) => value === true || value === 1 || value === "true";
      if (
        truthy(item.is_ad) ||
        truthy(item.is_sponsored) ||
        truthy(item.sponsored) ||
        truthy(item.is_promoted)
      ) return true;

      const hasAdId = item.ad_id !== undefined && item.ad_id !== null && String(item.ad_id) !== "";
      const hasAdContext =
        item.ad_action !== undefined ||
        item.ad_metadata !== undefined ||
        item.sponsor !== undefined ||
        item.ad_tracking !== undefined;

      if (hasAdId && hasAdContext) return true;

      if (item.media_or_ad && typeof item.media_or_ad === "object") {
        const entry = item.media_or_ad;
        if (
          truthy(entry.is_ad) ||
          truthy(entry.is_sponsored) ||
          (entry.ad_id !== undefined && entry.ad_id !== null &&
            (entry.ad_action !== undefined || entry.ad_metadata !== undefined || entry.sponsor !== undefined))
        ) return true;
      }

      return false;
    };

    const clean = (value) => {
      if (Array.isArray(value)) {
        const kept = [];
        for (const item of value) {
          if (isAdEntry(item)) {
            removed++;
            continue;
          }
          kept.push(clean(item));
        }
        return kept;
      }

      if (value && typeof value === "object") {
        for (const key of Object.keys(value)) {
          value[key] = clean(value[key]);
        }
      }
      return value;
    };

    const result = clean(data);
    if (removed > 0) {
      $done({ body: JSON.stringify(result) });
    } else {
      $done({});
    }
  } catch (e) {
    $done({});
  }
}
