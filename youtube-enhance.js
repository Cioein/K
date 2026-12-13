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

  function utf8Encode(value) {
    var encoded = unescape(encodeURIComponent(value));
    var out = new Uint8Array(encoded.length);
    for (var i = 0; i < encoded.length; i++) out[i] = encoded.charCodeAt(i);
    return out;
  }

  function utf8Decode(value) {
    var binary = "";
    for (var i = 0; i < value.length; i++) binary += String.fromCharCode(value[i]);
    return decodeURIComponent(escape(binary));
  }

  function stringField(number, value) {
    return lengthField(number, utf8Encode(value));
  }

  function getString(fields, number) {
    for (var i = 0; i < fields.length; i++) {
      if (fields[i].number === number && fields[i].wire === 2) return utf8Decode(fields[i].payload);
    }
    return "";
  }

  function getVarint(fields, number, fallback) {
    for (var i = 0; i < fields.length; i++) {
      if (fields[i].number === number && fields[i].wire === 0) return fields[i].value;
    }
    return fallback;
  }

  function labelMessage(text) {
    return lengthField(1, lengthField(1, stringField(1, text)));
  }

  function readPackedIndices(payload) {
    var values = [], pos = 0;
    while (pos < payload.length) {
      var item = readVarint(payload, pos);
      values.push(item.value);
      pos = item.pos;
    }
    return values;
  }

  function updateAudioTrack(payload, targetIndex) {
    var fields = parseFields(payload), indices = [], parts = [];
    for (var i = 0; i < fields.length; i++) {
      if (fields[i].number !== 2) continue;
      if (fields[i].wire === 0) indices.push(fields[i].value);
      else if (fields[i].wire === 2) indices = indices.concat(readPackedIndices(fields[i].payload));
    }
    for (var j = 0; j < fields.length; j++) {
      if (fields[j].number === 3 || fields[j].number === 11) continue;
      parts.push(fields[j].raw);
    }
    if (indices.indexOf(targetIndex) < 0) parts.push(varintField(2, targetIndex));
    parts.push(varintField(3, targetIndex));
    parts.push(varintField(11, 3));
    return concat(parts);
  }

  function updateRenderer(payload) {
    var fields = parseFields(payload), tracks = [];
    for (var i = 0; i < fields.length; i++) {
      if (fields[i].number === 1 && fields[i].wire === 2) tracks.push(fields[i].payload);
    }
    if (!tracks.length) return { body: payload, changed: false };

    var targetIndex = -1, sourceIndex = -1;
    for (var j = 0; j < tracks.length; j++) {
      var trackFields = parseFields(tracks[j]);
      var language = getString(trackFields, 4).toLowerCase();
      if (language === "zh-hans" || language === "zh-cn") {
        targetIndex = j;
        break;
      }
    }

    var changed = false;
    if (targetIndex < 0) {
      for (var k = 0; k < tracks.length; k++) {
        var candidate = parseFields(tracks[k]);
        var code = getString(candidate, 4).toLowerCase();
        var baseUrl = getString(candidate, 1);
        if (!baseUrl || /(?:^|[?&])tlang=/.test(baseUrl)) continue;
        if (code === "en" || code.indexOf("en-") === 0) {
          sourceIndex = k;
          break;
        }
        if (sourceIndex < 0 && getVarint(candidate, 7, 0) === 1) sourceIndex = k;
      }
      if (sourceIndex >= 0) {
        var sourceFields = parseFields(tracks[sourceIndex]);
        var sourceUrl = getString(sourceFields, 1);
        var separator = sourceUrl.indexOf("?") >= 0 ? "&" : "?";
        var translatedUrl = sourceUrl + separator + "tlang=" + TARGET_LANG;
        var translatedTrack = concat([
          stringField(1, translatedUrl),
          lengthField(2, labelMessage(TRANSLATED_NAME)),
          stringField(3, "." + TARGET_LANG),
          stringField(4, TARGET_LANG),
          varintField(7, 1)
        ]);
        var encodedTrack = lengthField(1, translatedTrack);
        fields.push({ number: 1, wire: 2, value: null, payload: translatedTrack, raw: encodedTrack });
        targetIndex = tracks.length;
        changed = true;
      }
    }

    if (targetIndex < 0) return { body: payload, changed: false };

    var languageExists = false;
    for (var m = 0; m < fields.length; m++) {
      if (fields[m].number === 3 && fields[m].wire === 2) {
        var languageFields = parseFields(fields[m].payload);
        if (getString(languageFields, 1).toLowerCase() === TARGET_LANG.toLowerCase()) languageExists = true;
      }
    }

    var output = [], defaultInserted = false;
    for (var n = 0; n < fields.length; n++) {
      var f = fields[n];
      if (f.number === 2 && f.wire === 2) {
        output.push(lengthField(2, updateAudioTrack(f.payload, targetIndex)));
        changed = true;
      } else if (f.number === 6) {
        if (!defaultInserted) {
          output.push(varintField(6, targetIndex));
          defaultInserted = true;
        }
        changed = true;
      } else {
        output.push(f.raw);
      }
    }
    if (!defaultInserted) {
      output.push(varintField(6, targetIndex));
      changed = true;
    }
    if (!languageExists && targetIndex === tracks.length) {
      var languageMessage = concat([
        stringField(1, TARGET_LANG),
        lengthField(2, labelMessage(TARGET_NAME))
      ]);
      output.push(lengthField(3, languageMessage));
      changed = true;
    }
    return { body: concat(output), changed: changed };
  }

  function updateCaptions(payload) {
    var fields = parseFields(payload), output = [], changed = false;
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      if (f.number === 51621377 && f.wire === 2) {
        var result = updateRenderer(f.payload);
        output.push(lengthField(f.number, result.body));
        changed = changed || result.changed;
      } else {
        output.push(f.raw);
      }
    }
    return { body: changed ? concat(output) : payload, changed: changed };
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
      } else if (f.number === 10 && f.wire === 2) {
        var captions = updateCaptions(f.payload);
        output.push(lengthField(10, captions.body));
        changed = changed || captions.changed;
      } else {
        output.push(f.raw);
      }
    }
    return changed ? concat(output) : null;
  }

  function processJSON(text) {
    var root = JSON.parse(text), changed = false;
    if (Array.isArray(root.adPlacements) && root.adPlacements.length) {
      root.adPlacements = [];
      changed = true;
    }
    if (Array.isArray(root.adSlots) && root.adSlots.length) {
      root.adSlots = [];
      changed = true;
    }
    if (root.playbackTracking && root.playbackTracking.pageadViewthroughconversion) {
      delete root.playbackTracking.pageadViewthroughconversion;
      changed = true;
    }
    var renderer = root.captions && root.captions.playerCaptionsTracklistRenderer;
    if (renderer && Array.isArray(renderer.captionTracks) && renderer.captionTracks.length) {
      var tracks = renderer.captionTracks, target = -1;
      for (var i = 0; i < tracks.length; i++) {
        var code = String(tracks[i].languageCode || "").toLowerCase();
        if (code === "zh-hans" || code === "zh-cn") { target = i; break; }
      }
      if (target < 0) {
        var source = -1;
        for (var j = 0; j < tracks.length; j++) {
          var lang = String(tracks[j].languageCode || "").toLowerCase();
          if (tracks[j].baseUrl && !/[?&]tlang=/.test(tracks[j].baseUrl) && (lang === "en" || lang.indexOf("en-") === 0)) {
            source = j;
            break;
          }
        }
        if (source >= 0) {
          var base = tracks[source].baseUrl;
          tracks.push({
            baseUrl: base + (base.indexOf("?") >= 0 ? "&" : "?") + "tlang=" + TARGET_LANG,
            name: { runs: [{ text: TRANSLATED_NAME }] },
            vssId: "." + TARGET_LANG,
            languageCode: TARGET_LANG,
            isTranslatable: true
          });
          target = tracks.length - 1;
          changed = true;
          if (!Array.isArray(renderer.translationLanguages)) renderer.translationLanguages = [];
          renderer.translationLanguages.push({ languageCode: TARGET_LANG, languageName: { runs: [{ text: TARGET_NAME }] } });
        }
      }
      if (target >= 0) {
        renderer.defaultCaptionTrackIndex = target;
        if (Array.isArray(renderer.audioTracks)) {
          renderer.audioTracks.forEach(function (audio) {
            if (!Array.isArray(audio.captionTrackIndices)) audio.captionTrackIndices = [];
            if (audio.captionTrackIndices.indexOf(target) < 0) audio.captionTrackIndices.push(target);
            audio.defaultCaptionTrackIndex = target;
            audio.captionsInitialState = 3;
          });
        }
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
