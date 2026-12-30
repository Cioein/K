const raw = $response.body || "";
if (!raw || raw.length > 4 * 1024 * 1024) {
  $done({});
} else {
  try {
    const obj = JSON.parse(raw);
    const startpicture = obj && obj.data && obj.data.startpicture;
    let changed = false;
    if (startpicture && typeof startpicture === "object" && !Array.isArray(startpicture)) {
      if (Object.prototype.hasOwnProperty.call(startpicture, "ad") && Array.isArray(startpicture.ad) && startpicture.ad.length) {
        startpicture.ad = [];
        changed = true;
      }
      if (Object.prototype.hasOwnProperty.call(startpicture, "mk") && Array.isArray(startpicture.mk) && startpicture.mk.length) {
        startpicture.mk = [];
        changed = true;
      }
    }
    $done(changed ? { body: JSON.stringify(obj) } : {});
  } catch (_) {
    $done({});
  }
}
