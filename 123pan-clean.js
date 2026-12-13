(function () {
  "use strict";
  var BLOCK_TAGS=["div","section","aside","article","iframe","ins","script"];
  function hasAdMarker(openTag,tagName){
    if(tagName==="script"){
      var src=(openTag.match(/\bsrc\s*=\s*["']([^"']+)["']/i)||[])[1]||"";
      if(/(adsbygoogle|googlesyndication|doubleclick|adservice|adnxs|adform|advertising|\/ads?\/)/i.test(src))return true;
    }
    if(/\bdata-ad(?:-|\s|=)/i.test(openTag)||/\bdata-ad-slot\s*=/i.test(openTag))return true;
    var attrs=[openTag.match(/\bid\s*=\s*["']([^"']+)["']/i),openTag.match(/\bclass\s*=\s*["']([^"']+)["']/i)];
    for(var i=0;i<attrs.length;i++){
      var value=attrs[i]&&attrs[i][1]||"";
      if(/(^|[\s_-])(ad|ads|advert|advertisement|sponsored|sponsor|adcontainer|ad-container|adbanner|ad-banner)([\s_-]|$)/i.test(value))return true;
    }
    return false;
  }
  function removeBalanced(html,start,tag,openEnd){
    var token=new RegExp("<\\/?"+tag+"\\b[^>]*>","ig");
    token.lastIndex=openEnd;
    var depth=1,match;
    while((match=token.exec(html))!==null){
      if(/^<\//.test(match[0]))depth--;
      else if(!/\/\s*>$/.test(match[0]))depth++;
      if(depth===0)return html.slice(0,start)+html.slice(token.lastIndex);
    }
    return null;
  }
  try{
    var raw=$response&&$response.body;
    if(typeof raw!=="string"||!raw||raw.length>6*1024*1024)return $done({});
    var html=raw,changed=false,openTag=/<([a-z][a-z0-9]*)\b[^>]*>/ig,match;
    while((match=openTag.exec(html))!==null){
      var tag=match[1].toLowerCase();
      if(BLOCK_TAGS.indexOf(tag)===-1||!hasAdMarker(match[0],tag))continue;
      var start=match.index,end=openTag.lastIndex;
      var cleaned=removeBalanced(html,start,tag,end);
      if(cleaned===null)return $done({});
      html=cleaned;
      openTag.lastIndex=start;
      changed=true;
    }
    return changed?$done({body:html}):$done({});
  }catch(e){return $done({});}
})();