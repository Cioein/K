(function () {
  "use strict";
  function decodeBase64Utf8(input) {
    var alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    var clean=String(input||"").replace(/[^A-Za-z0-9+/_=-]/g,"").replace(/-/g,"+").replace(/_/g,"/");
    var bytes=[],buffer=0,bits=0;
    for(var i=0;i<clean.length;i++){
      var c=clean.charAt(i); if(c==="=")break;
      var v=alphabet.indexOf(c); if(v<0)continue;
      buffer=(buffer<<6)|v; bits+=6;
      if(bits>=8){bits-=8;bytes.push((buffer>>bits)&255);}
    }
    var encoded="";
    for(var j=0;j<bytes.length;j++)encoded+="%"+("0"+bytes[j].toString(16)).slice(-2);
    try{return decodeURIComponent(encoded);}catch(e){return "";}
  }
  try {
    var body=$response&&$response.body;
    if(typeof body!=="string"||!body)return $done({});
    var match=/var\s+cgiData\s*=\s*([\s\S]*?);\s*<\/script>/i.exec(body);
    if(!match)return $done({});
    var data;
    try{data=JSON.parse(match[1]);}catch(_){data=JSON.parse(match[1].replace(/\\/g,""));}
    var buttons=data&&data.btns;
    if(!Array.isArray(buttons)||!buttons.length||!buttons[0]||typeof buttons[0].url!=="string")return $done({});
    var encoded=/[?&]url=([A-Za-z0-9+/_=-]+)/.exec(buttons[0].url);
    if(!encoded)return $done({});
    var target=decodeBase64Utf8(encoded[1]);
    if(!/^https?:\/\//i.test(target))return $done({});
    var host=(/^https?:\/\/([^/]+)/i.exec(target)||[])[1]||"";
    if(!host||/^(weixin110\.qq\.com|security\.wechat\.com)$/i.test(host))return $done({});
    if(typeof $notify==="function")$notify("微信链接", "已提取原始链接", target, {"open-url":target});
    return $done({});
  } catch(e) { return $done({}); }
})();