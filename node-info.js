/*
 * Quantumult X Node Info
 * event-interaction script
 * Uses QX UI interaction result format (title + htmlMessage).
 */

const API = "https://ipwho.is/";
const TIMEOUT = 10000;

function request(url, policy) {
  const req = {
    url: url,
    method: "GET",
    opts: { policy: policy, timeout: TIMEOUT }
  };
  return $task.fetch(req).then(function (res) {
    if (!res || res.statusCode < 200 || res.statusCode >= 300) {
      throw new Error("HTTP " + (res ? res.statusCode : "no response"));
    }
    const data = JSON.parse(res.body);
    if (!data || data.success === false || !data.ip) throw new Error("IP API returned no IP");
    return data;
  });
}

function esc(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function info(d) {
  const conn = d.connection || {};
  const sec = d.security || {};
  const place = [d.country, d.region, d.city].filter(Boolean).join(" ");
  const isp = conn.org || conn.isp || "未知";
  const asn = conn.asn ? "AS" + conn.asn : "";
  const attrs = [];
  if (sec.hosting) attrs.push("机房 / Hosting");
  if (sec.vpn) attrs.push("VPN");
  if (sec.proxy) attrs.push("Proxy");
  if (sec.tor) attrs.push("Tor");
  return "<b>IP：</b>" + esc(d.ip) +
    "<br><b>位置：</b>" + esc(place || "未知") +
    "<br><b>运营商：</b>" + esc(isp) +
    (asn ? " (" + esc(asn) + ")" : "") +
    "<br><b>IP 属性：</b>" + esc(attrs.length ? attrs.join("、") : "未检测到明显标记");
}

function selectedNode() {
  return $configuration.sendMessage({ action: "get_policy_state" }).then(function (r) {
    const states = (r && r.ret) || {};
    let chain = states.proxy;
    if (!chain || !chain.length) {
      const names = Object.keys(states);
      for (let i = 0; i < names.length; i++) {
        const v = states[names[i]];
        if (v && v.length) {
          const leaf = v[v.length - 1];
          if (leaf && !/^(direct|reject)$/i.test(leaf)) {
            chain = v;
            break;
          }
        }
      }
    }
    if (!chain || !chain.length) return null;
    const tag = chain[chain.length - 1];
    if (!tag || /^(direct|reject)$/i.test(tag)) return null;
    return $configuration.sendMessage({ action: "get_server_description", content: tag })
      .then(function (d) {
        const desc = d && d.ret && d.ret[tag] ? d.ret[tag] : "";
        const m = desc.match(/^[^=]+=([^:,\s]+)(?::\d+)?/);
        return { tag: tag, host: m ? m[1].replace(/^\[|\]$/g, "") : "" };
      }).catch(function () { return { tag: tag, host: "" }; });
  }).catch(function () { return null; });
}

function lookupHost(host) {
  if (!host) return Promise.resolve(null);
  if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(host)) return request(API + host, "direct");
  return $task.fetch({
    url: "https://dns.google/resolve?name=" + encodeURIComponent(host) + "&type=A",
    method: "GET",
    opts: { policy: "direct", timeout: TIMEOUT }
  }).then(function (r) {
    const j = JSON.parse(r.body);
    const a = (j.Answer || []).filter(function (x) { return x.type === 1; })[0];
    return a ? request(API + a.data, "direct") : null;
  }).catch(function () { return null; });
}

function finish(title, html) {
  $done({ title: title, htmlMessage: html });
}

Promise.all([
  request(API, "direct").catch(function (e) { return { error: String(e) }; }),
  selectedNode()
]).then(function (v) {
  const local = v[0];
  const node = v[1];
  const nodePolicy = ($environment && $environment.params) ? $environment.params : "";
  if (!nodePolicy) {
    const html = "<h3>节点信息查询</h3><p>无法读取当前交互节点的策略名称。</p>" +
      "<p>请在 QX 首页长按已选中的节点，再选择本脚本。</p>" +
      "<hr><b>本地 IP</b><br>" + (local && local.ip ? info(local) : esc(local.error || "查询失败"));
    finish("节点信息查询", html);
    return;
  }
  Promise.all([
    request(API, nodePolicy).catch(function (e) { return { error: String(e) }; }),
    node && node.host ? lookupHost(node.host) : Promise.resolve(null)
  ]).then(function (results) {
    const exit = results[0];
    const entry = results[1];
    let html = "<h3>🌐 节点信息查询</h3>";
    html += "<p><b>当前策略 / 节点：</b>" + esc(nodePolicy) + "</p><hr>";
    html += "<p><b>🟦 本地 IP（直连）</b><br>" + (local && local.ip ? info(local) : esc(local.error || "查询失败")) + "</p><hr>";
    html += "<p><b>🟦 入口 IP（节点服务器解析）</b><br>" +
      (entry && entry.ip ? info(entry) : (node && node.host ? "无法查询入口 IP：" + esc(node.host) : "当前交互未能识别节点服务器地址")) + "</p><hr>";
    html += "<p><b>🟦 落地 IP（经当前节点）</b><br>" +
      (exit && exit.ip ? info(exit) : esc(exit.error || "查询失败，请检查当前节点连通性")) + "</p>";
    html += "<hr><small>IP 风险/机房标记取决于查询数据库；入口地址是节点域名的 DNS 解析结果，不一定等于真实物理入口。</small>";
    finish("节点信息查询", html);
  });
}).catch(function (e) {
  finish("节点信息查询", "<h3>查询失败</h3><p>" + esc(String(e)) + "</p>");
});
