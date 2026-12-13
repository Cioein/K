(function () {
  "use strict";

  var TARGET_LANG = "zh-Hans";
  var TARGET_NAME = "中文（简体）";
  var TRANSLATED_NAME = "中文（自动翻译）";

  function readVarint(data, pos) {
    var value = 0, multiplier = 1;
    for (var i = 0; i < 10; i++) {
      if (pos >= data.length) throw new Error("truncated varint");
      var byte = data[pos++];
      value += (byte & 127) * multiplier;
      if (value > Number.MAX_SAFE_INTEGER) throw new Error("varint overflow");
      if ((byte & 128) === 0) return { value: value, pos: pos };
      multiplier *= 128;
    }
    throw new Error("invalid varint");
  }

  function readVarintAny(data, pos) {
    var value = 0, multiplier = 1, safe = true;
    for (var i = 0; i < 10; i++) {
      if (pos >= data.length) throw new Error("truncated varint");
      var byte = data[pos++];
      if (safe) {
        value += (byte & 127) * multiplier;
        if (value > Number.MAX_SAFE_INTEGER) safe = false;
        multiplier *= 128;
      }
      if ((byte & 128) === 0) return { value: safe ? value : null, pos: pos };
    }
    throw new Error("invalid varint");
  }

  function parseFields(data) {
    var fields = [], pos = 0;
    while (pos < data.length) {
      var start = pos;
      var tag = readVarint(data, pos);
      pos = tag.pos;
      var number = Math.floor(tag.value / 8), wire = tag.value % 8;
      if (!number) throw new Error("invalid protobuf field");
      var field = { number: number, wire: wire, value: null, payload: null };
      if (wire === 0) {
        var scalar = readVarintAny(data, pos);
        field.value = scalar.value;
        pos = scalar.pos;
      } else if (wire === 1) {
        pos += 8;
      } else if (wire === 2) {
        var length = readVarint(data, pos);
        pos = length.pos;
        if (length.value < 0 || pos + length.value > data.length) throw new Error("invalid protobuf length");
        field.payload = data.subarray(pos, pos + length.value);
        pos += length.value;
      } else if (wire === 5) {
        pos += 4;
      } else {
        throw new Error("unsupported protobuf wire type");
      }
      if (pos > data.length) throw new Error("truncated protobuf field");
      field.raw = data.subarray(start, pos);
      fields.push(field);
    }
    return fields;
  }

  function encodeVarint(value) {
    var out = [];
    while (value > 127) {
      out.push((value % 128) | 128);
      value = Math.floor(value / 128);
    }
    out.push(value);
    return new Uint8Array(out);
  }

  function concat(parts) {
    var total = 0;
    for (var i = 0; i < parts.length; i++) total += parts[i].length;
    var out = new Uint8Array(total), offset = 0;
    for (var j = 0; j < parts.length; j++) {
      out.set(parts[j], offset);
      offset += parts[j].length;
    }
    return out;
  }

  function lengthField(number, payload) {
    return concat([encodeVarint(number * 8 + 2), encodeVarint(payload.length), payload]);
  }

  function varintField(number, value) {
    return concat([encodeVarint(number * 8), encodeVarint(value)]);
  }

  function updatePlaybackTracking(payload) {
    var fields = parseFields(payload), output = [], changed = false;
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      if (f.number === 18 && f.wire === 2) {
        changed = true;
      } else {
        output.push(f.raw);
      }
    }
    return { body: changed ? concat(output) : payload, changed: changed };
  }

  function processProtobuf(buffer) {
    var fields = parseFields(buffer), output = [], changed = false;
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      if ((f.number === 7 || f.number === 68) && f.wire === 2) {
        changed = true;
      } else if (f.number === 9 && f.wire === 2) {
        var tracking = updatePlaybackTracking(f.payload);
        output.push(lengthField(9, tracking.body));
        changed = changed || tracking.changed;
      } else {
        output.push(f.raw);
      }
    }
    return changed ? concat(output) : null;
  }

  function cleanAdFields(target) {
    if (!target || typeof target !== "object" || Array.isArray(target)) return false;
    var changed = false;
    ["adPlacements", "playerAds", "adSlots", "adBreakHeartbeatParams"].forEach(function (key) {
      if (Object.prototype.hasOwnProperty.call(target, key)) {
        var value = target[key];
        if (Array.isArray(value) ? value.length > 0 : value != null) {
          target[key] = Array.isArray(value) ? [] : null;
          changed = true;
        }
      }
    });
    return changed;
  }

  function processJSON(text) {
    var root = JSON.parse(text), changed = cleanAdFields(root);
    if (root && typeof root === "object" && !Array.isArray(root)) {
      ["playerResponse", "player_response"].forEach(function (key) {
        if (root[key] && typeof root[key] === "object") {
          changed = cleanAdFields(root[key]) || changed;
          if (root[key].playbackTracking && root[key].playbackTracking.pageadViewthroughconversion) {
            delete root[key].playbackTracking.pageadViewthroughconversion;
            changed = true;
          }
        }
      });
      if (root.playbackTracking && root.playbackTracking.pageadViewthroughconversion) {
        delete root.playbackTracking.pageadViewthroughconversion;
        changed = true;
      }
    }
    return changed ? JSON.stringify(root) : null;
  }

  try {
    if (typeof $response === "undefined" || !$response) {
      $done();
      return;
    }
    if ($response.bodyBytes) {
      var input = new Uint8Array($response.bodyBytes);
      if (!input.length || input.length > 4 * 1024 * 1024) {
        $done();
        return;
      }
      var modified = processProtobuf(input);
      if (modified) {
        $done({ bodyBytes: modified.buffer.slice(modified.byteOffset, modified.byteOffset + modified.byteLength) });
      } else {
        $done();
      }
      return;
    }
    if (typeof $response.body === "string" && $response.body.length) {
      var jsonBody = processJSON($response.body);
      $done(jsonBody || undefined);
      return;
    }
    $done();
  } catch (error) {
    console.log("YouTube enhance passthrough: " + String(error));
    $done();
  }
})();
