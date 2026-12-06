(() => {
  try {
    const body = JSON.parse($response.body);
    const data = body && body.data;

    if (data && Array.isArray(data.sections_v2)) {
      const hiddenSections = new Set([
        "创作中心",
        "我的服务",
        "推荐服务",
        "更多服务"
      ]);

      data.sections_v2 = data.sections_v2.filter(section => {
        if (!section || typeof section !== "object") return true;
        const titles = [section.title, section.up_title, section.name]
          .filter(value => typeof value === "string");
        return !titles.some(title => hiddenSections.has(title.trim()));
      });
    }

    $done({ body: JSON.stringify(body) });
  } catch (error) {
    $done({});
  }
})();
