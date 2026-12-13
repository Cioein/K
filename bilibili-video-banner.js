var original = $response && $response.body;
if (typeof original !== "string" || !$request || !/\/bilibili\.app\.viewunite\.v1\.View\/View$/.test($request.url || "")) {
  $done({});
} else {
  try {
    var input = toBytes(original);
    if (input.length < 5 || input.length > 2097152) throw new Error("unsupported body size");
    var frames = [];
    var offset = 0;
    var changed = false;

    while (offset < input.length) {
      if (offset + 5 > input.length) throw new Error("incomplete grpc header");
      var flag = input[offset];
      var length = input[offset + 1] * 16777216 + input[offset + 2] * 65536 + input[offset + 3] * 256 + input[offset + 4];
      if (flag !== 0 || length > input.length - offset - 5) throw new Error("compressed or invalid grpc frame");
      var payload = input.slice(offset + 5, offset + 5 + length);
      var result = cleanViewBanner(payload);
      if (result.changed) changed = true;
      frames.push(makeFrame(flag, result.bytes));
      offset += 5 + length;
    }

    if (!changed) {
      $done({});
    } else {
      $done({ body: fromBytes(join(frames)) });
    }
  } catch (e) {
    console.log("[BiliVideoBanner] pass-through: " + e.message);
    $done({});
  }
}

function toBytes(value) {
  var out = new Uint8Array(value.length);
  for (var i = 0; i < value.length; i++) {
    var code = value.charCodeAt(i);
    if (code > 255) throw new Error("non-latin1 response");
    out[i] = code;
  }
  return out;
}

function fromBytes(bytes) {
  var parts = [];
  for (var i = 0; i < bytes.length; i += 8192) {
    parts.push(String.fromCharCode.apply(null, bytes.subarray(i, Math.min(i + 8192, bytes.length))));
  }
  return parts.join("");
}

function readVarint(bytes, state) {
  var value = 0;
  var factor = 1;
  var count = 0;
  while (state.pos < bytes.length && count < 5) {
    var b = bytes[state.pos++];
    value += (b & 127) * factor;
    if (!(b & 128)) return value;
    factor *= 128;
    count++;
  }
  throw new Error("invalid protobuf varint");
}

function writeVarint(value) {
  var out = [];
  var n = value;
  do {
    var b = n % 128;
    n = Math.floor(n / 128);
    if (n) b += 128;
    out.push(b);
  } while (n);
  return out;
}

function concat(parts) {
  var size = 0;
  for (var i = 0; i < parts.length; i++) size += parts[i].length;
  var out = new Uint8Array(size);
  var pos = 0;
  for (var j = 0; j < parts.length; j++) {
    out.set(parts[j], pos);
    pos += parts[j].length;
  }
  return out;
}

function makeFrame(flag, payload) {
  var size = payload.length;
  var header = new Uint8Array([
    flag,
    Math.floor(size / 16777216) & 255,
    Math.floor(size / 65536) & 255,
    Math.floor(size / 256) & 255,
    size & 255
  ]);
  return concat([header, payload]);
}

function join(parts) {
  return concat(parts);
}

function containsAdMarker(bytes) {
  var text = "";
  for (var i = 0; i < bytes.length; i++) {
    var c = bytes[i];
    text += c >= 32 && c <= 126 ? String.fromCharCode(c) : " ";
  }
  return /type\.googleapis\.com\/bilibili\.ad\.v1\.|cm\.bilibili\.com\/ldad|ad-complain|ad-introduce|我为什么会看到此广告|屏蔽广告|广告质量差/i.test(text);
}

function cleanViewBanner(payload) {
  var state = { pos: 0 };
  var kept = [];
  var removed = false;

  while (state.pos < payload.length) {
    var start = state.pos;
    var tag = readVarint(payload, state);
    var fieldNo = Math.floor(tag / 8);
    var wire = tag % 8;
    if (!fieldNo) throw new Error("invalid protobuf field");

    var valueStart = state.pos;
    if (wire === 0) {
      readVarint(payload, state);
    } else if (wire === 1) {
      state.pos += 8;
    } else if (wire === 2) {
      var size = readVarint(payload, state);
      if (size > payload.length - state.pos) throw new Error("invalid protobuf length");
      var dataStart = state.pos;
      state.pos += size;
      if (fieldNo === 7 && containsAdMarker(payload.slice(dataStart, state.pos))) {
        removed = true;
        console.log("[BiliVideoBanner] removed field 7 banner ad");
        continue;
      }
    } else if (wire === 5) {
      state.pos += 4;
    } else {
      throw new Error("unsupported protobuf wire type");
    }

    if (state.pos > payload.length) throw new Error("protobuf overflow");
    kept.push(payload.slice(start, state.pos));
  }

  return { bytes: removed ? concat(kept) : payload, changed: removed };
}
