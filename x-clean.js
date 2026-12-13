(() => {
  const raw = $response && $response.body;
  if (typeof raw !== "string" || !raw) return $done({});
  if (raw.length > 8 * 1024 * 1024) return $done({});

  try {
    const root = JSON.parse(raw);
    let removed = 0;
    const timelineKeys = new Set(["entries", "instructions", "home_timeline", "timeline", "tweets"]);

    const marked = value => value === true || value === 1 || value === "1" || value === "true";
    const present = value => value !== undefined && value !== null;

    const isPromoted = item => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return false;
      if (marked(item.is_promoted) || marked(item.is_ad) ||
          marked(item.is_sponsored) || marked(item.promoted)) return true;
      if (present(item.promoted_content) || present(item.promotedMetadata) ||
          present(item.promoted_metadata)) return true;

      const nested = item.tweet || item.status || item.content;
      if (nested && typeof nested === "object" && !Array.isArray(nested)) {
        if (marked(nested.is_promoted) || marked(nested.is_ad) ||
            marked(nested.is_sponsored) ||
            present(nested.promoted_content) ||
            present(nested.promotedMetadata) ||
            present(nested.promoted_metadata)) return true;
      }
      return false;
    };

    const walk = (value, inTimeline, depth) => {
      if (!value || typeof value !== "object" || depth > 40) return;
      if (Array.isArray(value)) {
        for (let i = value.length - 1; i >= 0; i--) {
          const item = value[i];
          if (inTimeline && isPromoted(item)) {
            value.splice(i, 1);
            removed++;
          } else {
            walk(item, inTimeline, depth + 1);
          }
        }
        return;
      }

      for (const key of Object.keys(value)) {
        const child = value[key];
        const timelineScope = inTimeline || timelineKeys.has(key);
        if (child && typeof child === "object") {
          walk(child, timelineScope, depth + 1);
        }
      }
    };

    walk(root, false, 0);
    return removed ? $done({ body: JSON.stringify(root) }) : $done({});
  } catch (_) {
    return $done({});
  }
})();