(() => {
  const responseBody = $response && $response.body;
  if (typeof responseBody !== "string" || !responseBody || responseBody.length > 8 * 1024 * 1024) {
    $done({});
    return;
  }

  try {
    const body = JSON.parse(responseBody);
    let changed = 0;

    const stack = [body];
    let visited = 0;
    while (stack.length) {
      if (++visited > 30000) {
        $done({});
        return;
      }
      const value = stack.pop();
      if (!value || typeof value !== "object") continue;

      const config = value.media_save_config;
      if (config && typeof config === "object" && !Array.isArray(config) &&
          config.disable_watermark !== true) {
        config.disable_watermark = true;
        changed++;
      }

      if (Array.isArray(value)) {
        for (const item of value) {
          if (item && typeof item === "object") stack.push(item);
        }
      } else {
        for (const key of Object.keys(value)) {
          if (key === "media_save_config") continue;
          const child = value[key];
          if (child && typeof child === "object") stack.push(child);
        }
      }
    }
    if (changed > 0) {
      console.log("小红书去水印：处理媒体配置 " + changed + " 项");
      $done({ body: JSON.stringify(body) });
    } else {
      $done({});
    }
  } catch (e) {
    console.log("小红书去水印：响应解析失败，返回原内容");
    $done({});
  }
})();
