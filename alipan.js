(function () {
  const url = ($request && $request.url) || "";
  const raw = $response && $response.body;
  if (!url || typeof raw !== "string" || raw.length > 8 * 1024 * 1024) return $done({});
  let obj;
  try { obj = JSON.parse(raw); } catch (_) { return $done({}); }
  let changed = false;
  const result = obj && obj.result;

  if (/\/v1\/users\/onboard_list/.test(url) && Array.isArray(result)) {
    const blocked = new Set([
      "backup_list_under_mydevice_banner",
      "backup_top_banner",
      "home_bulletin_board",
      "home_top_banner",
      "resource_top_banner",
      "video_top_banner"
    ]);
    const filtered = result.filter(item => !(item && blocked.has(item.anchor)));
    if (filtered.length !== result.length) { obj.result = filtered; changed = true; }
  } else if (/\/v2\/users\/home\/news/.test(url) && Array.isArray(result)) {
    const filtered = result.filter(item => !(item && item.code && String(item.code).includes("productUpdate")));
    if (filtered.length !== result.length) { obj.result = filtered; changed = true; }
  } else if (/\/v[12]\/users?\/home\/widgets/.test(url)) {
    for (const key of ["banners", "introduceAlipan"]) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) { delete obj[key]; changed = true; }
    }
  }
  return changed ? $done({ body: JSON.stringify(obj) }) : $done({});
})();
