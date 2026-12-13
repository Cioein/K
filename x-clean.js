/*
 * X (Twitter) home timeline ad filter for Quantumult X.
 * Removes only timeline entries with explicit promoted/ad metadata.
 */
const response = $response;
if (!response || typeof response.body !== "string" || !response.body) {
  $done({});
} else {
  try {
    const data = JSON.parse(response.body);
    let removed = 0;

    const marked = (v) => v === true || v === 1 || v === "true";

    const isPromoted = (item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return false;

      if (
        marked(item.is_promoted) ||
        marked(item.is_ad) ||
        marked(item.is_sponsored) ||
        marked(item.promoted)
      ) return true;

      if (item.promoted_content !== undefined && item.promoted_content !== null) return true;
      if (item.promotedMetadata !== undefined && item.promotedMetadata !== null) return true;
      if (item.promoted_metadata !== undefined && item.promoted_metadata !== null) return true;

      const legacy = item.tweet || item.status || item.content;
      if (legacy && typeof legacy === "object" && !Array.isArray(legacy)) {
        if (
          marked(legacy.is_promoted) ||
          marked(legacy.is_ad) ||
          legacy.promoted_content !== undefined && legacy.promoted_content !== null ||
          legacy.promotedMetadata !== undefined && legacy.promotedMetadata !== null
        ) return true;
      }

      return false;
    };

    const clean = (value) => {
      if (Array.isArray(value)) {
        const kept = [];
        for (const item of value) {
          if (isPromoted(item)) {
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
