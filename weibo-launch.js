// 微博国区开屏广告过滤
function modify(url, body) {
  if (url.includes("/interface/sdk/sdkad.php")) {
    const match = body.match(/\{.*\}/s);
    if (!match) return body;
    const data = JSON.parse(match[0]);
    if (Array.isArray(data.ads)) data.ads = [];
    if (data.show_push_splash_ad !== undefined) data.show_push_splash_ad = false;
    if (data.background_delay_display_time !== undefined) data.background_delay_display_time = 86400000;
    return JSON.stringify(data) + "OK";
  }
  if (url.includes("/wbapplua/wbpullad.lua")) {
    const data = JSON.parse(body);
    if (data.cached_ad && Array.isArray(data.cached_ad.ads)) data.cached_ad.ads = [];
    return JSON.stringify(data);
  }
  return body;
}
try {
  $done({ body: modify($request.url, $response.body) });
} catch (e) {
  $done({ body: $response.body });
}
