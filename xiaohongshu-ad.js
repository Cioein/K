(() => {
  const bodyText = $response && $response.body;
  const requestUrl = $request && $request.url;
  const MAX_BODY = 8 * 1024 * 1024;

  const done = body => $done(body || {});

  if (typeof bodyText !== "string" || !bodyText || bodyText.length > MAX_BODY ||
      typeof requestUrl !== "string" ||
      !/^https?:\/\/rec\.xiaohongshu\.com\/api\/sns\/v6\/homefeed(?:\?|$)/i.test(requestUrl)) {
    done({});
    return;
  }

  try {
    const root = JSON.parse(bodyText);
    if (!root || typeof root !== "object" || Array.isArray(root) ||
        !Array.isArray(root.data)) {
      done({});
      return;
    }

    const hasValue = value =>
      value !== undefined && value !== null && value !== "" &&
      value !== 0 && value !== "0" && value !== false;

    const isAd = item => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return false;

      if (item.is_ads === true || item.is_ads === 1 || item.is_ads === "1") return true;

      if (typeof item.model_type === "string" &&
          /^(?:advertisement|ad|ads)$/i.test(item.model_type.trim())) return true;

      const info = item.ads_info;
      if (info && typeof info === "object" && !Array.isArray(info)) {
        for (const key of ["ads_id", "ad_id", "ads_type", "ad_type"]) {
          if (hasValue(info[key])) return true;
        }
      }

      return false;
    };

    const originalData = root.data;
    const filtered = originalData.filter(item => !isAd(item));

    if (filtered.length !== originalData.length) {
      root.data = filtered;
      done({ body: JSON.stringify(root) });
    } else {
      done({});
    }
  } catch (_) {
    done({});
  }
})();