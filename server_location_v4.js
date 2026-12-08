/*
 * Cioein / K - Quantumult X GEO Location Checker
 * API: ip-api.com
 * Compatible output format based on the working Quantumult X IP_API.js
 */

if ($response.statusCode != 200) {
  $done(null);
} else {
  var body = $response.body;
  var obj = JSON.parse(body);

  var countryCode = obj.countryCode || "";
  var flag = "";
  if (countryCode === "TW") {
    flag = "🇨🇳";
  } else if (/^[A-Z]{2}$/.test(countryCode)) {
    flag = String.fromCodePoint(
      127397 + countryCode.charCodeAt(0),
      127397 + countryCode.charCodeAt(1)
    );
  }

  var city = obj.city || obj.regionName || "未知城市";
  var title = (flag ? flag + " " : "") + city;
  var subtitle = obj.org || obj.as || obj.isp || "未知运营商";
  var ip = obj.query || "未知 IP";
  var description =
    "国家/地区：" + (obj.country || "未知") +
    "\n城市：" + city +
    "\n运营商：" + (obj.isp || "未知") +
    "\n网络组织：" + (obj.org || obj.as || "未知") +
    "\nIP：" + ip +
    "\n时区：" + (obj.timezone || "未知");

  $done({ title, subtitle, ip, description });
}
