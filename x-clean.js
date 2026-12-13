(() => {
  const raw = $response && $response.body;
  if (typeof raw !== "string" || !raw || raw.length > 8 * 1024 * 1024) return $done({});
  try {
    const root = JSON.parse(raw);
    let removed = 0;
    const marked = v => v === true || v === 1 || v === "1" || v === "true";
    const nonEmpty = v => v !== undefined && v !== null && v !== "" &&
      !(Array.isArray(v) && v.length === 0) &&
      !(typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 0);

    const promoted = obj => {
      if (!obj || typeof obj !== "object" || Array.isArray(obj)) return false;
      if (["is_promoted", "is_ad", "is_sponsored", "promoted"].some(k => marked(obj[k]))) return true;
      if (["promoted_content", "promotedMetadata", "promoted_metadata"].some(k => nonEmpty(obj[k]))) return true;
      return false;
    };

    const isPromotedEntry = entry => {
      if (promoted(entry)) return true;
      const queue = [entry && entry.content, entry && entry.tweet, entry && entry.status,
        entry && entry.item, entry && entry.itemContent];
      for (const obj of queue) {
        if (!obj || typeof obj !== "object" || Array.isArray(obj)) continue;
        if (promoted(obj)) return true;
        if (promoted(obj.tweet)) return true;
        if (promoted(obj.status)) return true;
      }
      return false;
    };

    const walk = (value, depth) => {
      if (!value || typeof value !== "object" || depth > 32) return;
      if (Array.isArray(value)) {
        for (const item of value) walk(item, depth + 1);
        return;
      }
      for (const key of Object.keys(value)) {
        const child = value[key];
        if (key === "entries" && Array.isArray(child)) {
          for (let i = child.length - 1; i >= 0; i--) {
            if (isPromotedEntry(child[i])) {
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