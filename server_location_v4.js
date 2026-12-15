// Quantumult X IPv4 GEO checker
// ES5-compatible version. Detailed fields are shown in the node GEO result.

var FLAGS = {
  CN: "🇨🇳", HK: "🇭🇰", MO: "🇲🇴", TW: "🇹🇼",
  US: "🇺🇸", SG: "🇸🇬", JP: "🇯🇵", KR: "🇰🇷",
  GB: "🇬🇧", DE: "🇩🇪", FR: "🇫🇷", NL: "🇳🇱",
  CA: "🇨🇦", AU: "🇦🇺", IN: "🇮🇳", RU: "🇷🇺",
  TH: "🇹🇭", MY: "🇲🇾", ID: "🇮🇩", VN: "🇻🇳",
  PH: "🇵🇭", TR: "🇹🇷", AE: "🇦🇪", CH: "🇨🇭",
  IT: "🇮🇹", ES: "🇪🇸", SE: "🇸🇪", NO: "🇳🇴",
  FI: "🇫🇮", NZ: "🇳🇿", BR: "🇧🇷", MX: "🇲🇽"
};

var FIELDS = "status,message,query,country,countryCode,regionName,city,isp,org,as,timezone,mobile,proxy,hosting";
var API = "http://ip-api.com/json/";

function parseData(body) {
  try {
    var data = JSON.parse(body || "{}");
    if (data && data.status === "success") return data;
  } catch (e) {}
  return null;
}

function getFlag(data) {
  if (data && data.countryCode && FLAGS[data.countryCode]) return FLAGS[data.countryCode];
  return "";
}

function getIP(data) {
  return data && data.query ? data.query : "未获取";
}

function getLocation(data) {
  if (!data) return "未获取";
  var parts = [];
  if (data.country) parts.push(data.country);
  if (data.regionName) parts.push(data.regionName);
  if (data.city && data.city !== data.regionName) parts.push(data.city);
  return parts.length ? parts.join(" ") : "未知地区";
}

function getProvider(data) {
  if (!data) return "未获取";
  return data.org || data.isp || data.as || "未知";
}

function getType(data) {
  if (!data) return "未获取";
  var labels = [];
  if (data.hosting === true) labels.push("机房/数据中心");
  if (data.proxy === true) labels.push("代理/VPN/Tor 标记");
  if (data.mobile === true) labels.push("移动网络");
  if (labels.length) return labels.join("、");
  if (data.hosting === false && data.proxy === false && data.mobile === false) {
    return "未发现相关标记（不代表一定是住宅 IP）";
  }
  return "未能确定";
}

function finish(local, exit) {
  var flag = getFlag(exit);
  var city = exit ? (exit.city || exit.regionName || exit.country || "未知地区") : "节点信息未获取";
  var title = (flag ? flag + " " : "") + city;
  var subtitle = exit ? getProvider(exit) + " · " + getIP(exit) : "出口 IP 未获取";

  var description = [
    "【本地 IP】",
    "IP：" + getIP(local),
    "位置：" + getLocation(local),
    "运营商：" + getProvider(local),
    "",
    "【入口 IP】",
    "未获取：Quantumult X GEO 脚本无法直接读取代理服务器入口地址",
    "",
    "【落地 IP / 代理出口】",
    "IP：" + getIP(exit),
    "位置：" + (flag ? flag + " " : "") + getLocation(exit),
    "运营商：" + getProvider(exit),
    "ASN：" + (exit && exit.as ? exit.as : "未获取"),
    "时区：" + (exit && exit.timezone ? exit.timezone : "未获取"),
    "",
    "【IP 属性】",
    "本地：" + getType(local),
    "落地：" + getType(exit),
    "",
    "【风险检测】",
    "IP2Location：未接入 API，暂无评分",
    "Scamalytics：未接入 API，暂无评分",
    "",
    "说明：未发现代理标记不等于住宅 IP；入口 IP 和风险评分不会用推测值填充。"
  ].join("\n");

  $done({
    title: title,
    subtitle: subtitle,
    ip: getIP(exit),
    description: description
  });
}

var exitData = parseData($response && $response.body);
var localURL = API + "?lang=zh-CN&fields=" + FIELDS;

if (typeof $task !== "undefined" && $task.fetch) {
  $task.fetch({
    url: localURL,
    method: "GET",
    opts: { policy: "direct" }
  }).then(function (response) {
    var localData = null;
    if (response && response.statusCode === 200) {
      localData = parseData(response.body);
    }
    finish(localData, exitData);
  }, function () {
    finish(null, exitData);
  });
} else {
  finish(null, exitData);
}
