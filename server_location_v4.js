try {
  if (!$response || $response.statusCode != 200 || !$response.body) {
    $done(null);
  } else {
    var obj = JSON.parse($response.body);
    if (!obj || obj.success !== true) {
      $done(null);
    } else {
      var ip = obj.ip || "";
      var country = obj.country || "";
      var region = obj.region || "";
      var city = obj.city || "";
      var isp = (obj.connection && obj.connection.isp) || "未知运营商";
      var code = obj.country_code || "";
      var flags = {
        CN: "🇨🇳", HK: "🇭🇰", MO: "🇲🇴", TW: "🇹🇼",
        US: "🇺🇸", SG: "🇸🇬", JP: "🇯🇵", KR: "🇰🇷",
        GB: "🇬🇧", DE: "🇩🇪", FR: "🇫🇷", NL: "🇳🇱",
        CA: "🇨🇦", AU: "🇦🇺", IN: "🇮🇳", RU: "🇷🇺",
        TH: "🇹🇭", MY: "🇲🇾", ID: "🇮🇩", VN: "🇻🇳",
        PH: "🇵🇭", TR: "🇹🇷", AE: "🇦🇪", CH: "🇨🇭",
        IT: "🇮🇹", ES: "🇪🇸", SE: "🇸🇪", NO: "🇳🇴",
        FI: "🇫🇮", NZ: "🇳🇿", BR: "🇧🇷", MX: "🇲🇽"
      };
      var flag = (obj.flag && obj.flag.emoji) || flags[code] || "";
      var place = [country, region, city].filter(function (v, i, a) {
        return v && a.indexOf(v) === i;
      }).join(" ");
      if (!place) place = "未知地区";
      var title = (flag ? flag + " " : "") + place;
      var subtitle = ip + (isp ? " · " + isp : "");
      var description =
        "地区:" + place +
        "\nIP:" + ip +
        "\n运营商:" + isp +
        "\nASN:" + ((obj.connection && obj.connection.asn) || "未提供") +
        "\n时区:" + ((obj.timezone && obj.timezone.id) || "未提供");
      $done({ title: title, subtitle: subtitle, ip: ip, description: description });
    }
  }
} catch (error) {
  $done(null);
}