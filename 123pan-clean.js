(function(){
"use strict";
try{if(!$response||typeof $response.body!=="string")return $done({});var s=$response.body;if(s.length>6*1024*1024)return $done({});var before=s;
// Remove only clearly-labelled advertising containers; leave file identifiers, tokens and download logic intact.
s=s.replace(/<([a-z][a-z0-9]*)\b([^>]*(?:id|class)=["'][^"']*(?:advertisement|\bad[-_]?(?:box|banner|container|wrap|area)\b|popup-ad|ad-container)[^"']*["'][^>]*)>[\s\S]*?<\/\1>/gi,"");
s=s.replace(/<script\b[^>]*(?:src|id)=["'][^"']*(?:adservice|advertisement|adsystem)[^"']*["'][^>]*>[\s\S]*?<\/script>/gi,"");
$done(s!==before?{body:s}:{});}catch(e){$done({});}
})();