(() => {
  try {
    const body = JSON.parse($response.body);
    const data = body && body.data;

    if (data && Array.isArray(data.sections_v2)) {
      const hiddenSections = new Set([
        "创作中心",
        "我的服务",
        "推荐服务",
        "更多服务",
        "会员中心",
        "稍后再看"
      ]);

      function removeLaterItems(value) {
        if (!value || typeof value !== "object") return;

        if (Array.isArray(value)) {
          for (let i = value.length - 1; i >= 0; i--) {
            const item = value[i];
            if (
              item &&
              typeof item === "object" &&
              [item.title, item.name, item.label]
                .some(text => typeof text === "string" && text.trim() === "稍后再看")
            ) {
              value.splice(i, 1);
            } else {
              removeLaterItems(item);
            }
          }
          return;
        }

        for (const key of Object.keys(value)) {
          removeLaterItems(value[key]);
        }
      }

      data.sections_v2 = data.sections_v2.filter(section => {
        if (!section || typeof section !== "object") return true;
        const titles = [section.title, section.up_title, section.name]
          .filter(value => typeof value === "string");
        return !titles.some(title => hiddenSections.has(title.trim()));
      });

      removeLaterItems(data.sections_v2);
    }

    $done({ body: JSON.stringify(body) });
  } catch (error) {
    $done({});
  }
})();
