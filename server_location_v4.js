/*
 * Cioein / K - Quantumult X GEO Location Checker
 * API: ip-api.com
 * Output structure verified against the working Quantumult X IP_API.js
 */

try {
  if (!$response || $response.statusCode != 200 || !$response.body) {
    $done(null);
  } else {
  var obj = JSON.parse($response.body);

  var city = obj.city || "未知城市";
  var isp = obj.org || obj.as || "未知运营商";
  var ip = obj.query || "";

  var flags = {
    CN: "🇨🇳", HK: "🇭🇰", MO: "🇲🇴", TW: "🇨🇳",
    US: "🇺🇸", SG: "🇸🇬", JP: "🇯🇵", KR: "🇰🇷",
    GB: "🇬🇧", DE: "🇩🇪", FR: "🇫🇷", NL: "🇳🇱",
    CA: "🇨🇦", AU: "🇦🇺", IN: "🇮🇳", RU: "🇷🇺",
    TH: "🇹🇭", MY: "🇲🇾", ID: "🇮🇩", VN: "🇻🇳",
    PH: "🇵🇭", TR: "🇹🇷", AE: "🇦🇪", CH: "🇨🇭",
    IT: "🇮🇹", ES: "🇪🇸", SE: "🇸🇪", NO: "🇳🇴",
    FI: "🇫🇮", NZ: "🇳🇿", BR: "🇧🇷", MX: "🇲🇽"
  };

  var flag = flags[obj.countryCode] || "";
  var title = (flag ? flag + " " : "") + city;
  var subtitle = isp;
  var description =
    "服务商:" + (obj.isp || isp) +
    "\n地区:" + (obj.regionName || city) +
    "\nIP:" + ip +
    "\n时区:" + (obj.timezone || "");

  $done({ title: title, subtitle: subtitle, ip: ip, description: description });
}

} catch (error) {
  $done(null);
}
