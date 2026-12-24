// Minimal PNG decoder (8-bit grey / grey+alpha / RGB / RGBA, non-interlaced) -> RGBA Uint8Array. No deps.
import zlib from 'zlib';
export function decodePNG(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG');
  let p = 8, w, h, bd, ct, il; const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString('ascii', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); bd = d[8]; ct = d[9]; il = d[12]; }
    else if (type === 'IDAT') idat.push(d);
    else if (type === 'IEND') break;
    p += 12 + len;
  }
  if (bd !== 8 || il) throw new Error(`unsupported PNG (bit depth ${bd}, interlace ${il}); save 8-bit non-interlaced`);
  const ch = { 0: 1, 2: 3, 4: 2, 6: 4 }[ct]; if (!ch) throw new Error('unsupported PNG colour type ' + ct);
  const raw = zlib.inflateSync(Buffer.concat(idat)), stride = w * ch, px = new Uint8Array(stride * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)), o = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? px[o + x - ch] : 0, b = y ? px[o - stride + x] : 0, c = x >= ch && y ? px[o - stride + x - ch] : 0;
      let v = src[x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[o + x] = v & 255;
    }
  }
  const out = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const s = i * ch;
    if (ch === 1) { out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = px[s]; out[i * 4 + 3] = 255; }
    else if (ch === 2) { out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = px[s]; out[i * 4 + 3] = px[s + 1]; }
    else { out[i * 4] = px[s]; out[i * 4 + 1] = px[s + 1]; out[i * 4 + 2] = px[s + 2]; out[i * 4 + 3] = ch === 4 ? px[s + 3] : 255; }
  }
  return { data: out, width: w, height: h };
}
