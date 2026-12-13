(function () {
  "use strict";
  var MAX_BYTES = 4 * 1024 * 1024;

  function readVarint(bytes, state) {
    var value = 0, shift = 0;
    for (var i = 0; i < 5; i++) {
      if (state.pos >= bytes.length) throw new Error("truncated varint");
      var b = bytes[state.pos++];
      value += (b & 127) * Math.pow(2, shift);
      if (!(b & 128)) return value;
      shift += 7;
    }
    throw new Error("varint overflow");
  }
  function parseFields(bytes) {
    var fields = [], state = {pos:0};
    while (state.pos < bytes.length) {
      var start = state.pos, tag = readVarint(bytes, state);
      var no = Math.floor(tag / 8), wire = tag % 8;
      if (!no) throw new Error("invalid protobuf tag");
      var f = {no:no, wire:wire, raw:null, value:null, payload:null};
      if (wire === 0) f.value = readVarint(bytes, state);
      else if (wire === 1) { state.pos += 8; }
      else if (wire === 2) {
        var len = readVarint(bytes, state);
        if (len < 0 || state.pos + len > bytes.length) throw new Error("invalid length");
        f.payload = bytes.subarray(state.pos, state.pos + len);
        state.pos += len;
      } else if (wire === 5) { state.pos += 4; }
      else throw new Error("unsupported wire type");
      if (state.pos > bytes.length) throw new Error("truncated field");
      f.raw = bytes.subarray(start, state.pos);
      fields.push(f);
    }
    return fields;
  }
  function varint(n) {
    var out=[];
    n = Math.floor(n);
    if (n < 0) throw new Error("negative varint unsupported");
    while (n > 127) { out.push((n % 128) | 128); n = Math.floor(n / 128); }
    out.push(n);
    return new Uint8Array(out);
  }
  function concat(parts) {
    var size=0, i;
    for(i=0;i<parts.length;i++)size+=parts[i].length;
    var out=new Uint8Array(size), pos=0;
    for(i=0;i<parts.length;i++){out.set(parts[i],pos);pos+=parts[i].length;}
    return out;
  }
  function lengthField(no, bytes) { return concat([varint(no*8+2),varint(bytes.length),bytes]); }
  function intField(no, n) { return concat([varint(no*8),varint(n)]); }
  function ascii(bytes) {
    var s="";
    for(var i=0;i<bytes.length;i++)s+=String.fromCharCode(bytes[i]);
    return s;
  }
  function parseHead(bytes) {
    var fs=parseFields(bytes), result={fields:fs, entries:[], range:"", md5:""};
    for(var i=0;i<fs.length;i++){
      var f=fs[i];
      if(f.no===1&&f.wire===2)result.md5=ascii(f.payload);
      else if(f.no===2&&f.wire===2)result.range=ascii(f.payload);
      else if(f.no===3&&f.wire===2){
        var sub=parseFields(f.payload), entry={fields:sub,offset:0,length:0,name:""};
        for(var j=0;j<sub.length;j++){
          var x=sub[j];
          if(x.no===1&&x.wire===0)entry.offset=x.value;
          else if(x.no===2&&x.wire===0)entry.length=x.value;
          else if(x.no===3&&x.wire===2)entry.name=ascii(x.payload);
        }
        result.entries.push(entry);
      }
    }
    return result;
  }
  function encodeHead(head, md5) {
    var out=[];
    for(var i=0;i<head.fields.length;i++){
      var f=head.fields[i];
      if(f.no===1&&f.wire===2){out.push(lengthField(1,asciiBytes(md5)));continue;}
      if(f.no===3&&f.wire===2)continue;
      out.push(f.raw);
    }
    for(var j=0;j<head.entries.length;j++){
      var e=head.entries[j], parts=[];
      for(var k=0;k<e.fields.length;k++){
        var x=e.fields[k];
        if(x.no===1&&x.wire===0){parts.push(intField(1,e.offset));continue;}
        if(x.no===2&&x.wire===0){parts.push(intField(2,e.length));continue;}
        parts.push(x.raw);
      }
      out.push(lengthField(3,concat(parts)));
    }
    return concat(out);
  }
  function asciiBytes(s) {
    var out=new Uint8Array(s.length);
    for(var i=0;i<s.length;i++)out[i]=s.charCodeAt(i)&255;
    return out;
  }
  function updateAds(bytes) {
    var fs=parseFields(bytes), out=[], changed=false;
    for(var i=0;i<fs.length;i++){
      var f=fs[i];
      if(f.no!==2||f.wire!==2){out.push(f.raw);continue;}
      var content=parseFields(f.payload), type="", hasStart=false, hasEnd=false;
      for(var j=0;j<content.length;j++){
        if(content[j].no===1&&content[j].wire===2)type=ascii(content[j].payload);
        if(content[j].no===4&&content[j].wire===0)hasStart=true;
        if(content[j].no===5&&content[j].wire===0)hasEnd=true;
      }
      if((type.indexOf("_banner")!==-1||type.indexOf("splash_screen1040")!==-1)&&hasStart&&hasEnd){
        var rebuilt=[];
        for(var k=0;k<content.length;k++){
          var c=content[k];
          if(c.no===4&&c.wire===0){rebuilt.push(intField(4,1648746061));continue;}
          if(c.no===5&&c.wire===0){rebuilt.push(intField(5,1648832461));continue;}
          rebuilt.push(c.raw);
        }
        out.push(lengthField(2,concat(rebuilt)));
        changed=true;
      } else out.push(f.raw);
    }
    return {bytes:changed?concat(out):bytes,changed:changed};
  }

  function md5(input) {
    var len=input.length, padded=((len+8>>>6)+1)*64, msg=new Uint8Array(padded);
    msg.set(input); msg[len]=128;
    var bitLo=(len*8)>>>0, bitHi=Math.floor(len/0x20000000)>>>0;
    for(var q=0;q<4;q++){msg[padded-8+q]=(bitLo>>>(q*8))&255;msg[padded-4+q]=(bitHi>>>(q*8))&255;}
    var shifts=[7,12,17,22,5,9,14,20,4,11,16,23,6,10,15,21], K=[];
    for(var z=0;z<64;z++)K[z]=Math.floor(Math.abs(Math.sin(z+1))*4294967296)>>>0;
    var a0=0x67452301|0,b0=0xefcdab89|0,c0=0x98badcfe|0,d0=0x10325476|0;
    for(var off=0;off<padded;off+=64){
      var M=new Array(16);
      for(var m=0;m<16;m++){var p=off+m*4;M[m]=(msg[p]|(msg[p+1]<<8)|(msg[p+2]<<16)|(msg[p+3]<<24))|0;}
      var A=a0,B=b0,C=c0,D=d0;
      for(var i=0;i<64;i++){
        var F,g,s;
        if(i<16){F=(B&C)|(~B&D);g=i;s=shifts[i%4];}
        else if(i<32){F=(D&B)|(~D&C);g=(5*i+1)%16;s=shifts[4+i%4];}
        else if(i<48){F=B^C^D;g=(3*i+5)%16;s=shifts[8+i%4];}
        else{F=C^(B|~D);g=(7*i)%16;s=shifts[12+i%4];}
        var sum=(A+F+K[i]+M[g])|0;
        var rot=(sum<<s)|(sum>>>(32-s));
        var oldD=D;D=C;C=B;B=(B+rot)|0;A=oldD;
      }
      a0=(a0+A)|0;b0=(b0+B)|0;c0=(c0+C)|0;d0=(d0+D)|0;
    }
    function wordHex(w){var s="";for(var i=0;i<4;i++)s+=("0"+((w>>>(i*8))&255).toString(16)).slice(-2);return s;}
    return wordHex(a0)+wordHex(b0)+wordHex(c0)+wordHex(d0);
  }

  try {
    var raw=$response&&$response.bodyBytes;
    if(!raw)return $done({});
    var bytes=raw instanceof Uint8Array?raw:new Uint8Array(raw);
    if(bytes.length<8||bytes.length>MAX_BYTES)return $done({});
    var view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    var headLength=view.getUint32(0,false);
    if(headLength<1||headLength>bytes.length-4)return $done({});
    var head=parseHead(bytes.subarray(4,4+headLength));
    if(!head.entries.length)return $done({});
    var base=4+headLength, entries=head.entries.slice().sort(function(a,b){return a.offset-b.offset;});
    var sections=[], lastEnd=0, changed=false;
    for(var i=0;i<entries.length;i++){
      var e=entries[i];
      if(e.offset<lastEnd||e.offset+e.length>bytes.length-base)return $done({});
      var payload=bytes.slice(base+e.offset,base+e.offset+e.length);
      if(e.name==="Ads"){
        var result=updateAds(payload);
        if(result.changed){payload=result.bytes;changed=true;}
      }
      sections.push({entry:e,bytes:payload});
      lastEnd=e.offset+e.length;
    }
    if(!changed)return $done({});
    var offset=0, payloadParts=[];
    for(var j=0;j<sections.length;j++){
      sections[j].entry.offset=offset;
      sections[j].entry.length=sections[j].bytes.length;
      offset+=sections[j].bytes.length;
      payloadParts.push(sections[j].bytes);
    }
    var payload=concat(payloadParts), digest=md5(payload);
    var newHead=encodeHead(head,digest);
    var out=new Uint8Array(4+newHead.length+payload.length);
    var outView=new DataView(out.buffer);
    outView.setUint32(0,newHead.length,false);
    out.set(newHead,4);out.set(payload,4+newHead.length);
    return $done({bodyBytes:out.buffer});
  } catch(e) {
    console.log("Baidu Map protobuf passthrough: "+String(e));
    return $done({});
  }
})();