(function(){
"use strict";
var raw=$response&&$response.body,url=($request&&$request.url)||"";
if(typeof raw!=="string"||!raw||raw.length>8*1024*1024)return $done({});
var home=/^https?:\/\/rec\.xiaohongshu\.com\/api\/sns\/v6\/homefeed(?:\?|$)/i.test(url);
var body;try{body=JSON.parse(raw)}catch(_){return $done({})}
var changed=false;
if(home&&body&&typeof body==="object"&&!Array.isArray(body)&&Array.isArray(body.data)){
function has(v){return v!==undefined&&v!==null&&v!==""&&v!==0&&v!=="0"&&v!==false}
function ad(i){if(!i||typeof i!=="object"||Array.isArray(i))return false;if(i.is_ads===true||i.is_ads===1||i.is_ads==="1")return true;if(typeof i.model_type==="string"&&/^(?:advertisement|ad|ads)$/i.test(i.model_type.trim()))return true;var a=i.ads_info;if(a&&typeof a==="object"&&!Array.isArray(a))return ["ads_id","ad_id","ads_type","ad_type"].some(function(k){return has(a[k])});return false}
var before=body.data.length;body.data=body.data.filter(function(i){return !ad(i)});if(body.data.length!==before)changed=true
}
var stack=[body];
while(stack.length){var v=stack.pop();if(!v||typeof v!=="object")continue;var c=v.media_save_config;if(c&&typeof c==="object"&&!Array.isArray(c)&&c.disable_watermark!==true){c.disable_watermark=true;changed=true}if(Array.isArray(v)){v.forEach(function(i){if(i&&typeof i==="object")stack.push(i)})}else{Object.keys(v).forEach(function(k){if(k==="media_save_config")return;var x=v[k];if(x&&typeof x==="object")stack.push(x)})}}
return $done(changed?{body:JSON.stringify(body)}:{});
})();