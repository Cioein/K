(function () {
  "use strict";
  function present(v) { if(v===undefined||v===null||v===""||v===false||v===0||v==="0")return false; if(Array.isArray(v))return v.length>0; if(typeof v==="object")return Object.keys(v).length>0; return true; }
  function isAd(x) {
    if (!x || typeof x !== "object" || Array.isArray(x)) return false;
    if ([x.isAd,x.is_ad,x.isAds,x.is_ads,x.isAdvert,x.is_promoted].some(function(v){return v===true||v===1||v==="1";})) return true;
    var kind=[x.type,x.bizType,x.biz_type,x.moduleType,x.module_type,x.cardType,x.card_type,x.resourceType,x.resource_type,x.template].filter(function(v){return typeof v==="string";}).join("|").toLowerCase();
    if (/(^|[|_ -])(ad|ads|advert|advertisement|promotion|promoted|sponsor)([|_ -]|$)/.test(kind)) return true;
    if (present(x.adInfo)||present(x.ad_info)||present(x.advertisement)||present(x.advertising)||present(x.advertId)||present(x.ad_id)) return true;
    return false;
  }
  var visitedNodes = 0;
  function walk(node, depth) {
    if (!node || typeof node !== "object" || depth > 16) return false;
    if (++visitedNodes > 50000) throw new Error("response node limit");
    var changed=false;
    if (Array.isArray(node)) {
      for (var i=node.length-1;i>=0;i--) {
        if (isAd(node[i])) { node.splice(i,1); changed=true; }
        else if (walk(node[i],depth+1)) changed=true;
      }
      return changed;
    }
    var keys=Object.keys(node);
    for(var j=0;j<keys.length;j++){
      var key=keys[j], value=node[key];
      if (/^(adInfo|ad_info|adList|adsList|advertisementList|promotionInfo|promotion_info)$/i.test(key) && present(value)) {
        delete node[key]; changed=true; continue;
      }
      if(Array.isArray(value)){
        if(/^(data|list|items|modules|cards|contents|recommendList|recommend_list)$/i.test(key)){
          for(var k=value.length-1;k>=0;k--){
            if(isAd(value[k])){value.splice(k,1);changed=true;}
            else if(walk(value[k],depth+1))changed=true;
          }
        }else if(walk(value,depth+1))changed=true;
      }else if(value&&typeof value==="object"&&walk(value,depth+1))changed=true;
    }
    return changed;
  }
  try {
    var raw=$response&&$response.body;
    if(typeof raw!=="string"||!raw||raw.length>8*1024*1024)return $done({});
    var root=JSON.parse(raw), changed=walk(root,0);
    return changed?$done({body:JSON.stringify(root)}):$done({});
  } catch(e) { return $done({}); }
})();