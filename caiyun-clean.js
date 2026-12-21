const url = $request.url || "";
const raw = $response.body;

function done(body) {
  $done({ body: JSON.stringify(body) });
}

if (/\\/activity(?:\\?|$)/.test(url) && raw && raw.length <= 5 * 1024 * 1024) {
  try {
    const data = JSON.parse(raw);
    if (data && typeof data === "object" && !Array.isArray(data)) {
      done({ status: data.status || "ok", activities: [] });
    } else {
      $done({});
    }
  } catch (_) {
    $done({});
  }
} else if (/\\/config\\/cypage(?:\\/|\\?|$)/.test(url) && raw && raw.length <= 5 * 1024 * 1024) {
  try {
    const data = JSON.parse(raw);
    if (data && typeof data === "object" && !Array.isArray(data)) {
      if (Array.isArray(data.popups)) data.popups = [];
      if (Array.isArray(data.actions)) data.actions = [];
      done(data);
    } else {
      $done({});
    }
  } catch (_) {
    $done({});
  }
} else {
  $done({});
}
