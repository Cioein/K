(function () {
"use strict";
var raw=$response&&$response.body,url=($request&&$request.url)||"";
if(typeof raw!=="string"||!raw||raw.length>8*1024*1024||!url)return $done({});
var body;try{body=JSON.parse(raw)}catch(_){return $done({})}
if(!body||typeof body!=="object"||Array.isArray(body))return $done({});
var changed=false;
if(/mtop\.taobao\.wireless\.home\.splash\.awesome\.get/i.test(url)){
var sections=body.data&&body.data.containers&&body.data.containers.splash_home_base&&body.data.containers.splash_home_base.base&&body.data.containers.splash_home_base.base.sections;
if(Array.isArray(sections)){
var disabled={imgUrl:"",videoUrl:"",startTime:0,endTime:0,gmtStartMs:0,gmtEndMs:0,coldStart:false,hotStart:false,waitTime:0,times:0,enable4G:false,haveVoice:false};
sections.forEach(function(section){var slots=section&&section.bizData&&section.bizData["taobao-splash"]&&section.bizData["taobao-splash"].data;if(!Array.isArray(slots))return;slots.forEach(function(slot){if(!slot||typeof slot!=="object"||Array.isArray(slot))return;Object.keys(disabled).forEach(function(key){if(!Object.prototype.hasOwnProperty.call(slot,key))return;var v=typeof slot[key]==="string"?String(disabled[key]):disabled[key];if(slot[key]!==v){slot[key]=v;changed=true}})})})
}
}else if(/mtop\.alibaba\.advertisementservice\.getadv/i.test(url)||(/mtop\.etao\.noah\.query/i.test(url)&&/tao_splash/i.test(url))){
if(body.data&&typeof body.data==="object"&&!Array.isArray(body.data)&&Object.keys(body.data).length){body.data={};changed=true}
}else if(/^https:\/\/poplayer\.template\.alibaba\.com\//i.test(url)){
[body.res,body.mainRes].forEach(function(h){if(!h||typeof h!=="object"||Array.isArray(h))return;["images","videos"].forEach(function(k){if(Array.isArray(h[k])&&h[k].length){h[k]=[];changed=true}})});
if(body.enable===true){body.enable=false;changed=true}
}else if(/mtop\.alibaba\.mobile\.elastic\.schedule/i.test(url)){
var s=body.data&&body.data.abilityContent&&body.data.abilityContent.preload&&body.data.abilityContent.preload.strategies;
if(Array.isArray(s)&&s.length){var f=s.filter(function(i){return !(i&&typeof i==="object"&&typeof i.type==="string"&&i.type.toLowerCase()==="pop")});if(f.length!==s.length){body.data.abilityContent.preload.strategies=f;changed=true}}
}
return $done(changed?{body:JSON.stringify(body)}:{});
})();