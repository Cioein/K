(function () {
  const raw = $response && $response.body;
  if (typeof raw !== "string") return $done({});
  const body = raw.replace(/"Ad":1/g, '"Ad":0').replace(/"Ad_ab":1/g, '"Ad_ab":0');
  return body === raw ? $done({}) : $done({ body });
})();
