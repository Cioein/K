(function () {
  const url = ($request && $request.url) || "";
  const raw = $response && $response.body;
  if (!url || typeof raw !== "string") return $done({});
  let obj;
  try { obj = JSON.parse(raw); } catch (_) { return $done({}); }
  let changed = false;
  const data = obj && obj.data;

  try {
    const adFields = {
      start_date: "2030-12-24 00:00:00",
      end_date: "2030-12-24 23:59:59",
      unix_start_date: "1924272000",
      unix_end_date: "1924358399",
      is_show_ad: "0"
    };
    const applyAdFields = target => {
      let updated = false;
      for (const key of Object.keys(adFields)) {
        if (target[key] !== adFields[key]) {
          target[key] = adFields[key];
          updated = true;
        }
      }
      return updated;
    };

    if (/\/util\/loading/.test(url) && Array.isArray(data)) {
      for (const item of data) {
        if (item && typeof item === "object") changed = applyAdFields(item) || changed;
      }
    } else if (/advert_distribution\/get_all_advertise/.test(url) && data && typeof data === "object") {
      changed = applyAdFields(data) || changed;
    } else if (/^https?:\/\/homepage-api\.smzdm\.com\/v3\/home/.test(url) && Array.isArray(data && data.component)) {
/.test(url) && Array.isArray(data && data.component)) {
      const components = [];
      for (const item of data.component) {
        if (!item || item.zz_type === "top_banner" || item.zz_type === "hongbao") {
          if (item) changed = true;
          continue;
        }
        if (item.zz_type === "banner" && Array.isArray(item.zz_content)) {
          const filtered = item.zz_content.filter(entry => !(entry && entry.tag === "广告"));
          if (filtered.length !== item.zz_content.length) changed = true;
          item.zz_content = filtered;
        } else if (item.zz_type === "list" && Array.isArray(item.zz_content)) {
          const filtered = item.zz_content.filter(entry => !(entry && entry.zz_content && entry.zz_content.model_type === "ads"));
          if (filtered.length !== item.zz_content.length) changed = true;
          item.zz_content = filtered;
        } else if (item.zz_type === "circular_banner" && item.zz_content && item.zz_content.circular_banner_option) {
          const option = item.zz_content.circular_banner_option;
          if (option.background !== "1" || option.color_card !== "#ffffff" || option.img !== "") changed = true;
          option.background = "1";
          option.color_card = "#ffffff";
          option.img = "";
        }
        components.push(item);
      }
      if (components.length !== data.component.length) changed = true;
      data.component = components;
    } else if (/^https?:\/\/haojia-api\.smzdm\.com\/home\/list/.test(url) && data) {
      if (Array.isArray(data.banner_v2)) {
        const filtered = data.banner_v2.filter(item => item && item.cell_type === "21028");
        if (filtered.length !== data.banner_v2.length) changed = true;
        data.banner_v2 = filtered;
      }
      if (Array.isArray(data.rows)) {
        const filtered = data.rows.filter(item => !(item && Object.prototype.hasOwnProperty.call(item, "ad_banner_id")));
        if (filtered.length !== data.rows.length) changed = true;
        data.rows = filtered;
      }
    } else if (/^https?:\/\/haojia\.m\.smzdm\.com\/detail_modul\/article_releated_modul/.test(url) && data) {
      if (data.lanmu_qikan !== undefined) { data.lanmu_qikan = {}; changed = true; }
    } else if (/^https?:\/\/s-api\.smzdm\.com\/sou\/search_default_keyword/.test(url) && data) {
      obj.data = { home: [{ keyword: "", show_search_word: "", source: "发现" }] };
      changed = true;
    } else if (/^https?:\/\/baike-api\.smzdm\.com\/home_v3\/list/.test(url) && Array.isArray(data && data.rows)) {
      const filtered = data.rows.filter(item => !(item && Object.prototype.hasOwnProperty.call(item, "ad_banner_id") && item.ad_banner_id !== ""));
      if (filtered.length !== data.rows.length) { data.rows = filtered; changed = true; }
    } else if (/^https?:\/\/s-api\.smzdm\.com\/sou\/filter\/tags\/hot_tags/.test(url) && data) {
      if (data.hongbao !== undefined) { data.hongbao = {}; changed = true; }
    } else if (/^https?:\/\/s-api\.smzdm\.com\/sou\/list_v10/.test(url) && Array.isArray(data && data.rows)) {
      const filtered = data.rows.filter(item => !(item && item.article_tag === "广告"));
      if (filtered.length !== data.rows.length) { data.rows = filtered; changed = true; }
    } else if (/^https?:\/\/zhiyou\.m\.smzdm\.com\/user\/vip\/ajax_get_banner/.test(url) && Array.isArray(data && data.big_banner)) {
      const filtered = data.big_banner.filter(item => !(item && item.logo_title === "广告"));
      if (filtered.length !== data.big_banner.length) { data.big_banner = filtered; changed = true; }
    }
  } catch (_) {
    return $done({});
  }
  return changed ? $done({ body: JSON.stringify(obj) }) : $done({});
})();
