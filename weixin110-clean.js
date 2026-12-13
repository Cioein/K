(function(){
"use strict";
/* The response schema varies by WeChat region and account state. Preserve unknown payloads exactly. */
try{if(!$response||typeof $response.body!=="string"||$response.body.length>1024*1024)return $done({});JSON.parse($response.body);$done({});}catch(e){$done({});}
})();