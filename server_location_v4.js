if (!$response || $response.statusCode !== 200 || !$response.body) {
  $done(null);
} else {
  try {
    var data = JSON.parse($response.body);
    var ip = data.query || "";
    var region = data.regionName || data.region || data.city || data.country || "未知地区";
    var city = data.city || "";
    var code = data.countryCode || "";
    var flags = {
      CN: "🇨🇳", HK: "🇭🇰", MO: "🇲🇴", TW: "🇹🇼",
      US: "🇺🇸", JP: "🇯🇵", KR: "🇰🇷", SG: "🇸🇬",
      GB: "🇬🇧", DE: "🇩🇪", FR: "🇫🇷", NL: "🇳🇱",
      CA: "🇨🇦", AU: "🇦🇺", RU: "🇷🇺", IN: "🇮🇳",
      TH: "🇹🇭", MY: "🇲🇾", ID: "🇮🇩", VN: "🇻🇳",
      PH: "🇵🇭", TR: "🇹🇷", AE: "🇦🇪", CH: "🇨🇭",
      IT: "🇮🇹", ES: "🇪🇸", SE: "🇸🇪", NO: "🇳🇴",
      FI: "🇫🇮", NZ: "🇳🇿", BR: "🇧🇷", MX: "🇲🇽"
    };
    var flag = flags[code] || "";
    var place = region;
    if (city && city !== region) {
      place = region + " " + city;
    }
    var title = flag ? flag + " " + place : place;
    var description = "地区: " + place + "\nIP: " + ip;
    if (!ip) {
      $done(null);
    } else {
      $done({ title: title, subtitle: ip, ip: ip, description: description });
    }
  } catch (e) {
    $done(null);
  }
}
