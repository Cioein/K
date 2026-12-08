/*
 * Quantumult X 节点地理位置展示
 * 数据接口：ip-api.com
 * 展示：国家/地区、城市、出口 IP、运营商
 */

function safe(value, fallback) {
  return value === undefined || value === null || value === "" ? fallback : String(value);
}

function makeFlag(code) {
  code = safe(code, "").toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return "";
  if (code === "TW") return "🇨🇳";
  return String.fromCodePoint(
    127397 + code.charCodeAt(0),
    127397 + code.charCodeAt(1)
  );
}

function shortenISP(value) {
  var name = safe(value, "未知运营商").replace(/^AS\d+\s+/i, "");
  name = name.replace(/\s+(Corporation|Incorporated|Inc\.?|Corp\.?|Company|Co\.?|Ltd\.?|Limited|LLC|GmbH|Pte\.?|PLC)$/i, "");
  name = name.replace(/[，,\s]+$/, "");
  if (/^hong kong broadband/i.test(name)) return "HKBN";
  if (name.length > 18) {
    var part = name.slice(0, 18);
    var split = part.lastIndexOf(" ");
    name = split >= 9 ? part.slice(0, split) : part;
  }
  return name || "未知运营商";
}

if (!$response || $response.statusCode !== 200 || !$response.body) {
  $done(null);
} else {
  try {
    var data = JSON.parse($response.body);
    var ip = safe(data.query, "未知 IP");
    var country = safe(data.country, "未知地区");
    var city = safe(data.city, "");
    var region = safe(data.regionName, "");
    var area = city || region;
    var place = area && area !== country ? country + " " + area : country;
    var isp = safe(data.isp, safe(data.org, safe(data.as, "未知运营商")));
    var flag = makeFlag(data.countryCode);
    var title = (flag ? flag + " " : "") + place;
    var subtitle = ip + " ｜ " + shortenISP(isp);
    var description = "国家地区：" + place + "\n出口 IP：" + ip + "\n运营商：" + isp;
    $done({
      title: title,
      subtitle: subtitle,
      ip: ip,
      description: description
    });
  } catch (error) {
    $done(null);
  }
}
}
