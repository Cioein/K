/*
 * Cioein / K - Quantumult X GEO Location Checker
 * Based on the documented QX geo_location_checker return structure.
 * Displays country/city, IP, ISP and details.
 */

function safe(v, fallback) {
  return (v === undefined || v === null || v === "") ? fallback : String(v);
}

function getFlag(code) {
  code = safe(code, "").toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return "";
  if (code === "TW") return "🇹🇼";
  return String.fromCharCode(
    127397 + code.charCodeAt(0),
    127397 + code.charCodeAt(1)
  );
}

if (!$response || $response.statusCode !== 200 || !$response.body) {
  $done(null);
} else {
  try {
    var obj = JSON.parse($response.body);
    var ip = safe(obj.query, "IP 未知");
    var country = safe(obj.country, "未知地区");
    var city = safe(obj.city, "");
    var region = safe(obj.regionName, "");
    var isp = safe(obj.isp, safe(obj.org, "未知运营商"));
    var org = safe(obj.org, isp);
    var timezone = safe(obj.timezone, "未知");

    var area = city || region;
    var title = (getFlag(obj.countryCode) ? getFlag(obj.countryCode) + " " : "") +
      country + (area ? " " + area : "");

    // Put the IP in subtitle as well as the dedicated ip field,
    // so it remains visible in QX layouts that do not surface the ip row.
    var subtitle = ip + " | " + isp;

    var description =
      "出口 IP：" + ip +
      "\n国家/地区：" + country +
      "\n城市：" + (city || "未知") +
      "\n地区：" + (region || "未知") +
      "\n运营商：" + isp +
      "\n网络组织：" + org +
      "\n时区：" + timezone;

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
