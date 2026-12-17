const bodyText = $response && $response.body;
const requestUrl = $request && $request.url;

if (typeof bodyText !== "string" || !bodyText || bodyText.length > 8 * 1024 * 1024 ||
    typeof requestUrl !== "string") {
  $done({});
} else {
  try {
    const body = JSON.parse(bodyText);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      $done({});
    } else {
      let changed = false;

      if (/mtop\\.taobao\\.wireless\\.home\\.splash\\.awesome\\.get/i.test(requestUrl)) {
        const sections = body.data?.containers?.splash_home_base?.base?.sections;
        if (Array.isArray(sections)) {
          const disabledFields = {
            imgUrl: "",
            videoUrl: "",
            startTime: 0,
            endTime: 0,
            gmtStartMs: 0,
            gmtEndMs: 0,
            coldStart: false,
            hotStart: false,
            waitTime: 0,
            times: 0,
            enable4G: false,
            haveVoice: false
          };

          for (const section of sections) {
            const slots = section?.bizData?.["taobao-splash"]?.data;
            if (!Array.isArray(slots)) continue;

            for (const slot of slots) {
              if (!slot || typeof slot !== "object" || Array.isArray(slot)) continue;

              for (const key of Object.keys(disabledFields)) {
                if (!Object.prototype.hasOwnProperty.call(slot, key)) continue;

                const value = disabledFields[key];
                const nextValue = typeof slot[key] === "string" ? String(value) : value;
                if (slot[key] !== nextValue) {
                  slot[key] = nextValue;
                  changed = true;
                }
              }
            }
          }
        }
      } else if (/mtop\\.alibaba\\.advertisementservice\\.getadv/i.test(requestUrl) ||
                 (/mtop\\.etao\\.noah\\.query/i.test(requestUrl) && /tao_splash/i.test(requestUrl))) {
        if (body.data && typeof body.data === "object" && !Array.isArray(body.data) &&
            Object.keys(body.data).length > 0) {
          body.data = {};
          changed = true;
        }
      } else if (/^https:\\/\\/poplayer\\.template\\.alibaba\\.com\\//i.test(requestUrl)) {
        for (const holder of [body.res, body.mainRes]) {
          if (!holder || typeof holder !== "object" || Array.isArray(holder)) continue;

          for (const key of ["images", "videos"]) {
            if (Array.isArray(holder[key]) && holder[key].length > 0) {
              holder[key] = [];
              changed = true;
            }
          }
        }

        if (body.enable === true) {
          body.enable = false;
          changed = true;
        }
      }

      $done(changed ? { body: JSON.stringify(body) } : {});
    }
  } catch (error) {
    $done({});
  }
}
