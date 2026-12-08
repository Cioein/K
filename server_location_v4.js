/*
 * Cioein / K - Quantumult X GEO Location Checker
 * API: ip-api.com
 * Output fields: title, subtitle, ip, description
 */

if (!$response || $response.statusCode != 200 || !$response.body) {
  $done(null);
} else {
  try {
    var obj = JSON.parse($response.body);
    var ip = obj.query || "未知IP";
    var isp = obj.isp || obj.org || obj.as || "未知服务商";

    if (isp === obj.as) {
      isp = isp.replace(/^AS\\d+\\s+/i, "");
    }

    var short = isp;
    var suffix = /[,\\s]+(Corporation|Incorporated|Inc\\.?|Corp\\.?|Company|Co\\.?|Ltd\\.?|Limited|LLC|L\\.L\\.C\\.|GmbH|B\\.V\\.|Pte\\.?|S\\.A\\.?|AG|PLC|Holdings?|Group|International|Technologies|Technology|Telecommunications?|Networks?|Communications?)\\.?$/i;

    while (suffix.test(short)) {
      short = short.replace(suffix, "");
    }

    short = short.replace(/[,\\s]+$/, "") || isp;
    if (/^hong kong broadband/i.test(short)) short = "HKBN";

    if (short.length > 16) {
      var cut = short.slice(0, 16);
      var sp = cut.lastIndexOf(" ");
      short = sp >= 8 ? cut.slice(0, sp) : cut;
    }

    var flag = "";
    var code = (obj.countryCode || "").toUpperCase();

    if (code === "TW") {
      flag = "🇨🇳";
    } else if (/^[A-Z]{2}$/.test(code)) {
      flag = String.fromCodePoint(
        127397 + code.charCodeAt(0),
        127397 + code.charCodeAt(1)
      );
    }

    var country = obj.country || "未知地区";
    var city = obj.city || "";

    if (/^[a-zA-Z\\s.\\-]+$/.test(city)) {
      city = obj.regionName || "";
    }

    var place = city && city !== country ? country + " " + city : country;
    var title = (flag ? flag + " " : "") + place;
    var subtitle = ip + "｜" + short;
    var description =
      "国家地区：" + place +
      "\\nIP：" + ip +
      "\\n服务商：" + isp;

    $done({
      title: title,
      subtitle: subtitle,
      ip: ip,
      description: description
    });
  } catch (e) {
    $done(null);
  }
}
