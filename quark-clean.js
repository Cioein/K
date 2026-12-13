(function(){
"use strict";
function ad(x){if(!x||typeof x!=="object")return false;var t=[x.type,x.bizType,x.moduleType,x.cardType,x.name,x.title].filter(function(v){return typeof v==="string"}).join(" ").toLowerCase();return /(^|[_ -])(ad|ads|advert|advertisement|promotion|promoted|sponsor)([_ -]|$)/.test(t)||x.isAd===true||x.is_ad===1||x.adInfo!=null||x.ad_info!=null||x.advertisement!=null;}
function walk(o,d){if(!o||typeof o!=="object"||d>10)return false;var c=false;Object.keys(o).forEach(function(k){var v=o[k];if(Array.isArray(v)){var n=v.filter(function(x){return !ad(x);});if(n.length!==v.length){o[k]=n;c=true;}o[k].forEach(function(x){if(walk(x,d+1))c=true;});}else if(v&&typeof v==="object"){if(ad(v)){delete o[k];c=true;}else if(walk(v,d+1))c=true;}});return c;}
try{if(!$response||typeof $response.body!=="string"||$response.body.length>8*1024*1024)return $done({});var j=JSON.parse($response.body),c=walk(j,0);$done(c?{body:JSON.stringify(j)}:{});}catch(e){$done({});}
})();