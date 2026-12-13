(function () {
  "use strict";
  var raw = $response && $response.body;
  if (typeof raw !== "string" || !raw || raw.length > 4 * 1024 * 1024) return $done({});

  try {
    var root = JSON.parse(raw);
    var stack = [root];
    var visited = 0;
    var changed = false;

    while (stack.length) {
      if (++visited > 20000) return $done({});
      var node = stack.pop();
      if (!node || typeof node !== "object") continue;

      if (Array.isArray(node)) {
        for (var i = 0; i < node.length; i++) {
          if (node[i] && typeof node[i] === "object") stack.push(node[i]);
        }
        continue;
      }

      var keys = Object.keys(node);
      for (var j = 0; j < keys.length; j++) {
        var key = keys[j];
        if ((key === "Ad" || key === "Ad_ab") && node[key] === 1) {
          node[key] = 0;
          changed = true;
        } else if (node[key] && typeof node[key] === "object") {
          stack.push(node[key]);
        }
      }
    }

    return changed ? $done({ body: JSON.stringify(root) }) : $done({});
  } catch (_) {
    return $done({});
  }
})();
