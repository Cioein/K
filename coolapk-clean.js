(function () {
  "use strict";
  function present(v) { if(v===undefined||v===null||v===""||v===0||v==="0"||v===false)return false; if(Array.isArray(v))return v.length>0; if(typeof v==="object")return Object.keys(v).length>0; return true; }
  function isAd(x) {
    if (!x || typeof x !== "object" || Array.isArray(x)) return false;
    if ([x.isAd, x.is_ad, x.is_ads, x.isAdvert, x.is_advert].some(function(v){return v===true||v===1||v==="1";})) return true;
    if (["ad","ads","advertisement","promoted","sponsored","mix_ad"].indexOf(String(x.entityType||x.entity_type||x.feedType||x.feed_type||x.moduleType||x.module_type||"").toLowerCase())>=0) return true;
    if (present(x.adInfo) || present(x.ad_info) || present(x.advertisement) || present(x.advertising) || present(x.advert_id)) return true;
    if (x.dataType === "ad" || x.cardType === "ad" || x.card_type === "ad") return true;
    var title = [x.title, x.desc, x.description, x.label].filter(function(v){return typeof v==="string";}).join(" ");
    return /^(广告|推广|商业推广)$/.test(title.trim());
  }
  var visitedNodes = 0;
  function clean(o, depth) {
    if (!o || typeof o !== "object" || depth > 14) return false;
    if (++visitedNodes > 50000) throw new Error("response node limit");
    var changed = false;
    if (Array.isArray(o)) {
      for (var i=o.length-1;i>=0;i--) {
        if (isAd(o[i])) { o.splice(i,1); changed=true; }
        else if (clean(o[i],depth+1)) changed=true;
      }
      return changed;
    }
    var keys = Object.keys(o);
    for (var k=0;k<keys.length;k++) {
      var key=keys[k], v=o[key];
      if (/^(adList|adsList|advertList|advertisementList|splashAds|adConfig)$/i.test(key)) {
        if (Array.isArray(v) && v.length) { o[key]=[]; changed=true; }
        else if (v && typeof v==="object" && Object.keys(v).length) { o[key]={}; changed=true; }
      } else if (Array.isArray(v)) {
        if (/^(data|list|dataList|feedList|replyList|topReplyRows|hotReplyRows|items)$/i.test(key)) {
          for (var j=v.length-1;j>=0;j--) {
            if (isAd(v[j])) { v.splice(j,1); changed=true; }
            else if (clean(v[j],depth+1)) changed=true;
          }
        } else if (clean(v,depth+1)) changed=true;
      } else if (v && typeof v==="object" && clean(v,depth+1)) changed=true;
    }
    return changed;
  }
  try {
    var raw=$response&&$response.body;
    if(typeof raw!=="string"||!raw||raw.length>8*1024*1024)return $done({});
    var root=JSON.parse(raw);
    var changed=clean(root,0);
    return changed?$done({body:JSON.stringify(root)}):$done({});
  } catch(e) { return $done({}); }
})();