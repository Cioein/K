(function () {
  var url = ($request && $request.url) || "";
  var body = ($response && $response.body) || "";
  var path = url.split("?")[0];

  function pass() {
    $done({});
  }

  if (!body || body.length > 4 * 1024 * 1024 ||
      !/^https?:\/\/api5-lf\.qishui\.com\/luna\/(advert\/splash\/(brand|launch)\/retrieve|ads\/config)$/.test(path)) {
    pass();
    return;
  }

  try {
    var data = JSON.parse(body);
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      pass();
      return;
    }

    var changed = false;

    if (/\/luna\/advert\/splash\/(brand|launch)\/retrieve$/.test(path)) {
      if (Array.isArray(data.launches) && data.launches.length > 0) {
        data.launches = [];
        changed = true;
      }
    } else if (/\/luna\/ads\/config$/.test(path)) {
      if (Array.isArray(data.ad_unit_configs)) {
        data.ad_unit_configs.forEach(function (cfg) {
          if (!cfg || typeof cfg !== "object") return;
          var scene = cfg.ad_supported_scene;
          if (!scene || scene.ad_type !== 1) return;

          if (typeof cfg.show_time_ms === "number" && cfg.show_time_ms !== 1) {
            cfg.show_time_ms = 1;
            changed = true;
          }
          if (typeof cfg.cold_realtime_load_timeout_ms === "number" &&
              cfg.cold_realtime_load_timeout_ms !== 100) {
            cfg.cold_realtime_load_timeout_ms = 100;
            changed = true;
          }
          if (typeof cfg.hot_realtime_load_timeout_ms === "number" &&
              cfg.hot_realtime_load_timeout_ms !== 100) {
            cfg.hot_realtime_load_timeout_ms = 100;
            changed = true;
          }
          if (typeof cfg.freq_per_day === "number" && cfg.freq_per_day !== 0) {
            cfg.freq_per_day = 0;
            changed = true;
          }
          if (Array.isArray(cfg.ad_sources) && cfg.ad_sources.length > 0) {
            cfg.ad_sources = [];
            changed = true;
          }
        });
      }

      if (data.splash_config && typeof data.splash_config === "object") {
        if (Array.isArray(data.splash_config.adn_groups) &&
            data.splash_config.adn_groups.length > 0) {
          data.splash_config.adn_groups = [];
          changed = true;
        }
        var dsp = data.splash_config.dsp_config;
        if (dsp && typeof dsp === "object" &&
            Array.isArray(dsp.dsp_list) && dsp.dsp_list.length > 0) {
          dsp.dsp_list = [];
          changed = true;
        }
      }
    }

    if (changed) {
      console.log("[QiShuiSplash] cleaned " + path);
      $done({ body: JSON.stringify(data) });
    } else {
      pass();
    }
  } catch (e) {
    console.log("[QiShuiSplash] parse-failed; pass-through");
    pass();
  }
})();