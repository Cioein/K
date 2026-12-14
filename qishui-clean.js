(function () {
  var url = ($request && $request.url) || "";
  var text = ($response && $response.body) || "";
  var tag = "[QiShuiClean]";

  function doneUnchanged() {
    $done({});
  }

  if (!text || text.length > 8 * 1024 * 1024 ||
      !/\/luna\/(me|card|search-block|activities|feed\/song-tab)(?:\?|$)/i.test(url)) {
    doneUnchanged();
    return;
  }

  try {
    var data = JSON.parse(text);
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      doneUnchanged();
      return;
    }

    var changed = false;
    var path = url.split("?")[0];

    if (/\/luna\/me$/i.test(path)) {
      if (data.reward_ad_banner !== undefined) {
        delete data.reward_ad_banner;
        changed = true;
      }
    } else if (/\/luna\/card$/i.test(path)) {
      if (data.preview_guide !== undefined) {
        delete data.preview_guide;
        changed = true;
      }
    } else if (/\/luna\/search-block$/i.test(path)) {
      if (data.search_chart_block !== undefined) {
        delete data.search_chart_block;
        changed = true;
      }
    } else if (/\/luna\/activities$/i.test(path)) {
      if (data.activity_map !== undefined) {
        delete data.activity_map;
        changed = true;
      }
    } else if (/\/luna\/feed\/song-tab$/i.test(path)) {
      if (Array.isArray(data.items)) {
        var before = data.items.length;
        data.items = data.items.filter(function (item) {
          return item && typeof item === "object" && item.type === "track";
        });
        if (data.items.length !== before) changed = true;
      }
    }

    if (changed) {
      console.log(tag + " cleaned " + path);
      $done({ body: JSON.stringify(data) });
    } else {
      doneUnchanged();
    }
  } catch (e) {
    console.log(tag + " parse-failed; pass-through");
    doneUnchanged();
  }
})();
