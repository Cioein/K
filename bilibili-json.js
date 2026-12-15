(() => {
  const original = $response && $response.body;
  if (typeof original !== "string" || !original || original.length > 8 * 1024 * 1024) {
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

    let changed = false;

    if (url.includes("/x/v2/splash/")) {
      if (data.show && typeof data.show === "object") {
        delete data.show;
        changed = true;
      }
    } else if (url.includes("/resource/show/tab/v2")) {
      if (Array.isArray(data.tab) && data.tab.some(item =>
        !item || !["推荐", "热门"].includes(item.name)
      )) {
        data.tab = data.tab.filter(item =>
          item && ["推荐", "热门"].includes(item.name)
        );
        changed = true;
        changed = fixPos(data.tab) || changed;
      }

      if (Array.isArray(data.top) && data.top.some(item => item && item.name === "游戏中心")) {
        data.top = data.top.filter(item => !item || item.name !== "游戏中心");
        changed = true;
        changed = fixPos(data.top) || changed;
      }

      if (Array.isArray(data.bottom) && data.bottom.some(item =>
        item && (item.name === "发布" || item.name === "关注" ||
          item.name === "会员购" || item.tab_id === "会员购Bottom")
      )) {
        data.bottom = data.bottom.filter(item =>
          !item ||
          (item.name !== "发布" &&
           item.name !== "关注" &&
           item.name !== "会员购" &&
           item.tab_id !== "会员购Bottom")
        );
        changed = true;
        changed = fixPos(data.bottom) || changed;
      }
    } else if (url.includes("/x/v2/search/square")) {
      if (Array.isArray(data) && data.some(module =>
        module && ["trending", "recommend"].includes(module.type)
      )) {
        body.data = data.filter(module =>
          !module || !["trending", "recommend"].includes(module.type)
        );
        changed = true;
      }
    } else if (url.includes("/x/v2/feed/index")) {
      if (Array.isArray(data.items) && data.items.some(isAdCard)) {
        data.items = data.items.filter(item => !isAdCard(item));
        changed = true;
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

  function isAdCard(item) {
    if (!item || typeof item !== "object") return false;

    const type = item.card_type;
    const goto = item.card_goto;

    if (type === "banner_v8" && goto === "banner") {
      return Array.isArray(item.banner_item) &&
        item.banner_item.some(entry => entry && entry.type === "ad");
    }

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
    let changed = false;
    for (let i = 0; i < items.length; i++) {
      if (items[i] && typeof items[i] === "object" && items[i].pos !== i + 1) {
        items[i].pos = i + 1;
        changed = true;
      }
    }
    return changed;
  }
})();
