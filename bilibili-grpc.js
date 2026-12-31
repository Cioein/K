// bilibili viewunite View: structure probe (log only, fail-open)
try {
  const body = $response.bodyBytes || $response.body;
  let bytes;
  if (body instanceof ArrayBuffer) bytes = new Uint8Array(body);
  else if (body && body.buffer) bytes = new Uint8Array(body.buffer, body.byteOffset || 0, body.byteLength);
  else bytes = new Uint8Array([]);
  // gRPC frame: 1 byte flag + 4 byte length, may be multiple frames; also try raw
  function varint(buf, pos) { let r = 0, s = 0; while (pos < buf.length) { const b = buf[pos++]; r += (b & 0x7f) * Math.pow(2, s); if (!(b & 0x80)) break; s += 7; if (s > 63) break; } return [r, pos]; }
  function scan(buf, depth, path, out) {
    let pos = 0, n = 0;
    while (pos < buf.length && n < 400) {
      const start = pos; let tag; [tag, pos] = varint(buf, pos);
      const field = Math.floor(tag / 8), wt = tag % 8;
      if (!field || field > 10000) return false;
      if (wt === 0) { let v; [v, pos] = varint(buf, pos); out.push(path + field + ":v=" + v); }
      else if (wt === 2) { let len; [len, pos] = varint(buf, pos); if (len < 0 || pos + len > buf.length) return false;
        const sub = buf.subarray(pos, pos + len);
        let txt = ""; try { txt = new TextDecoder().decode(sub); } catch (e) {}
        const printable = txt && /^[\x20-\x7e\u4e00-\u9fff，。：；、·\-_/.:?&=%+@#]+$/.test(txt);
        if (printable && len <= 200) out.push(path + field + ":s=" + txt.slice(0, 80));
        else { out.push(path + field + ":b" + len); if (depth < 3 && len > 2) { const inner = []; if (scan(sub, depth + 1, path + field + ".", inner)) out.push.apply(out, inner.slice(0, 120)); } }
        pos += len;
      }
      else if (wt === 1) { pos += 8; out.push(path + field + ":64"); }
      else if (wt === 5) { pos += 4; out.push(path + field + ":32"); }
      else return false;
      if (pos <= start) return false;
      n++;
    }
    return pos === buf.length;
  }
  let payload = bytes;
  if (bytes.length > 5 && bytes[0] === 0) { const l = (bytes[1]<<24)|(bytes[2]<<16)|(bytes[3]<<8)|bytes[4]; if (l > 0 && l <= bytes.length - 5) payload = bytes.subarray(5, 5 + l); }
  const out = [];
  const ok = scan(payload, 0, "", out);
  console.log("[BiliView] status=" + $response.statusCode + " headers=" + JSON.stringify($response.headers) + " bodyType=" + typeof $response.body + " bodyLen=" + (($response.body||"").length) + " bytesType=" + typeof $response.bodyBytes + " bytesLen=" + (($response.bodyBytes||{}).byteLength));
  console.log("[BiliView] len=" + bytes.length + " payload=" + payload.length + " ok=" + ok);
  for (let i = 0; i < out.length; i += 40) console.log("[BiliView] " + out.slice(i, i + 40).join(" | "));
} catch (e) { console.log("[BiliView] err " + e); }
$done({});
