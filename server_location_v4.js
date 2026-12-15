// Quantumult X IPv4 node information checker
// Uses $task.fetch() for direct/local and proxy-exit lookups.
// Entry/server ingress IP and third-party numeric risk scores are not fabricated.

const FLAGS = {
  CN: "🇨🇳", HK: "🇭🇰", MO: "🇲🇴", TW: "🇹🇼",
  US: "🇺🇸", SG: "🇸🇬", JP: "🇯🇵", KR: "🇰🇷",
  GB: "🇬🇧", DE: "🇩🇪", FR: "🇫🇷", NL: "🇳🇱",
  CA: "🇨🇦", AU: "🇦🇺", IN: "🇮🇳", RU: "🇷🇺",
  TH: "🇹🇭", MY: "🇲🇾", ID: "🇮🇩", VN: "🇻🇳",
  PH: "🇵🇭", TR: "🇹🇷", AE: "🇦🇪", CH: "🇨🇭",
  IT: "🇮🇹", ES: "🇪🇸", SE: "🇸🇪", NO: "🇳🇴",
  FI: "🇫🇮", NZ: "🇳🇿", BR: "🇧🇷", MX: "🇲🇽"
};

const FIELDS = "status,message,query,country,countryCode,regionName,city,isp,org,as,timezone,mobile,proxy,hosting";
const API = "http://ip-api.com/json/";

function parseBody(body) {
  try {
    const value = JSON.parse(body || "{}");
    return value && value.status === "success" ? value : null;
  } catch (_) {
    return null;
  }
}

function requestIp(ip, direct) {
  const target = API + (ip ? encodeURIComponent(ip) : "") +
    "?lang=zh-CN&fields=" + FIELDS;
  const request = { url: target, method: "GET" };
  if (direct) request.opts = { policy: "direct" };

  return $task.fetch(request).then(
    response => {
      if (!response || response.statusCode !== 200) return null;
      return parseBody(response.body);
    },
    () => null
  );
}

function location(data) {
  if (!data) return "未获取";
  const parts = [];
  if (data.country) parts.push(data.country);
  if (data.regionName) parts.push(data.regionName);
  if (data.city && data.city !== data.regionName) parts.push(data.city);
  return parts.join(" ") || "未知地区";
}

function flag(data) {
  return data && data.countryCode ? (FLAGS[data.countryCode] || "") : "";
}

function provider(data) {
  return data ? (data.org || data.isp || data.as || "未知") : "未获取";
}

function ip(data) {
  return data && data.query ? data.query : "未获取";
}

function ipType(data) {
  if (!data) return "未获取";
  const labels = [];
  if (data.hosting === true) labels.push("机房/数据中心");
  if (data.proxy === true) labels.push("代理/VPN/Tor 标记");
  if (data.mobile === true) labels.push("移动网络");
  if (!labels.length) {
    if (data.hosting === false && data.proxy === false && data.mobile === false) {
      return "未发现机房/代理/移动标记（不能据此认定为住宅 IP）";
    }
    return "未能确定";
  }
  return labels.join("、");
}

function render(local, exit) {
  const exitFlag = flag(exit);
  const city = exit ? (exit.city || exit.regionName || exit.country || "未知地区") : "节点信息未获取";
  const title = (exitFlag ? exitFlag + " " : "") + city;
  const subtitle = exit ? provider(exit) + " · " + ip(exit) : "出口 IP 未获取";

  const description = [
    "🟦 本地 IP：",
    "IP：" + ip(local),
    "位置：" + location(local),
    "运营商：" + provider(local),
    "",
    "🟦 入口 IP：",
    "未获取（QX 脚本无法直接读取代理服务器入口地址）",
    "",
    "🟦 落地 IP（代理出口）：",
    "IP：" + ip(exit),
    "位置：" + (flag(exit) ? flag(exit) + " " : "") + location(exit),
    "运营商：" + provider(exit),
    "ASN：" + (exit && exit.as ? exit.as : "未获取"),
    "",
    "🟦 IP 属性：",
    "本地：" + ipType(local),
    "落地：" + ipType(exit),
    "",
    "🟦 风险评分：",
    "IP2Location：未获取（未接入评分 API）",
    "Scamalytics：未获取（未接入评分 API）",
    "",
    "说明：未获取不代表安全或住宅 IP；数据来自免费 IP 查询接口。"
  ].join("\n");

  $done({
    title: title,
    subtitle: subtitle,
    ip: ip(exit),
    description: description
  });
}

const original = parseBody($response && $response.body);
const exitIp = original && original.query ? original.query : "";

const localPromise = requestIp("", true);
const exitPromise = exitIp ? requestIp(exitIp, false) : Promise.resolve(original);

Promise.all([localPromise, exitPromise]).then(
  results => render(results[0], results[1] || original),
  () => render(null, original)
);
