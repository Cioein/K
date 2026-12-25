(() => {
  const raw = $response && $response.body;
  if (typeof raw !== "string" || raw.length === 0 || raw.length > 8 * 1024 * 1024) return $done({});
  try {
    const root = JSON.parse(raw);
    let removed = 0;

    const hasValue = value => {
      if (value === undefined || value === null || value === false || value === 0 || value === "") return false;
      if (Array.isArray(value)) return value.length > 0;
      if (typeof value === "object") return Object.keys(value).length > 0;
      return true;
    };

    const isTrue = value => value === true || value === 1 || value === "1" || value === "true";

    const markedAd = item => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return false;

      if (isTrue(item.is_ad) || isTrue(item.is_sponsored) ||
          isTrue(item.is_promoted) || isTrue(item.is_ads) ||
          isTrue(item.injected)) return true;

      if (hasValue(item.dr_ad_type)) return true;

      if (hasValue(item.ad_id) &&
          (hasValue(item.ad_action) || hasValue(item.ad_metadata) ||
           hasValue(item.ad_tracking))) return true;

      const media = item.media_or_ad;
      if (media && typeof media === "object" && !Array.isArray(media)) {
        if (isTrue(media.is_ad) || isTrue(media.is_sponsored) ||
            isTrue(media.is_promoted) || isTrue(media.is_ads) ||
            isTrue(media.injected)) return true;

        if (hasValue(media.dr_ad_type)) return true;

        if (hasValue(media.ad_id) &&
            (hasValue(media.ad_action) || hasValue(media.ad_metadata) ||
             hasValue(media.ad_tracking))) return true;
      }
      return false;
    };

    const compact = list => {
      if (!Array.isArray(list) || list.length === 0) return list;
      let write = 0;
      for (let read = 0; read < list.length; read++) {
        const item = list[read];
        if (markedAd(item)) {
          removed++;
        } else {
          if (write !== read) list[write] = item;
          write++;
        }
      }
      if (write !== list.length) list.length = write;
      return list;
    };

    if (Array.isArray(root.feed_items)) compact(root.feed_items);

    if (Array.isArray(root.timeline_sections)) {
      compact(root.timeline_sections);
      for (const section of root.timeline_sections) {
        const medias = section && section.layout_content && section.layout_content.medias;
        if (Array.isArray(medias)) compact(medias);
      }
    }

    return removed > 0 ? $done({ body: JSON.stringify(root) }) : $done({});
  } catch (_) {
    return $done({});
  }
})();