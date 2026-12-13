const bodyText = $response.body;

if (!bodyText) {
  $done({});
} else {
  try {
    const body = JSON.parse(bodyText);
    const strategies = body?.data?.abilityContent?.preload?.strategies;

    if (Array.isArray(strategies)) {
      const before = strategies.length;
      body.data.abilityContent.preload.strategies = strategies.filter(item => {
        return !item || item.type !== "pop";
      });

      const removed = before - body.data.abilityContent.preload.strategies.length;
      if (removed > 0) {
        console.log(`淘宝弹窗策略已移除：${removed}`);
        $done({ body: JSON.stringify(body) });
      } else {
        $done({});
      }
    } else {
      $done({});
    }
  } catch (error) {
    console.log("淘宝弹窗策略解析失败，原样放行");
    $done({});
  }
}
