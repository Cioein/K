(() => {
  const url = ($request && $request.url) || "";
  const isMineHandler = /^https:\/\/app\.bilibili\.com\/x\/v2\/account\/mine(?:\/ipad)?(?:\?|$)/.test(url);
  if (isMineHandler) {
    (() => {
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
          if (data.sections_v2.some(isHiddenSection)) {
            data.sections_v2 = data.sections_v2.filter(section => !isHiddenSection(section));
            changed = true;
          }
      
          function isHiddenSection(section) {
            if (!section || typeof section !== "object") return false;
            return [section.title, section.up_title, section.name].some(value =>
              typeof value === "string" && hiddenSections.has(value.trim())
            );
          }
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
      
    })();
  } else {
    (() => {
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
            const tabText = item => item && typeof item === "object"
              ? [item.name, item.title, item.tab_name, item.tabName, item.label]
                  .filter(value => typeof value === "string")
                  .map(value => value.trim())
              : [];

            if (Array.isArray(data.tab)) {
              const allowedTabs = data.tab.filter(item =>
                tabText(item).some(value => value === "推荐" || value === "热门")
              );
              if (allowedTabs.length && allowedTabs.length !== data.tab.length) {
                data.tab = allowedTabs;
                changed = true;
                changed = fixPos(data.tab) || changed;
              }
            }

            if (Array.isArray(data.top)) {
              const filteredTop = data.top.filter(item =>
                !tabText(item).includes("游戏中心")
              );
              if (filteredTop.length !== data.top.length) {
                data.top = filteredTop;
                changed = true;
                changed = fixPos(data.top) || changed;
              }
            }
      
            if (Array.isArray(data.bottom)) {
              const isHome = item => item && typeof item === "object" && (
                tabText(item).includes("首页") ||
                item.tab_id === "home" ||
                item.tabId === "home" ||
                item.uri === "bilibili://main/home/"
              );
              const isMine = item => item && typeof item === "object" && (
                tabText(item).includes("我的") ||
                item.tab_id === "我的Bottom" ||
                item.tabId === "我的Bottom" ||
                item.uri === "bilibili://user_center/"
              );
      
              const hasHome = data.bottom.some(isHome);
              const hasMine = data.bottom.some(isMine);
      
              if (hasHome || hasMine) {
                const filteredBottom = data.bottom.filter(item => isHome(item) || isMine(item));
                if (filteredBottom.length !== data.bottom.length) {
                  data.bottom = filteredBottom;
                  changed = true;
                }
                changed = fixPos(data.bottom) || changed;
              }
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
          } else if (url.includes("/x/v2/view")) {
            const adKeys = new Set(["cm", "ad", "ads", "ad_info", "adInfo", "pause_ad", "pauseAd", "player_ad", "cm_v2"]);
            const stack = [data];
            while (stack.length) {
              const current = stack.pop();
              if (!current || typeof current !== "object") continue;
              if (Array.isArray(current)) {
                for (let i = current.length - 1; i >= 0; i--) {
                  const item = current[i];
                  if (item && typeof item === "object" && (item.is_ad === 1 || item.is_ad === true || (item.cm && typeof item.cm === "object"))) {
                    current.splice(i, 1);
                    changed = true;
                  } else if (item && typeof item === "object") {
                    stack.push(item);
                  }
                }
              } else {
                for (const key of Object.keys(current)) {
                  if (adKeys.has(key)) {
                    delete current[key];
                    changed = true;
                  } else if (current[key] && typeof current[key] === "object") {
                    stack.push(current[key]);
                  }
                }
              }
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

          if (item.is_ad === 1 || item.is_ad === true || item.is_ad_loc === 1) return true;
          if (item.ad_info && typeof item.ad_info === "object") return true;
          if (item.adInfo && typeof item.adInfo === "object") return true;
      
          if (type === "banner_v8" && goto === "banner") return true;
      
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
      
    })();
  }
})();
