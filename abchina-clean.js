(function(){
"use strict";
try{if(!$response||!$response.headers)return $done({});var h=$response.headers,n={},changed=false;Object.keys(h).forEach(function(k){if(/^(x-)?(ad|ads|advert|advertising|tracking|tracker)[-_]/i.test(k)){changed=true;return;}n[k]=h[k];});$done(changed?{headers:n}:{});}catch(e){$done({});}
})();