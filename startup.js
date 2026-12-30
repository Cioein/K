(function () {
  "use strict";
  const url = ($request && $request.url) || "";
  const body = $response && $response.body;
  if (typeof body !== "string") return $done({});
  if (/^https?:\/\/api\.369cx\.cn\/v\d+\/Splash\/GetSplashAd(?:[?#]|$)/i.test(url)) {
    return $done({ body: "{}" });
  }
  if (/\/amdc\/mobileDispatch(?:\?|$)/i.test(url)) {
    const headers = ($request && $request.headers) || {};
    const ua = headers["User-Agent"] || headers["user-agent"] || "";
    const sharedStartupUA = /(AMap|Cainiao|%E9%97%B2%E9%B1%BC|%E9%A3%9E%E7%8C%AA%E6%97%85%E8%A1%8C|%E5%96%B5%E8%A1%97|%E5%A4%A9%E7%8C%AB|Alibaba|MovieApp|Hema4iPhone|Moon|DMPortal)/i;
    return sharedStartupUA.test(ua) ? $done({ body: "dreamstart" }) : $done({});
  }
  return $done({});
})();