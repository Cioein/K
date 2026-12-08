/*
 * Cioein / K — Quantumult X GEO Location Checker
 * API: ip-api.com
 * Display: country/city, exit IP, ISP, ASN and timezone
 */

function value(v, fallback) {
  return v === undefined || v === null || v === "" ? fallback : String(v);
}

function flag(code) {
  code = value(code, "").toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return "";
  return String.fromCodePoint(127397 + code.charCodeAt(0), 127397 + code.charCodeAt(1));
}

function cleanName(v) {
  return value(v, "").replace(/^AS\d+\s+/i, "").replace(/\s+/g, " ").trim();
}

function clip(v, max) {
  v = value(v, "");
  return v.length > max ? v.slice(0, max - 1) + "…" : v;
}

if (!$response || $response.statusCode !== 200 || !$response.body) {
  $done(null);
} else {
  try {
    var d = JSON.parse($response.body);

    if (d.status && d.status !== "success") {
      $done(null);
    } else {
      var ip = value(d.query, "IP 未知");
      var country = value(d.country, "未知地区");
      var region = value(d.regionName, "");
      var city = value(d.city, "");
      var area = city && region && city !== region ? city + " · " + region : (city || region);
      var location = area ? country + " · " + area : country;
      var emoji = flag(d.countryCode);
      var title = (emoji ? emoji + " " : "") + location;

      var isp = cleanName(d.isp) || cleanName(d.org) || "运营商未知";
      var asnMatch = value(d.as, "").match(/AS\d+/i);
      var asn = asnMatch ? asnMatch[0].toUpperCase() : "";
      var timezone = value(d.timezone, "");

      // Keep the node panel compact while prioritizing the actual exit IP.
      var details = [ip, clip(isp, 22), asn, timezone].filter(function(x) {
        return x && x !== "运营商未知";
      });
      var subtitle = details.join("  |  ");

      $done({
        title: clip(title, 48),
        subtitle: clip(subtitle, 110)
      });
    }
  } catch (e) {
    $done(null);
  }
}
