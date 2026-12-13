(() => {
  const original = $response && $response.body;
  if (typeof original !== "string" || !original || original.length > 8 * 1024 * 1024) {
    $done({});
    return;
  }

  try {
    const body = JSON.parse(original);
    const data = body && body.data;

    if (!data || !Array.isArray(data.sections_v2)) {
      $done({});
      return;
    }

    const hiddenSections = new Set([
      "创作中心",
      "我的服务",
      "推荐服务",
      "更多服务",
      "稍后再看"
    ]);

    let changed = false;
    const originalSectionCount = data.sections_v2.length;
    data.sections_v2 = data.sections_v2.filter(section => {
      if (!section || typeof section !== "object") return true;

      return ![section.title, section.up_title, section.name].some(value =>
        typeof value === "string" && hiddenSections.has(value.trim())
      );
    });

    changed = data.sections_v2.length !== originalSectionCount;
    const stack = [data.sections_v2];
    let visited = 0;

    while (stack.length) {
      if (++visited > 30000) return $done({});
      const current = stack.pop();
      if (!current || typeof current !== "object") continue;

      if (Array.isArray(current)) {
        for (let i = current.length - 1; i >= 0; i--) {
          const item = current[i];

          if (
            item &&
            typeof item === "object" &&
            [item.title, item.name, item.label].some(value =>
              typeof value === "string" && value.trim() === "稍后再看"
            )
          ) {
            current.splice(i, 1);
            changed = true;
          } else if (item && typeof item === "object") {
            stack.push(item);
          }
        }
      } else {
        for (const key of Object.keys(current)) {
          const value = current[key];
          if (value && typeof value === "object") stack.push(value);
        }
      }
    }

    if (changed) {
      $done({ body: JSON.stringify(body) });
    } else {
      $done({});
    }
  } catch (error) {

    $done({});
  }
})();
