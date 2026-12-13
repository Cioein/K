(() => {
  const original = $response && $response.body;
  if (!original) {
    $done({});
    return;
  }

  try {
    const body = JSON.parse(original);
    const data = body && body.data;
    const url = ($request && $request.url) || "";

    if (!data || typeof data !== "object") {
      $done({});
      return;
    }

    if (url.includes("/x/v2/splash/")) {
      if (data.show && typeof data.show === "object") {
        delete data.show;
      }
    } else if (url.includes("/resource/show/tab/v2")) {
      if (Array.isArray(data.tab)) {
        data.tab = data.tab.filter(item =>
          item && ["推荐", "热门"].includes(item.name)
        );
        fixPos(data.tab);
      }

      if (Array.isArray(data.top)) {
        data.top = data.top.filter(item => !item || item.name !== "游戏中心");
        fixPos(data.top);
      }

      if (Array.isArray(data.bottom)) {
        data.bottom = data.bottom.filter(item =>
          !item ||
          (item.name !== "发布" &&
           item.name !== "关注" &&
           item.name !== "会员购" &&
           item.tab_id !== "会员购Bottom")
        );
        fixPos(data.bottom);
      }
    } else if (url.includes("/x/v2/search/square")) {
      if (Array.isArray(data)) {
        body.data = data.filter(module =>
          !module || !["trending", "recommend"].includes(module.type)
        );
      }
    } else if (url.includes("/x/v2/feed/index")) {
      if (Array.isArray(data.items)) {
        data.items = data.items.filter(item => !isAdCard(item));
      }
    }

    $done({ body: JSON.stringify(body) });
  } catch (error) {
    // 解析失败时不改动原始响应，避免影响页面正常加载。
    $done({});
  }

  function isAdCard(item) {
    if (!item || typeof item !== "object") return false;

    const type = item.card_type;
    const goto = item.card_goto;

    if (type === "banner_v8" && goto === "banner") {
      return Array.isArray(item.banner_item) &&
        item.banner_item.some(entry => entry && entry.type === "ad");
    }

    // B 站信息流中，cm / cm_v2 属于商业卡片类型。
    // 仅按明确的广告类型标记过滤，不按标题、文案或普通跳转链接猜测。
    if (type === "cm") return true;

    if (type === "cm_v2") {
      return typeof goto === "string" && (
        goto.startsWith("ad_") || [
          "ad_web_s",
          "ad_av",
          "ad_web_gif",
          "ad_player",
          "ad_inline_3d",
          "ad_inline_eggs"
        ].includes(goto)
      );
    }

    if (type === "small_cover_v10" && goto === "game") return true;
    if (type === "cm_double_v9" && goto === "ad_inline_av") return true;

    return false;
  }

  function fixPos(items) {
    for (let i = 0; i < items.length; i++) {
      if (items[i] && typeof items[i] === "object") {
        items[i].pos = i + 1;
      }
    }
  }
})();