const bodyText = $response && $response.body;
const requestUrl = $request && $request.url;

if (typeof bodyText !== "string" || !bodyText || bodyText.length > 8 * 1024 * 1024) {
  $done({});
} else {
  try {
    const body = JSON.parse(bodyText);
    let changed = false;

    if (/mtop\.taobao\.wireless\.home\.splash\.awesome\.get/i.test(requestUrl)) {
      const sections = body?.data?.containers?.splash_home_base?.base?.sections;
      if (Array.isArray(sections)) {
        for (const section of sections) {
          const slots = section?.bizData?.["taobao-splash"]?.data;
          if (!Array.isArray(slots)) continue;
          for (const slot of slots) {
            if (!slot || typeof slot !== "object") continue;
            const disabledFields = {
              imgUrl: "",
              videoUrl: "",
              startTime: "0",
              endTime: "0",
              gmtStartMs: "0",
              gmtEndMs: "0",
              coldStart: "false",
              hotStart: "false",
              waitTime: "0",
              times: "0",
              enable4G: "false",
              haveVoice: "false"
            };
            for (const key of Object.keys(disabledFields)) {
              if (slot[key] !== disabledFields[key]) {
                slot[key] = disabledFields[key];
                changed = true;
              }
            }
          }
        }
      }
    } else if (/mtop\.taobao\.cloudvideo\.video\.query/i.test(requestUrl)) {
      const data = body?.data;
      if (data && typeof data === "object") {
        if (data.duration !== undefined) { data.duration = "0"; changed = true; }
        for (const key of ["resources", "caches"]) {
          if (Array.isArray(data[key]) && data[key].length) {
            data[key] = [];
            changed = true;
          }
        }
      }
    } else if (/mtop\.alibaba\.advertisementservice\.getadv/i.test(requestUrl) ||
               (/mtop\.etao\.noah\.query/i.test(requestUrl) && /tao_splash/i.test(requestUrl))) {
      if (body.data && typeof body.data === "object") {
        body.data = {};
        changed = true;
      }
    } else if (/^https:\/\/poplayer\.template\.alibaba\.com\//i.test(requestUrl)) {
      for (const holder of [body.res, body.mainRes]) {
        if (!holder || typeof holder !== "object") continue;
        for (const key of ["images", "videos"]) {
          if (Array.isArray(holder[key]) && holder[key].length) {
            holder[key] = [];
            changed = true;
          }
        }
      }
      if (body.enable) { body.enable = false; changed = true; }
    }

    $done(changed ? { body: JSON.stringify(body) } : {});
  } catch (error) {
    console.log("淘宝开屏响应解析失败，原样放行");
    $done({});
  }
}
