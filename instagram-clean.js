(() => {
  const raw = $response && $response.body;
  if (typeof raw !== "string" || !raw || raw.length > 8 * 1024 * 1024) return $done({});
  try {
    const root = JSON.parse(raw);
    let removed = 0;
    const feedArrayKeys = new Set(["feed_items", "timeline_sections"]);

    const truthy = v => v === true || v === 1 || v === "1" || v === "true";
    const nonEmpty = v => v !== undefined && v !== null && v !== "" &&
      !(Array.isArray(v) && v.length === 0) &&
      !(typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 0);

    const explicitAd = item => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return false;
      if (["is_ad", "is_sponsored", "sponsored", "is_promoted", "is_ads", "injected"].some(k => truthy(item[k]))) return true;
      if (nonEmpty(item.dr_ad_type) || nonEmpty(item.ad)) return true;
      if (nonEmpty(item.ad_id) && ["ad_action", "ad_metadata", "ad_tracking", "sponsor"].some(k => nonEmpty(item[k]))) return true;

      const media = item.media_or_ad;
      if (media && typeof media === "object" && !Array.isArray(media)) {
        if (["is_ad", "is_sponsored", "is_ads", "injected"].some(k => truthy(media[k]))) return true;
        if (nonEmpty(media.dr_ad_type) || nonEmpty(media.ad)) return true;
        if (nonEmpty(media.ad_id) && ["ad_action", "ad_metadata", "ad_tracking", "sponsor"].some(k => nonEmpty(media[k]))) return true;
      }
      return false;
    };

    let visitedNodes = 0;
    const walk = (value, depth) => {
      if (!value || typeof value !== "object" || depth > 32) return;
      if (++visitedNodes > 50000) throw new Error("response node limit");
      if (Array.isArray(value)) {
        for (const item of value) walk(item, depth + 1);
        return;
      }
      for (const key of Object.keys(value)) {
        const child = value[key];
        if (Array.isArray(child) && feedArrayKeys.has(key)) {
          for (let i = child.length - 1; i >= 0; i--) {
            if (explicitAd(child[i])) {
              child.splice(i, 1);
              removed++;
            } else {
              walk(child[i], depth + 1);
            }
          }
        } else if (child && typeof child === "object") {
          walk(child, depth + 1);
        }
      }
    };

    walk(root, 0);
    return removed ? $done({ body: JSON.stringify(root) }) : $done({});
  } catch (_) {
    return $done({});
  }
})();