const bodyText = $response && $response.body;

if (typeof bodyText !== "string" || !bodyText || bodyText.length > 8 * 1024 * 1024) {
  $done({});
} else {
  try {
    const body = JSON.parse(bodyText);
    const preload = body?.data?.abilityContent?.preload;
    const strategies = preload?.strategies;

    if (!Array.isArray(strategies) || strategies.length === 0) {
      $done({});
    } else {
      const filtered = strategies.filter(item => {
        if (!item || typeof item !== "object") return true;
        return !(typeof item.type === "string" && item.type.toLowerCase() === "pop");
      });

      const removed = strategies.length - filtered.length;
      if (removed > 0) {
        preload.strategies = filtered;
        console.log(`淘宝弹窗策略已移除：${removed}`);
        $done({ body: JSON.stringify(body) });
      } else {
        $done({});
      }
    }
  } catch (error) {
    console.log("淘宝弹窗策略解析失败，原样放行");
    $done({});
  }
}