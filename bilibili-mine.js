(() => {
  const original = $response && $response.body;
  if (!original) {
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

    data.sections_v2 = data.sections_v2.filter(section => {
      if (!section || typeof section !== "object") return true;

      return ![section.title, section.up_title, section.name].some(value =>
        typeof value === "string" && hiddenSections.has(value.trim())
      );
    });

    // 仅清理“稍后再看”入口；其余未知字段和页面模块保持原样。
    const stack = [data.sections_v2];

    while (stack.length) {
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

    $done({ body: JSON.stringify(body) });
  } catch (error) {
    // 解析失败时保留原始响应。
    $done({});
  }
})();