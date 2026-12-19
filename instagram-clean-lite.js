(() => {
  const raw = $response && $response.body;
  if (typeof raw !== "string" || !raw || raw.length > 8 * 1024 * 1024) return $done({});
  try {
    const root = JSON.parse(raw);
    let removed = 0;

    const present = v => v !== undefined && v !== null && v !== "" &&
      !(Array.isArray(v) && v.length === 0) &&
      !(typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 0);

    const markedAd = item => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return false;
      const flags = ["is_ad", "is_sponsored", "is_promoted", "is_ads", "injected"];
      if (flags.some(k => item[k] === true || item[k] === 1 || item[k] === "1" || item[k] === "true")) return true;
      if (present(item.dr_ad_type)) return true;
      if (present(item.ad_id) && ["ad_action", "ad_metadata", "ad_tracking"].some(k => present(item[k]))) return true;
      const media = item.media_or_ad;
      if (media && typeof media === "object" && !Array.isArray(media)) {
        if (flags.some(k => media[k] === true || media[k] === 1 || media[k] === "1" || media[k] === "true")) return true;
        if (present(media.dr_ad_type)) return true;
        if (present(media.ad_id) && ["ad_action", "ad_metadata", "ad_tracking"].some(k => present(media[k]))) return true;
      }
      return false;
    };

    const filter = list => {
      if (!Array.isArray(list)) return list;
      const next = list.filter(item => {
        const ad = markedAd(item);
        if (ad) removed++;
        return !ad;
      });
      return next;
    };

    if (Array.isArray(root.feed_items)) root.feed_items = filter(root.feed_items);

    if (Array.isArray(root.timeline_sections)) {
      root.timeline_sections = filter(root.timeline_sections);
      for (const section of root.timeline_sections) {
        const medias = section && section.layout_content && section.layout_content.medias;
        if (Array.isArray(medias)) section.layout_content.medias = filter(medias);
      }
    }

    return removed ? $done({ body: JSON.stringify(root) }) : $done({});
  } catch (_) {
    return $done({});
  }
})();