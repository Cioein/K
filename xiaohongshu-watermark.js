(() => {
  const responseBody = $response && $response.body;
  if (!responseBody) {
    $done({});
    return;
  }

  try {
    const body = JSON.parse(responseBody);
    let changed = 0;

    function walk(value) {
      if (!value || typeof value !== "object") return;

      if (
        value.media_save_config &&
        typeof value.media_save_config === "object" &&
        !Array.isArray(value.media_save_config)
      ) {
        if (value.media_save_config.disable_watermark !== true) {
          value.media_save_config.disable_watermark = true;
          changed++;
        }
      }

      if (Array.isArray(value)) {
        for (const item of value) walk(item);
      } else {
        for (const key of Object.keys(value)) {
          if (key !== "media_save_config") walk(value[key]);
        }
      }
    }

    walk(body);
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
