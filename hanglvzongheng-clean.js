(function () {
  const headers = ($request && $request.headers) || {};
  const rpid = headers.rpid || headers.Rpid || "";
  if (rpid.includes("10000012") || rpid.includes("1000019")) {
    return $done({ status: "HTTP/1.1 404 Not Found" });
  }
  return $done({});
})();
