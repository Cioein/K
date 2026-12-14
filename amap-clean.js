(function () {
  const url = $request && $request.url ? $request.url : "";
  const raw = $response && $response.body;
  if (typeof raw !== "string" || !url || raw.length > 8 * 1024 * 1024) return $done({});

  let obj;
  try {
    obj = JSON.parse(raw);
  } catch (_) {
    return $done({});
  }

  let changed = false;
  const has = (value, key) => value && Object.prototype.hasOwnProperty.call(value, key);
  const setEmpty = (value, key) => {
    if (value && value[key] && (!Array.isArray(value[key]) || value[key].length > 0)) {
      value[key] = [];
      changed = true;
    }
  };
  const filterCardList = (collection, allow) => {
    if (Array.isArray(collection)) return collection.filter(allow);
    if (!collection || typeof collection !== "object") return collection;
    const filtered = {};
    for (const key of Object.keys(collection)) {
      if (allow(collection[key])) filtered[key] = collection[key];
    }
    return filtered;
  };

  try {
    if (url.includes("/ws/valueadded/alimama/splash_screen")) {
      const ads = obj.data && obj.data.ad;
      if (Array.isArray(ads)) {
        for (const item of ads) {
          if (item && item.set && item.set.setting && item.set.setting.display_time !== 0) {
            item.set.setting.display_time = 0;
            changed = true;
          }
          if (item && Array.isArray(item.creative) && item.creative[0]) {
            if (item.creative[0].start_time !== 0x8585fb80) {
              item.creative[0].start_time = 0x8585fb80;
              changed = true;
            }
            if (item.creative[0].end_time !== 0x8585fb80) {
              item.creative[0].end_time = 0x8585fb80;
              changed = true;
            }
          }
        }
      }
    } else if (url.includes("/ws/faas/amap-navigation/main-page")) {
      const data = obj.data;
      if (data) {
        setEmpty(data, "mapBizList");
        setEmpty(data, "business_position");
        if (data.pull3) setEmpty(data.pull3, "msgs");
      }
    } else if (url.includes("/ws/shield/dsp/profile/index/node")) {
      const data = obj.data;
      if (data) {
        if (has(data, "tipData")) {
          delete data.tipData;
          changed = true;
        }
        if (data.cardList && typeof data.cardList === "object") {
          const filtered = filterCardList(data.cardList, item =>
            item && (item.dataType === "MyOrderCard" || item.dataType === "GdRecommendCard")
          );
          if (Object.keys(filtered).length !== Object.keys(data.cardList).length) {
            data.cardList = filtered;
            changed = true;
          }
        }
      }
    } else if (url.includes("/ws/shield/search/new_hotword")) {
      setEmpty(obj.data, "header_hotword");
    } else if (url.includes("/ws/promotion-web/resource")) {
      const data = obj.data;
      if (data) {
        for (const key of ["icon", "banner", "tips", "popup", "bubble", "other"]) {
          setEmpty(data, key);
        }
      }
    } else if (url.includes("/ws/msgbox/pull")) {
      setEmpty(obj, "msgs");
      if (obj.pull3) setEmpty(obj.pull3, "msgs");
    } else if (url.includes("/ws/message/notice/list")) {
      setEmpty(obj.data, "noticeList");
    } else if (url.includes("/ws/shield/frogserver/aocs")) {
      const data = obj.data;
      if (data && typeof data === "object") {
        const keywords = [
          "gd_notch_logo",
          "home_business_position_config",
          "his_input_tip",
          "operation_layer",
          "aiNative",
          "ai_",
          "_ai"
        ];
        for (const key of Object.keys(data)) {
          if (keywords.some(keyword => key.includes(keyword))) {
            data[key] = { status: 1, version: "", value: "" };
            changed = true;
          }
        }
      }
    } else if (url.includes("/ws/shield/search/nearbyrec_smart")) {
      const data = obj.data;
      if (data) {
        const blocked = ["coupon", "activity", "scene", "commodity_rec", "operation_activity"];
        for (const key of blocked) {
          if (has(data, key)) {
            delete data[key];
            changed = true;
          }
        }
        if (Array.isArray(data.modules)) {
          const filtered = data.modules.filter(item => !blocked.includes(item));
          if (filtered.length !== data.modules.length) {
            data.modules = filtered;
            changed = true;
          }
        }
      }
    }
  } catch (_) {
    return $done({});
  }

  return changed ? $done({ body: JSON.stringify(obj) }) : $done({});
})();
