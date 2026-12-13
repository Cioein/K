(() => {
  const url = ($request && $request.url) || "";
  if (!/\/i\/api\/graphql\/[^/]+\/(?:HomeTimeline|HomeLatestTimeline)(?:\?|$)/.test(url)) return $done({});
  const raw = $response && $response.body;
  if (typeof raw !== "string" || !raw || raw.length > 8 * 1024 * 1024) return $done({});
  try {
    const root = JSON.parse(raw);
    const timeline = root && root.data && root.data.home && root.data.home.home_timeline_urt;
    const instructions = timeline && timeline.instructions;
    if (!Array.isArray(instructions)) return $done({});

    const hasPromotion = entry => {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) return false;
      if (typeof entry.entryId === "string" && /^promoted[-_]/i.test(entry.entryId)) return true;

      const content = entry.content;
      if (!content || typeof content !== "object" || Array.isArray(content)) return false;

      const itemContent = content.itemContent;
      if (itemContent && typeof itemContent === "object" &&
          itemContent.promotedMetadata && typeof itemContent.promotedMetadata === "object") return true;

      const nested = content.content;
      if (nested && typeof nested === "object" && !Array.isArray(nested) &&
          nested.promotion !== undefined && nested.promotion !== null && nested.promotion !== false) return true;

      return false;
    };

    let removed = 0;
    for (const instruction of instructions) {
      if (!instruction || typeof instruction !== "object" || !Array.isArray(instruction.entries)) continue;
      const entries = instruction.entries;
      for (let i = entries.length - 1; i >= 0; i--) {
        if (hasPromotion(entries[i])) {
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