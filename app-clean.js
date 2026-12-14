(function () {
  const url = ($request && $request.url) || "";
  const raw = $response && $response.body;
  if (typeof raw !== "string" || !url || raw.length > 8 * 1024 * 1024) return $done({});

  const headers = ($request && $request.headers) || {};
  if (/\/amdc\/mobileDispatch/.test(url)) {
    const ua = headers["User-Agent"] || headers["user-agent"] || "";
    if (/(AMap|Cainiao|%E9%97%B2%E9%B1%BC|%E9%A3%9E%E7%8C%AA%E6%97%85%E8%A1%8C|%E5%96%B5%E8%A1%97|%E5%A4%A9%E7%8C%AB|Alibaba|MovieApp|Hema4iPhone|Moon|DMPortal)/i.test(ua)) {
      return $done({ body: "dreamstart" });
    }
  }
  if (/\/commercial_api.*launch_v2/.test(url) && /api\.zhihu\.com/.test(url)) {
    const body = raw
      .replace(/img_play_duration\\\\":\d+/g, 'img_play_duration":0')
      .replace(/launch_timeout\\\\":\d+/g, 'launch_timeout":0');
    if (body !== raw) return $done({ body });
  }

  let obj;
  try { obj = JSON.parse(raw); } catch (_) { return $done({}); }
  let changed = false;
  const filterCollection = (collection, predicate) => {
    if (Array.isArray(collection)) return collection.filter(predicate);
    if (!collection || typeof collection !== "object") return collection;
    const filtered = {};
    for (const key of Object.keys(collection)) {
      if (predicate(collection[key], key)) filtered[key] = collection[key];
    }
    return filtered;
  };
  const collectionSize = collection => Array.isArray(collection)
    ? collection.length
    : collection && typeof collection === "object" ? Object.keys(collection).length : 0;


  try {
    if (/\/api\/v\d+\/movie\/index_recommend(?:\?|$)/.test(url)) {
      if (Array.isArray(obj.data)) {
        const kept = obj.data.filter(item => item && item.layout !== "advert_self");
        if (kept.length !== obj.data.length) {
          obj.data = kept;
          changed = true;
        }
        for (const item of obj.data) {
          if (item && Array.isArray(item.list)) {
            const list = item.list.filter(entry => !(entry && entry.type === 3));
            if (list.length !== item.list.length) {
              item.list = list;
              changed = true;
            }
          }
        }
      }
    } else if (/\/source\/plugin\/mobile\/mobile\.php\?/.test(url)) {
      const detail = obj.Variables && obj.Variables.data && obj.Variables.data.threaddetail;
      if (detail) {
        for (const key of ["tagadv", "pingyouadv", "middleadv", "bottomadv"]) {
          if (detail[key]) { detail[key] = ""; changed = true; }
        }
        for (const key of ["threadapp_ad_video", "appdetailadv"]) {
          if (Array.isArray(detail[key]) && detail[key].length) {
            detail[key] = [];
            changed = true;
          }
        }
      }
    } else if (/\/wp-json\/[a-zA-Z0-9_-]+\/(?:mp\/)?v\d+\/posts/.test(url)) {
      let visitedNodes = 0;
      const clean = (node, depth) => {
        if (!node || typeof node !== "object" || depth > 32) return;
        if (++visitedNodes > 50000) throw new Error("response node limit");
        if (Array.isArray(node)) {
          for (const item of node) clean(item, depth + 1);
          return;
        }
        for (const key of Object.keys(node)) {
          const value = node[key];
          if (key.toLowerCase() === "adunit") {
            delete node[key];
            changed = true;
          } else if ((key === "excitationAd" || key === "Ad") && typeof value === "string" && /^\d$/.test(value) && value !== "0") {
            node[key] = "0";
            changed = true;
          } else if (key === "ad" && value === true) {
            node[key] = false;
            changed = true;
          } else if ((key === "AdId" || key === "adid") && typeof value === "string" && value !== "") {
            node[key] = "";
            changed = true;
          } else if (key === "fr_videp_if" && typeof value === "string" && value.charAt(0) === "1") {
            node[key] = "0" + value.slice(1);
            changed = true;
          } else if (value && typeof value === "object") {
            clean(value, depth + 1);
          }
        }
      };
      clean(obj, 0);
    } else if (url.includes("bp-api.bestv.com.cn/cms/api/audit/home/getCommonMixData")) {
      const data = obj.dt && obj.dt.data;
      if (data && typeof data === "object") {
        const kept = filterCollection(data, item =>
          !(item && typeof item.jumpTypeString === "string" && item.jumpTypeString.includes("广告"))
        );
        if (collectionSize(kept) !== collectionSize(data)) {
          obj.dt.data = kept;
          changed = true;
        }
      }
    } else if (url.includes("gg.caixin.com/s?z=caixin&op=1&c=3362")) {
      let body = raw;
      body = body.replace(/sday":"[^"]*"/g, 'sday":"2029-12-01 00:00:00"');
      body = body.replace(/eday":"[^"]*"/g, 'eday":"2029-12-30 00:00:00"');
      body = body.replace(/intval":\d+/g, 'intval":0');
      if (body !== raw) return $done({ body });
    } else if (url.includes("cupid.iqiyi.com/mixer")) {
      if (obj && Object.prototype.hasOwnProperty.call(obj, "adSlots")) {
        delete obj.adSlots;
        changed = true;
      }
    } else if (url.includes("napi.ithome.com/api/news/indexv") && url.includes("/iphone")) {
      const list = obj.data && obj.data.list;
      if (Array.isArray(list)) {
        const kept = list.filter(item => !(item && item.feedContent && item.feedContent.flag === 2));
        if (kept.length !== list.length) {
          obj.data.list = kept;
          changed = true;
        }
      }
    } else if (url.includes("api.m.jd.com/client.action?functionId=hotWords")) {
      obj.hotwords = {};
      obj.tabs = {};
      if (Object.prototype.hasOwnProperty.call(obj, "abver")) delete obj.abver;
      changed = true;
    } else if (url.includes("api.m.jd.com/client.action?functionId=hotSearchTerms")) {
      if (obj.topData && typeof obj.topData === "object") obj.topData.data = {};
      obj.data = {};
      changed = true;
    } else if (url.includes("api.shenyin.name/stay-fork/browse/featured")) {
      if (obj.biz && typeof obj.biz === "object") {
        const kept = filterCollection(obj.biz, item => !(item && item.type === "promoted"));
        if (collectionSize(kept) !== collectionSize(obj.biz)) {
          obj.biz = kept;
          changed = true;
        }
      }
    } else if (url.includes("apps.teamair.cn/app/version")) {
      if (obj.data && typeof obj.data === "object") {
        for (const key of ["ads2", "adSource2", "third"]) {
          if (obj.data[key] && typeof obj.data[key] === "object") {
            obj.data[key] = {};
            changed = true;
          }
        }
      }
    } else if (url.includes("ccsp-egmas.sf-express.com/cx-app-base/base/app/ad/queryInfoFlow")) {
      if (obj.obj && typeof obj.obj === "object") {
        const kept = filterCollection(obj.obj, item => item && item.adverId == 2833);
        if (collectionSize(kept) !== collectionSize(obj.obj)) {
          obj.obj = kept;
          changed = true;
        }
      }
    } else if (url.includes("j1.pupuapi.com/client/marketing/banner/")) {
      if (obj.data && typeof obj.data === "object") {
        const kept = filterCollection(obj.data, item =>
          !(item && [320, 710, 50].includes(Number(item.position_type)))
        );
        if (collectionSize(kept) !== collectionSize(obj.data)) {
          obj.data = kept;
          changed = true;
        }
      }
    } else if (url.includes("api.m.jd.com/api?functionId=delivery_show")) {
      const material = obj.data && obj.data.materialList;
      if (material && typeof material === "object") {
        material.startTime = 3667476800000;
        material.endTime = 3667908800000;
        changed = true;
      }
    }
  } catch (_) {
    return $done({});
  }

  return changed ? $done({ body: JSON.stringify(obj) }) : $done({});
})();
