/*
 * Quantumult X Node Inspector
 * Trigger: event-interaction
 * Queries local public IP, selected proxy node endpoint, and proxy exit IP.
 * Does not change routing or proxy selection.
 */

const API = "https://ipwho.is/";
const TIMEOUT = 12000;

function fetchText(url, policy, headers) {
  return $task.fetch({
    url: url,
    method: "GET",
    headers: headers || {},
    opts: { policy: policy || "direct", timeout: TIMEOUT }
  }).then(function (r) {
    if (!r || r.statusCode < 200 || r.statusCode >= 300) {
      throw new Error("HTTP " + (r ? r.statusCode : "no response"));
    }
    return JSON.parse(r.body);
  });
}

function ipData(ip) {
  return fetchText(API + encodeURIComponent(ip), "direct");
}

function countryFlag(code) {
  if (!code || code.length !== 2) return "";
  return String.fromCodePoint(
    127397 + code.toUpperCase().charCodeAt(0),
    127397 + code.toUpperCase().charCodeAt(1)
  );
}

function validIP(s) {
  return /^(?:\d{1,3}\.){3}\d{1,3}$/.test(s || "");
}

function hostFromDescription(desc) {
  if (!desc) return "";
  var m = desc.match(/^[^=]+=([^:,\s]+)(?::\d+)?/);
  return m ? m[1].replace(/^\[|\]$/g, "") : "";
}

function resolveHost(host) {
  if (!host) return Promise.resolve("");
  if (validIP(host)) return Promise.resolve(host);
  return fetchText(
    "https://dns.google/resolve?name=" + encodeURIComponent(host) + "&type=A",
    "direct"
  ).then(function (d) {
    if (d && d.Answer) {
      for (var i = 0; i < d.Answer.length; i++) {
        if (d.Answer[i].type === 1 && validIP(d.Answer[i].data)) {
          return d.Answer[i].data;
        }
      }
    }
    return host;
  }).catch(function () { return host; });
}

function getNode() {
  return $configuration.sendMessage({ action: "get_policy_state" }).then(function (r) {
    var states = (r && r.ret) || {};
    var chain = states.proxy;
    if (!chain || !chain.length) {
      var keys = Object.keys(states);
      for (var i = 0; i < keys.length; i++) {
        var candidate = states[keys[i]];
        if (candidate && candidate.length) {
          var leaf = candidate[candidate.length - 1];
          if (leaf && leaf !== "direct" && leaf !== "DIRECT" && leaf !== "reject" && leaf !== "REJECT") {
            chain = candidate;
            break;
          }
        }
      }
    }
    if (!chain || !chain.length) throw new Error("无法读取当前代理策略");
    var tag = chain[chain.length - 1];
    if (!tag || /^(direct|reject)$/i.test(tag)) throw new Error("当前代理策略没有选中代理节点");
    return $configuration.sendMessage({
      action: "get_server_description",
      content: tag
    }).then(function (d) {
      var desc = d && d.ret && d.ret[tag] ? d.ret[tag] : "";
      return { tag: tag, desc: desc, host: hostFromDescription(desc) };
    });
  });
}

function fmt(data) {
  if (!data || data.success === false || !data.ip) return "查询失败";
  var flag = countryFlag(data.country_code);
  var place = [data.region, data.city].filter(Boolean).join(" ");
  var asn = data.connection && data.connection.asn ? "AS" + data.connection.asn : "";
  var isp = data.connection && (data.connection.org || data.connection.isp) || "未知";
  var lines = [];
  lines.push("IP: " + data.ip);
  lines.push("位置: " + flag + " " + [data.country, place].filter(Boolean).join(" "));
  lines.push("运营商: " + isp + (asn ? " (" + asn + ")" : ""));
  var sec = data.security || {};
  var attrs = [];
  if (sec.hosting) attrs.push("机房/Hosting");
  if (sec.vpn) attrs.push("VPN");
  if (sec.proxy) attrs.push("Proxy");
  if (sec.tor) attrs.push("Tor");
  lines.push("IP属性: " + (attrs.length ? attrs.join(" / ") : "未检测到明显标记"));
  return lines.join("\n");
}

function run() {
  var localP = fetchText(API, "direct").catch(function (e) { return { error: String(e) }; });

  getNode().then(function (node) {
    var exitP = fetchText(API, node.tag).catch(function (e) { return { error: String(e) }; });
    var entryP = resolveHost(node.host).then(function (ip) {
      if (!ip) return { error: "节点配置未能识别入口地址" };
      return ipData(ip).catch(function (e) { return { error: String(e), ip: ip }; });
    });

    return Promise.all([localP, entryP, exitP]).then(function (items) {
      var local = items[0], entry = items[1], exit = items[2];
      var title = (exit && exit.country ? countryFlag(exit.country_code) + " " + exit.country : "节点信息");
      var body = "当前节点: " + node.tag + "\n\n";
      body += "【本地 IP】\n" + (local && local.ip ? fmt(local) : "查询失败") + "\n\n";
      body += "【入口 IP】\n" + (entry && entry.ip && entry.success !== false ? fmt(entry) : (entry && entry.ip ? "IP: " + entry.ip + "\n归属地查询失败" : "无法识别入口地址")) + "\n\n";
      body += "【落地 IP】\n" + (exit && exit.ip ? fmt(exit) : "查询失败（请确认节点可用）") + "\n\n";
      body += "【风险提示】\n此脚本只显示 IP 类型标记，不提供虚构的数值风险评分。";
      $notify(title, "Quantumult X 节点查询", body);
      $done();
    });
  }).catch(function (e) {
    Promise.resolve(localP).then(function (local) {
      var body = "【本地 IP】\n" + (local && local.ip ? fmt(local) : "查询失败");
      body += "\n\n节点信息获取失败: " + String(e);
      body += "\n请确认 QX 隧道正在运行，且当前已选择代理节点。";
      $notify("节点信息查询", "Quantumult X", body);
      $done();
    });
  });
}

run();
