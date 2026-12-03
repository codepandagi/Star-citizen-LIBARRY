import { inflateSync } from 'node:zlib';

function invalid(detail) {
  const error = new Error('素材格式不完整或暂不支持：' + detail);
  error.code = 'HERO_MEDIA_INVALID';
  throw error;
}
function quality(detail) {
  const error = new Error('素材不适合顶部轮播：' + detail);
  error.code = 'HERO_MEDIA_QUALITY';
  throw error;
}
function dimensions(width, height) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) invalid('无有效画面尺寸');
  if (width < 640 || height < 320) quality('画面须至少为 640 × 320');
  if (width > 16384 || height > 16384 || width * height > 64 * 1024 * 1024) quality('画面尺寸超过安全读取上限');
  return { width: Math.round(width), height: Math.round(height) };
}

function jpeg(bytes) {
  if (bytes.length < 12 || bytes.readUInt16BE(0) !== 0xffd8) invalid('JPEG 签名');
  let offset = 2, frame = null, scans = 0, entropy = 0, markers = 0;
  const startsOfFrame = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);
  while (offset < bytes.length && ++markers <= 4096) {
    if (bytes[offset++] !== 0xff) invalid('JPEG 段边界');
    while (offset < bytes.length && bytes[offset] === 0xff) offset++;
    if (offset >= bytes.length) invalid('JPEG 截断标记');
    const marker = bytes[offset++];
    if (marker === 0xd9) {
      if (!frame || !scans || !entropy || offset !== bytes.length) invalid('JPEG 缺画面、扫描或结束边界');
      return dimensions(frame.width, frame.height);
    }
    if (marker === 0 || marker === 0xd8 || marker === 1 || marker >= 0xd0 && marker <= 0xd7) invalid('JPEG 非法独立标记');
    if (offset + 2 > bytes.length) invalid('JPEG 截断段长度');
    const length = bytes.readUInt16BE(offset), end = offset + length;
    if (length < 2 || end > bytes.length) invalid('JPEG 截断数据段');
    if (startsOfFrame.has(marker)) {
      if (frame || length < 11) invalid('JPEG 帧头');
      const components = bytes[offset + 7];
      if (!components || components > 4 || length !== 8 + 3 * components || ![8, 12, 16].includes(bytes[offset + 2])) invalid('JPEG 帧字段');
      frame = { width: bytes.readUInt16BE(offset + 5), height: bytes.readUInt16BE(offset + 3), components };
    }
    if (marker === 0xda) {
      const components = bytes[offset + 2];
      if (!frame || length < 8 || !components || components > frame.components || length !== 6 + 2 * components) invalid('JPEG 扫描头');
      scans++; offset = end;
      while (offset < bytes.length) {
        if (bytes[offset] !== 0xff) { entropy++; offset++; continue; }
        if (offset + 1 >= bytes.length) invalid('JPEG 截断扫描');
        const next = bytes[offset + 1];
        if (next === 0) { entropy++; offset += 2; continue; }
        if (next >= 0xd0 && next <= 0xd7) { offset += 2; continue; }
        break;
      }
    } else offset = end;
  }
  invalid('JPEG 缺少完整结束标记');
}

const crcTable = Array.from({ length: 256 }, (_, value) => {
  let result = value;
  for (let bit = 0; bit < 8; bit++) result = result & 1 ? 0xedb88320 ^ result >>> 1 : result >>> 1;
  return result >>> 0;
});
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = crcTable[(crc ^ byte) & 255] ^ crc >>> 8;
  return (crc ^ 0xffffffff) >>> 0;
}
function png(bytes) {
  if (bytes.length < 45 || bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') invalid('PNG 签名');
  let offset = 8, frame, ended = false, idatClosed = false, sawData = false, palette = false, chunks = 0;
  const data = [];
  while (offset < bytes.length && ++chunks <= 4096) {
    if (offset + 12 > bytes.length) invalid('PNG 截断数据块');
    const length = bytes.readUInt32BE(offset), end = offset + 12 + length;
    if (end > bytes.length) invalid('PNG 截断数据内容');
    const kind = bytes.toString('ascii', offset + 4, offset + 8), body = bytes.subarray(offset + 8, end - 4);
    if (!/^[A-Za-z]{4}$/.test(kind) || crc32(bytes.subarray(offset + 4, end - 4)) !== bytes.readUInt32BE(end - 4)) invalid('PNG 校验和');
    if (!frame && kind !== 'IHDR') invalid('PNG 缺少首个 IHDR');
    if (kind === 'IHDR') {
      if (frame || length !== 13) invalid('PNG IHDR');
      const width = body.readUInt32BE(0), height = body.readUInt32BE(4), depth = body[8], color = body[9];
      const allowed = { 0: [1,2,4,8,16], 2: [8,16], 3: [1,2,4,8], 4: [8,16], 6: [8,16] };
      if (!allowed[color]?.includes(depth) || body[10] || body[11] || ![0,1].includes(body[12])) invalid('PNG 像素格式');
      dimensions(width, height);
      frame = { width, height, depth, color, interlace: body[12] };
    } else if (kind === 'PLTE') {
      if (palette || sawData || !length || length % 3 || length > 768) invalid('PNG 调色板');
      palette = true;
    } else if (kind === 'IDAT') {
      if (idatClosed || frame.color === 3 && !palette) invalid('PNG 数据顺序');
      sawData = true; data.push(body);
    } else {
      if (sawData) idatClosed = true;
      if (kind === 'acTL' || kind === 'fcTL' || kind === 'fdAT') invalid('动画 PNG 暂不支持');
      if (kind === 'IEND') {
        if (length || !sawData || end !== bytes.length) invalid('PNG IEND');
        ended = true; break;
      }
      if (kind[0] === kind[0].toUpperCase()) invalid('PNG 未支持的关键数据块');
    }
    offset = end;
  }
  if (!ended || !frame) invalid('PNG 缺少完整结束块');
  const channels = { 0:1, 2:3, 3:1, 4:2, 6:4 }[frame.color];
  const passes = frame.interlace ? [[0,0,8,8],[4,0,8,8],[0,4,4,8],[2,0,4,4],[0,2,2,4],[1,0,2,2],[0,1,1,2]] : [[0,0,1,1]];
  const rows = [];
  let expected = 0;
  for (const [x,y,dx,dy] of passes) {
    const width = Math.max(0, Math.ceil((frame.width-x)/dx)), height = Math.max(0, Math.ceil((frame.height-y)/dy));
    if (!width || !height) continue;
    const stride = 1 + Math.ceil(width * channels * frame.depth / 8);
    expected += stride * height; rows.push({stride,height});
  }
  if (expected > 64 * 1024 * 1024) quality('PNG 解码尺寸超过安全读取上限');
  let decoded;
  try { decoded = inflateSync(Buffer.concat(data), {maxOutputLength:expected+1}); }
  catch { invalid('PNG 压缩数据不完整'); }
  if (decoded.length !== expected) invalid('PNG 像素数据长度');
  let cursor = 0;
  for (const row of rows) for (let index=0;index<row.height;index++,cursor+=row.stride) if (decoded[cursor] > 4) invalid('PNG 扫描行过滤器');
  return dimensions(frame.width, frame.height);
}

function webp(bytes) {
  if (bytes.length < 20 || bytes.toString('ascii',0,4) !== 'RIFF' || bytes.toString('ascii',8,12) !== 'WEBP' || bytes.readUInt32LE(4)+8 !== bytes.length) invalid('WebP RIFF 边界');
  let offset=12, canvas=null, frame=null, chunks=0;
  while (offset < bytes.length && ++chunks <= 1024) {
    if (offset+8 > bytes.length) invalid('WebP 截断数据块');
    const kind=bytes.toString('ascii',offset,offset+4),length=bytes.readUInt32LE(offset+4),end=offset+8+length,padded=end+(length%2);
    if (padded > bytes.length) invalid('WebP 截断内容或填充');
    const body=bytes.subarray(offset+8,end);
    if (kind==='VP8X') {
      if (canvas || offset!==12 || length!==10 || body[0]&0xc1 || body[1] || body[2] || body[3]) invalid('WebP VP8X');
      if (body[0]&2) invalid('动画 WebP 暂不支持');
      canvas={width:body.readUIntLE(4,3)+1,height:body.readUIntLE(7,3)+1};
    } else if (kind==='VP8 ') {
      if (frame || length<=10 || body[0]&1 || body.toString('hex',3,6)!=='9d012a') invalid('WebP VP8 关键帧');
      const partition=body.readUIntLE(0,3)>>>5;
      if (!partition || partition>length-3) invalid('WebP 截断 VP8 分区');
      frame={width:body.readUInt16LE(6)&0x3fff,height:body.readUInt16LE(8)&0x3fff};
    } else if (kind==='VP8L') {
      if (frame || length<=5 || body[0]!==0x2f) invalid('WebP VP8L');
      const bits=body.readUInt32LE(1);
      if (bits>>>29) invalid('WebP VP8L 版本');
      frame={width:(bits&0x3fff)+1,height:(bits>>>14&0x3fff)+1};
    } else if (kind==='ANIM' || kind==='ANMF') invalid('动画 WebP 暂不支持');
    offset=padded;
  }
  if (offset!==bytes.length || !frame || canvas&&(frame.width!==canvas.width || frame.height!==canvas.height)) invalid('WebP 缺少完整画面或画布不匹配');
  return dimensions(frame.width,frame.height);
}

function mp4(bytes) {
  let count=0;
  function boxes(start,end) {
    const result=[];
    while (start<end) {
      if (++count>5000 || start+8>end) invalid('MP4 截断或过多数据块');
      let size=bytes.readUInt32BE(start),header=8;
      if (size===1) {
        if (start+16>end) invalid('MP4 截断扩展长度');
        const big=bytes.readBigUInt64BE(start+8);
        if (big>BigInt(Number.MAX_SAFE_INTEGER)) invalid('MP4 扩展长度过大');
        size=Number(big);header=16;
      }
      // An open-ended atom cannot prove that a download reached its true end.
      if (size<header || size===0 || start+size>end) invalid('MP4 截断数据内容或开放长度');
      result.push({kind:bytes.toString('latin1',start+4,start+8),data:start+header,end:start+size});start+=size;
    }
    return result;
  }
  const one=(rows,kind)=>{const found=rows.filter(row=>row.kind===kind);if(found.length!==1)invalid('MP4 缺少或重复 '+kind);return found[0];};
  function timing(box,kind) {
    const at=box.data,version=bytes[at];
    const minimum=kind==='mvhd'?(version===0?100:112):(version===0?24:36);
    if (![0,1].includes(version) || box.end-at<minimum) invalid('MP4 '+kind+' 版本或截断字段');
    const scale=bytes.readUInt32BE(at+(version===0?12:20));
    const raw=version===0?BigInt(bytes.readUInt32BE(at+16)):bytes.readBigUInt64BE(at+24);
    if (!scale || scale>1_000_000_000 || raw===0n || raw===0xffffffffn || raw>BigInt(Number.MAX_SAFE_INTEGER)) invalid('MP4 未确定的时长');
    return Number(raw)/scale;
  }
  const top=boxes(0,bytes.length),ftyp=one(top,'ftyp'),moov=one(top,'moov');
  if (ftyp.end-ftyp.data<8 || (ftyp.end-ftyp.data)%4 || !top.some(box=>box.kind==='mdat'&&box.end-box.data>0)) invalid('MP4 缺少品牌或媒体数据');
  if (top.some(box=>box.kind==='moof')) invalid('分片 MP4 暂不支持');
  const movie=boxes(moov.data,moov.end);timing(one(movie,'mvhd'),'mvhd');
  const frames=[];
  for (const track of movie.filter(box=>box.kind==='trak')) {
    const children=boxes(track.data,track.end),media=one(children,'mdia'),mediaChildren=boxes(media.data,media.end),handler=one(mediaChildren,'hdlr');
    if (handler.end-handler.data<24 || bytes[handler.data]!==0) invalid('MP4 hdlr 截断或版本');
    if (bytes.toString('ascii',handler.data+8,handler.data+12)!=='vide') continue;
    const header=one(children,'tkhd'),at=header.data,version=bytes[at],minimum=version===0?84:96;
    if (![0,1].includes(version) || header.end-at<minimum) invalid('MP4 tkhd 截断或版本');
    if (!(bytes.readUIntBE(at+1,3)&1)) continue;
    let width=bytes.readUInt32BE(at+(version===0?76:88))/65536,height=bytes.readUInt32BE(at+(version===0?80:92))/65536;
    const matrix=at+(version===0?40:52),a=bytes.readInt32BE(matrix)/65536,b=bytes.readInt32BE(matrix+4)/65536,
      c=bytes.readInt32BE(matrix+12)/65536,d=bytes.readInt32BE(matrix+16)/65536;
    if (![a,b,c,d].every(value=>[-1,0,1].includes(value)) || Math.abs(a*d-b*c)!==1 || a*b+c*d!==0) invalid('MP4 未支持的画面变换');
    [width,height]=[Math.abs(a)*width+Math.abs(c)*height,Math.abs(b)*width+Math.abs(d)*height];
    const duration=timing(one(mediaChildren,'mdhd'),'mdhd');
    frames.push({width,height,duration});
  }
  if (!frames.length) invalid('MP4 没有可播放视频轨');
  const frame=frames.sort((a,b)=>b.width*b.height-a.width*a.height)[0];
  if (frame.duration<2 || frame.duration>300) quality('视频时长须为 2 至 300 秒');
  return {...dimensions(frame.width,frame.height),duration:frame.duration};
}

/** Inspect complete in-memory files; unsupported layouts remain pending instead of guessing. */
export function inspectHeroMedia(pathname, bytes, type) {
  if (typeof pathname!=='string' || !Buffer.isBuffer(bytes) || !['video','image'].includes(type) || !bytes.length ||
      bytes.length>(type==='video'?75_000_000:15_000_000)) invalid('输入或大小限制');
  const extension=pathname.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase();
  if (type==='video') {if(extension!=='mp4')invalid('仅支持已核验 MP4');return mp4(bytes);}
  if (['jpg','jpeg'].includes(extension)) return jpeg(bytes);
  if (extension==='png') return png(bytes);
  if (extension==='webp') return webp(bytes);
  invalid('未支持的图片格式');
}
