// Adapted from ZenmoFeiShi/Qx yt-sub-clean.js for Quantumult X
var headers = Object.assign({}, $request.headers);
delete headers['Cookie'];
delete headers['cookie'];
$done({ headers: headers });
