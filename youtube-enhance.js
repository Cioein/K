(function () {
  "use strict";

  var MAX_BYTES = 4 * 1024 * 1024;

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
      if (!number || number > 536870911) throw new Error("invalid protobuf field");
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

  function ascii(bytes, limit) {
    var out = "";
    var end = Math.min(bytes.length, limit || bytes.length);
    for (var i = 0; i < end; i++) {
      if (bytes[i] < 32 || bytes[i] > 126) return "";
      out += String.fromCharCode(bytes[i]);
    }
    return out;
  }

  function hasField(fields, number, wire) {
    for (var i = 0; i < fields.length; i++) {
      if (fields[i].number === number && fields[i].wire === wire) return true;
    }
    return false;
  }

  function isPlayerStatus(payload) {
    var fields = parseFields(payload);
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      if (f.number === 1 && f.wire === 2 && f.payload) {
        var status = ascii(f.payload, 64);
        return /^(OK|ERROR|LOGIN_REQUIRED|UNPLAYABLE|LIVE_STREAM_OFFLINE|AGE_CHECK_REQUIRED|CONTENT_CHECK_REQUIRED|ERROR_PROCESSING)$/.test(status);
      }
    }
    return false;
  }

  function isTrackingURL(payload) {
    var fields = parseFields(payload);
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      if (f.number === 1 && f.wire === 2 && f.payload) {
        var url = ascii(f.payload, 8);
        return url.indexOf("https://") === 0 || url.indexOf("http://") === 0;
      }
    }
    return false;
  }

  function cleanPlaybackTracking(payload) {
    var fields = parseFields(payload), output = [], changed = false;
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      if (f.number === 18 && f.wire === 2 && f.payload && isTrackingURL(f.payload)) {
        changed = true;
      } else {
        output.push(f.raw);
      }
    }
    return { body: changed ? concat(output) : payload, changed: changed };
  }

  function isPlayerResponse(fields) {
    var status = null;
    for (var i = 0; i < fields.length; i++) {
      if (fields[i].number === 2 && fields[i].wire === 2) {
        status = fields[i];
        break;
      }
    }
    if (!status || !isPlayerStatus(status.payload)) return false;

    var hasPlayerAnchor = hasField(fields, 9, 2) ||
      hasField(fields, 10, 2) ||
      hasField(fields, 4, 2) ||
      hasField(fields, 5, 2);
    return hasPlayerAnchor;
  }

  function processProtobuf(buffer) {
    var fields = parseFields(buffer);
    if (!isPlayerResponse(fields)) return null;

    var output = [], changed = false;
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];

      if ((f.number === 7 || f.number === 68) && f.wire === 2) {
        changed = true;
        continue;
      }

      if (f.number === 9 && f.wire === 2 && f.payload) {
        var tracking = cleanPlaybackTracking(f.payload);
        if (tracking.changed) {
          output.push(lengthField(9, tracking.body));
          changed = true;
        } else {
          output.push(f.raw);
        }
        continue;
      }

      output.push(f.raw);
    }
    return changed ? concat(output) : null;
  }

  var visitedJSONNodes = 0;

  function cleanPlayerJSON(node, depth) {
    if (!node || typeof node !== "object" || depth > 20) return false;
    if (++visitedJSONNodes > 50000) throw new Error("player JSON node limit");
    var changed = false;
    var drop = {
      adPlacements: 1,
      adSlots: 1,
      playerAds: 1,
      displayAdRenderer: 1,
      instreamVideoAdRenderer: 1,
      adSlotRenderer: 1,
      adBreakServiceRenderer: 1,
      promotedVideoRenderer: 1,
      compactPromotedVideoRenderer: 1
    };

    if (Array.isArray(node)) {
      for (var i = node.length - 1; i >= 0; i--) {
        var item = node[i];
        if (item && typeof item === "object") {
          var keys = Object.keys(item), isAd = false;
          for (var j = 0; j < keys.length; j++) {
            if (Object.prototype.hasOwnProperty.call(drop, keys[j])) { isAd = true; break; }
          }
          if (isAd) {
            node.splice(i, 1);
            changed = true;
            continue;
          }
        }
        if (cleanPlayerJSON(item, depth + 1)) changed = true;
      }
      return changed;
    }

    var names = Object.keys(node);
    for (var k = 0; k < names.length; k++) {
      var name = names[k];
      if (Object.prototype.hasOwnProperty.call(drop, name)) {
        delete node[name];
        changed = true;
        continue;
      }
      if (name === "playbackTracking" && node[name] &&
          typeof node[name] === "object" &&
          Object.prototype.hasOwnProperty.call(node[name], "pageadViewthroughconversion")) {
        delete node[name].pageadViewthroughconversion;
        changed = true;
      }
      if (cleanPlayerJSON(node[name], depth + 1)) changed = true;
    }
    return changed;
  }

  function processJSON(text) {
    var root = JSON.parse(text);
    if (!root || typeof root !== "object" || Array.isArray(root)) return null;

    var hasPlayerShape = !!root.playabilityStatus &&
      (root.streamingData || root.videoDetails || root.captions);
    if (!hasPlayerShape) return null;

    visitedJSONNodes = 0;
    return cleanPlayerJSON(root, 0) ? JSON.stringify(root) : null;
  }

  try {
    if (typeof $response === "undefined" || !$response) {
      $done();
      return;
    }

    if ($response.bodyBytes) {
      var input = new Uint8Array($response.bodyBytes);
      if (!input.length || input.length > MAX_BYTES) {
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

    if (typeof $response.body === "string" && $response.body.length && $response.body.length <= MAX_BYTES) {
      var jsonBody = processJSON($response.body);
      $done(jsonBody ? { body: jsonBody } : {});
      return;
    }

    $done();
  } catch (error) {
    console.log("YouTube enhance passthrough: " + String(error));
    $done();
  }
})();