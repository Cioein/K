(function () {
  "use strict";
  var url = ($request && $request.url) || "";
  var raw = $response && $response.body;
  if (typeof raw !== "string" || !raw || raw.length > 8 * 1024 * 1024) return $done({});
  if (/\/commercial_api.*launch_v2/.test(url) && /api\.zhihu\.com/.test(url)) {
    var launchBody = raw.replace(/img_play_duration\\\\":\d+/g, 'img_play_duration":0').replace(/launch_timeout\\\\":\d+/g, 'launch_timeout":0');
    if (launchBody !== raw) return $done({ body: launchBody });
    return $done({});
  }
  if (/\/feed-root\/block(?:\?|$)/.test(url)) return $done({});
  var root;
  try { root = JSON.parse(raw); } catch (_) { return $done({}); }
  var changed = false;

  function nonEmpty(v) {
    return v !== undefined && v !== null && v !== "" &&
      !(Array.isArray(v) && v.length === 0) &&
      !(typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 0);
  }
  function explicitAd(item) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return false;
    if (item.is_ad === true || item.is_ad === 1 || item.ad_state === 1 || item.ad_tag === 1 ||
        item.is_sponsored === true || item.is_promoted === true) return true;
    if (["ad", "market_card", "feed_advert", "pin"].indexOf(item.type) !== -1 || item.card_type === "ad" || item.ad_type === "ad") return true;
    if (item.extra && item.extra.type === "SvipActivity") return true;
    if (item.ad === true || item.ad === 1 || item.ad === "1" ||
        (typeof item.ad === "string" && /^(true|ad|advert|advertisement)$/i.test(item.ad.trim())) ||
        (item.ad && typeof item.ad === "object" && nonEmpty(item.ad))) return true;
    if (nonEmpty(item.promotion_extra)) return true;
    if (nonEmpty(item.adjson) || nonEmpty(item.advertisement)) return true;
    var titleText = [item.title, item.detail_title, item.text].filter(function(v){return typeof v === "string";}).join(" ");
    if (titleText.indexOf(" · 商品介绍") !== -1) return true;
    if (item.ad_info && typeof item.ad_info === "object" &&
        (nonEmpty(item.ad_info.data) || nonEmpty(item.ad_info.ad_id) || nonEmpty(item.ad_info.ad_type))) return true;
    if (item.promotion && typeof item.promotion === "object" &&
        (item.promotion.type === "ad" || item.promotion.is_ad === 1 || item.promotion.is_ad === true)) return true;
    if (Array.isArray(item.biz_type_list) &&
        item.biz_type_list.some(function (v) { return /^(ad|advert|promotion|sponsor)$/i.test(String(v)); })) return true;
    if (item.common_card && typeof item.common_card === "object") {
      var card = item.common_card;
      var elements = card.elements || card.content || [];
      if (Array.isArray(elements) && elements.some(function (e) {
        var t = e && (e.type || e.tag && e.tag.text || e.text);
        return typeof t === "string" && /ad-link-card|mcn-link-card|营销推广|商业推广|广告/.test(t);
      })) return true;
    }
    return false;
  }
  function filterList(holder, key) {
    if (!holder || !Array.isArray(holder[key])) return;
    var before = holder[key].length;
    holder[key] = holder[key].filter(function (item) { return !explicitAd(item); });
    if (holder[key].length !== before) changed = true;
    holder[key].forEach(function (item) { cleanNode(item, 0); });
  }
  function cleanNode(node, depth) {
    if (!node || typeof node !== "object" || depth > 12) return;
    if (Array.isArray(node)) {
      for (var i = node.length - 1; i >= 0; i--) {
        if (explicitAd(node[i])) { node.splice(i, 1); changed = true; }
        else cleanNode(node[i], depth + 1);
      }
      return;
    }
    if (Object.prototype.hasOwnProperty.call(node, "third_business")) {
      delete node.third_business;
      changed = true;
    }
    if (node.advertisement && typeof node.advertisement === "object") {
      delete node.advertisement;
      changed = true;
    }
    Object.keys(node).forEach(function (key) {
      var value = node[key];
      if (Array.isArray(value)) {
        if (/^(data|items|comments|list|feeds|entries|messages|hot_list|hotlist)$/i.test(key)) {
          var before = value.length;
          node[key] = value.filter(function (item) { return !explicitAd(item); });
          if (node[key].length !== before) changed = true;
        }
        node[key].forEach(function (item) { cleanNode(item, depth + 1); });
      } else if (value && typeof value === "object") cleanNode(value, depth + 1);
    });
  }

  try {
    if (/\/settings\/blocked_users(?:\/|\?|$)/.test(url) || /\/people\//.test(url) || /\/root\/tab\/v2/.test(url)) return $done({});
    if (/\/topstory\/recommend|\/questions\/\d+\/feeds?/.test(url)) {
      if (/\/questions\/\d+\/feeds?/.test(url) && Object.prototype.hasOwnProperty.call(root, "ad_info")) { delete root.ad_info; changed = true; }
      if (Array.isArray(root.data)) filterList(root, "data");
      if (root.data && typeof root.data === "object" && Array.isArray(root.data.data)) filterList(root.data, "data");
    } else if (/\/answers\/v2\/\d+|\/articles\/v\d\/\d+/.test(url)) {
      cleanNode(root, 0);
      if (root.data && typeof root.data === "object" && Object.prototype.hasOwnProperty.call(root.data, "third_business")) {
        delete root.data.third_business; changed = true;
      }
    } else if (/\/comment_v5\/|\/comments?\/\d+\//.test(url)) {
      if (Object.prototype.hasOwnProperty.call(root, "ad_info")) { root.ad_info = {}; changed = true; }
      if (Array.isArray(root.data)) filterList(root, "data");
      if (Array.isArray(root.comments)) filterList(root, "comments");
      if (root.data && Array.isArray(root.data.data)) filterList(root.data, "data");
    } else if (/\/notifications\/v3\//.test(url)) {
      var blockedTitles = ["超赞包小助手", "知乎活动助手", "考研记事本", "创作者小助手"];
      if (Array.isArray(root.data)) {
        var messages = root.data.filter(function (item) {
          var title = item && ((item.content && item.content.title) || item.detail_title);
          return blockedTitles.indexOf(title) === -1;
        });
        if (messages.length !== root.data.length) { root.data = messages; changed = true; }
      }
      cleanNode(root, 0);
    } else if (/\/moments_v3/.test(url)) {
      if (Array.isArray(root.data)) filterList(root, "data");
      if (root.data && Array.isArray(root.data.data)) filterList(root.data, "data");
    } else if (/\/topstory\/hot-lists/.test(url)) {
      if (Array.isArray(root.data)) {
        var hot = root.data.filter(function (item) { return item && (item.type === "hot_list_feed" || item.type === "hot_list_feed_video"); });
        if (hot.length !== root.data.length) { root.data = hot; changed = true; }
      }
    } else if (/\/search\/preset_words/.test(url)) {
      var words = root.preset_words && root.preset_words.words;
      if (Array.isArray(words)) {
        var general = words.filter(function (item) { return item && item.type === "general"; });
        if (general.length !== words.length) { root.preset_words.words = general; changed = true; }
      }
    } else if (/\/search\/recommend_query/.test(url)) {
      var queries = root.recommend_queries && root.recommend_queries.queries;
      if (Array.isArray(queries)) {
        var cleanQueries = queries.filter(function (item) { return item && !Object.prototype.hasOwnProperty.call(item, "ad_commercial_json"); });
        if (cleanQueries.length !== queries.length) { root.recommend_queries.queries = cleanQueries; changed = true; }
      }
    } else if (/\/next-render/.test(url)) {
      cleanNode(root, 0);
    }
  } catch (_) { return $done({}); }
  return changed ? $done({ body: JSON.stringify(root) }) : $done({});
})();