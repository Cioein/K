// 微博国区广告过滤：仅移除响应数据中明确标记为广告的项目，尽量保留正常模块
const url = $request.url;
const body = $response.body;

function isAd(item) {
  if (!item || typeof item !== "object") return false;
  const data = item.data && typeof item.data === "object" ? item.data : {};
  const values = [item, data];
  return values.some(v =>
    v.is_ad === 1 || v.is_ad === true ||
    v.ad_state === 1 || v.ad_state === true ||
    v.mblogtypename === "广告" ||
    v.adType === "广告" ||
    !!v.commentAdType ||
    v.content_auth_info?.content_auth_title === "广告" ||
    v.promotion != null ||
    (typeof v.itemid === "string" && v.itemid.includes("is_ad_pos")) ||
    v.type === "ad"
  );
}

function clean(node) {
  if (Array.isArray(node)) {
    for (let i = node.length - 1; i >= 0; i--) {
      if (isAd(node[i])) node.splice(i, 1);
      else clean(node[i]);
    }
    return;
  }
  if (node && typeof node === "object") {
    for (const key of Object.keys(node)) clean(node[key]);
  }
}

try {
  const data = JSON.parse(body);
  clean(data);
  $done({ body: JSON.stringify(data) });
} catch (e) {
  // 接口结构变化或非 JSON 响应时原样返回，避免影响微博加载
  $done({ body });
}
