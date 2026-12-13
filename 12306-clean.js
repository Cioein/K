(function () {
  const raw = $request && $request.body;
  if (typeof raw !== "string") return $done({});

  let request;
  try { request = JSON.parse(raw); } catch (_) { return $done({}); }

  let response;
  if (request.placementNo === "0007") {
    response = {
      materialsList: [{ billMaterialsId: "6491", filePath: "dreamstart", creativeType: 1 }],
      advertParam: { skipTime: 1 },
      code: "00"
    };
  } else if (request.placementNo === "G0054") {
    response = { code: "00", materialsList: [{}] };
  } else {
    response = { code: "00", message: "无广告返回" };
  }
  return $done({ status: "HTTP/1.1 200 OK", headers: { "Content-Type": "application/json; charset=utf-8" }, body: JSON.stringify(response) });
})();
