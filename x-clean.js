(() => {
  const raw = $response && $response.body;
  if (typeof raw !== "string" || !raw || raw.length > 8 * 1024 * 1024) return $done({});
  try {
    const root = JSON.parse(raw);
    const tweets = root && root.globalObjects && root.globalObjects.tweets;
    const isAd = tweet => {
      if (!tweet || typeof tweet !== "object") return false;
      if (tweet.promoted === true || tweet.is_promoted === true || tweet.is_ad === true || tweet.is_sponsored === true) return true;
      const labels = tweet.labels;
      if (Array.isArray(labels) && labels.some(label => label && (label.promoted === true || label.type === "Promoted" || label.label_type === "promoted"))) return true;
      const ad = tweet.ad;
      if (ad && typeof ad === "object" && !Array.isArray(ad) && Object.keys(ad).length > 0) return true;
      return false;
    };
    const tweetIdFromEntry = entry => {
      let value = entry;
      for (let i = 0; i < 8 && value && typeof value === "object"; i++) {
        if (value.id_str) return String(value.id_str);
        if (value.id) return String(value.id);
        value = value.content || value.item || value.itemContent || value.tweet || value.status;
      }
      return null;
    };
    let removed = 0;
    const instructions = root && root.timeline && root.timeline.instructions;
    if (!Array.isArray(instructions) || !tweets || typeof tweets !== "object") return $done({});
    for (const instruction of instructions) {
      const entries = instruction && instruction.addEntries && instruction.addEntries.entries;
      if (!Array.isArray(entries)) continue;
      for (let i = entries.length - 1; i >= 0; i--) {
        const entry = entries[i];
        const id = tweetIdFromEntry(entry);
        if (id && tweets[id] && isAd(tweets[id])) {
          entries.splice(i, 1);
          removed++;
        } else if (entry && entry.content && entry.content.item && entry.content.item.content &&
                   isAd(entry.content.item.content.tweet)) {
          entries.splice(i, 1);
          removed++;
        }
      }
    }
    return removed ? $done({ body: JSON.stringify(root) }) : $done({});
  } catch (_) {
    return $done({});
  }
})();