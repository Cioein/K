const url = ($request && $request.url) || "";
const raw = $response && $response.body;

if (typeof raw !== "string" || !raw || raw.length > 5 * 1024 * 1024) {
  $done({});
} else if (/\/activity(?:\?|$)/.test(url) || /\/config\/cypage(?:\/|\?|$)/.test(url)) {
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      $done({});
    } else {
      let changed = false;

      if (/\/activity(?:\?|$)/.test(url)) {
        if (!Array.isArray(data.activities) || data.activities.length !== 0) {
          data.activities = [];
          changed = true;
        }
      } else {
        if (Array.isArray(data.popups) && data.popups.length) {
          data.popups = [];
          changed = true;
        }
        if (Array.isArray(data.actions) && data.actions.length) {
          data.actions = [];
          changed = true;
        }
      }

      $done(changed ? { body: JSON.stringify(data) } : {});
    }
  } catch (_) {
    $done({});
  }
} else {
  $done({});
}