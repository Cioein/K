(() => {
  if (!$response || typeof $response.body !== "string") return $done({});
  return $done({ body: "{}" });
})();
