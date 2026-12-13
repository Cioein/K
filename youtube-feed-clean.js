(function () {
  "use strict";
  var DROP_KEYS = {
    adPlacements:1, adSlots:1, playerAds:1, displayAdRenderer:1,
    instreamVideoAdRenderer:1, adSlotRenderer:1, adBreakServiceRenderer:1,
    promotedVideoRenderer:1, compactPromotedVideoRenderer:1,
    promotedSparklesTextSearchRenderer:1, statementBannerRenderer:1
  };
  function adRenderer(item) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return false;
    var keys=Object.keys(item);
    for(var i=0;i<keys.length;i++) if(DROP_KEYS[keys[i]]) return true;
    var t=[item.adType,item.ad_type,item.rendererType].filter(function(v){return typeof v==="string";}).join(" ").toLowerCase();
    return /(^|[_ -])(ad|ads|advert|promoted|sponsored)([_ -]|$)/.test(t) ||
      item.isAd===true || item.is_ad===1 || item.isSponsored===true;
  }
  function walk(node,depth) {
    if(!node||typeof node!=="object"||depth>20)return false;
    var changed=false;
    if(Array.isArray(node)){
      for(var i=node.length-1;i>=0;i--){
        if(adRenderer(node[i])){node.splice(i,1);changed=true;}
        else if(walk(node[i],depth+1))changed=true;
      }
      return changed;
    }
    var keys=Object.keys(node);
    for(var j=0;j<keys.length;j++){
      var key=keys[j],value=node[key];
      if(DROP_KEYS[key]){delete node[key];changed=true;continue;}
      if(Array.isArray(value)){
        for(var k=value.length-1;k>=0;k--){
          if(adRenderer(value[k])){value.splice(k,1);changed=true;}
          else if(walk(value[k],depth+1))changed=true;
        }
      }else if(value&&typeof value==="object"&&walk(value,depth+1))changed=true;
    }
    return changed;
  }
  try {
    if(!$response)return $done({});
    if(typeof $response.body==="string"&&$response.body.length&&$response.body.length<=8*1024*1024){
      var root=JSON.parse($response.body);
      return walk(root,0)?$done({body:JSON.stringify(root)}):$done({});
    }
    /* Binary protobuf remains untouched until the endpoint schema is validated. */
    return $done({});
  } catch(e) { return $done({}); }
})();