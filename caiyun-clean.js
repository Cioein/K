const url = $request.url || "";
const raw = $response.body;

function done(body) {
  $done({ body: JSON.stringify(body) });
}

function parseBody() {
  if (!raw || raw.length > 5 * 1024 * 1024) return null;
  try {
    return JSON.parse(raw);
  } catch (_) {
    return null;
  }
}

const data = parseBody();
if (!data || typeof data !== "object" || Array.isArray(data)) {
  $done({});
} else if (/\/activity(?:\?|$)/.test(url)) {
  done({ status: data.status || "ok", activities: [] });
} else if (/\/operation\/homefeatures(?:\?|$)/.test(url)) {
  if (Array.isArray(data.data)) data.data = [];
  else if (Array.isArray(data)) data.length = 0;
  done(data);
} else if (/\/operation\/feeds(?:\?|$)/.test(url)) {
  if (Array.isArray(data.data)) {
    data.data = data.data.filter(item =>
      item && typeof item === "object" &&
      typeof item.category_times_text !== "string" ||
      item.category_times_text.indexOf("人查看") !== -1
    );
  }
  done(data);
} else if (/\/operation\/banners(?:\?|$)/.test(url)) {
  if (Array.isArray(data.data)) data.data = [];
  done(data);
} else if (/\/operation\/features(?:\?|$)/.test(url)) {
  if (Array.isArray(data.data)) {
    data.data = data.data.filter(item =>
      !item || typeof item.url !== "string" ||
      item.url.indexOf("cy://") === 0
    );
  }
  done(data);
} else if (/\/campaigns(?:\?|$)/.test(url)) {
  if (Array.isArray(data.campaigns)) data.campaigns = [];
  done(data);
} else if (/\/notification\/message_center(?:\?|$)/.test(url)) {
  if (Array.isArray(data.messages)) data.messages = [];
  done(data);
} else if (/\/config\/cypage(?:\/|\?|$)/.test(url)) {
  if (Array.isArray(data.popups)) data.popups = [];
  if (Array.isArray(data.actions)) data.actions = [];
  done(data);
} else {
  $done({});
}
