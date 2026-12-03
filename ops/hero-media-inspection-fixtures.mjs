// Structural fixtures for header inspection, not actual codec/playback fixtures.
import { deflateSync } from 'node:zlib';
export function makeJPEG({width=1280,height=720,progressive=false}={}) {
 const frame=Buffer.alloc(17);frame.writeUInt16BE(17);frame[2]=8;frame.writeUInt16BE(height,3);frame.writeUInt16BE(width,5);frame[7]=3;
 for(let i=0;i<3;i++){frame[8+i*3]=i+1;frame[9+i*3]=0x11;}
 const scan=Buffer.from('000c03010002000300003f00','hex');
 return Buffer.concat([Buffer.from([0xff,0xd8,0xff,progressive?0xc2:0xc0]),frame,Buffer.from([0xff,0xda]),scan,Buffer.from('1122ff0033ffd9','hex')]);
}
const crcTable=Array.from({length:256},(_,value)=>{for(let bit=0;bit<8;bit++)value=value&1?0xedb88320^value>>>1:value>>>1;return value>>>0});
function crc32(data){let value=0xffffffff;for(const byte of data)value=crcTable[(value^byte)&255]^value>>>8;return(value^0xffffffff)>>>0}
export function pngChunk(kind,data){const chunk=Buffer.alloc(data.length+12);chunk.writeUInt32BE(data.length);chunk.write(kind,4,'ascii');data.copy(chunk,8);chunk.writeUInt32BE(crc32(chunk.subarray(4,-4)),chunk.length-4);return chunk}
export function makePNG({width=1280,height=720}={}){
 const header=Buffer.alloc(13);header.writeUInt32BE(width);header.writeUInt32BE(height,4);header[8]=8;header[9]=2;
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),pngChunk('IHDR',header),pngChunk('IDAT',deflateSync(Buffer.alloc((width*3+1)*height))),pngChunk('IEND',Buffer.alloc(0))]);
}
function webpChunk(kind,data){const chunk=Buffer.alloc(8+data.length+(data.length%2));chunk.write(kind,0,'ascii');chunk.writeUInt32LE(data.length,4);data.copy(chunk,8);return chunk}
export function makeWebP({width=1280,height=720,lossless=false,extended=false}={}){
 let frame;
 if(lossless){frame=Buffer.alloc(7);frame[0]=0x2f;frame.writeUInt32LE(((width-1)|((height-1)<<14))>>>0,1);}
 else{frame=Buffer.alloc(12);frame.writeUIntLE((8<<5)|0x10,0,3);Buffer.from('9d012a','hex').copy(frame,3);frame.writeUInt16LE(width,6);frame.writeUInt16LE(height,8);}
 const chunks=[];
 if(extended){const canvas=Buffer.alloc(10);canvas.writeUIntLE(width-1,4,3);canvas.writeUIntLE(height-1,7,3);chunks.push(webpChunk('VP8X',canvas));}
 chunks.push(webpChunk(lossless?'VP8L':'VP8 ',frame));
 const data=Buffer.concat([Buffer.from('WEBP'),...chunks]),header=Buffer.alloc(8);header.write('RIFF');header.writeUInt32LE(data.length,4);return Buffer.concat([header,data]);
}
export function mp4Box(kind,data,{extended=false}={}){const header=Buffer.alloc(extended?16:8);header.writeUInt32BE(extended?1:header.length+data.length);header.write(kind,4,'latin1');if(extended)header.writeBigUInt64BE(BigInt(header.length+data.length),8);return Buffer.concat([header,data]);}
export function makeMP4({width=1280,height=720,duration=30,version=0,rotate=false,enabled=true,handler='vide',extended=false}={}){
 const movie=Buffer.alloc(version===0?100:112);movie[0]=version;movie.writeUInt32BE(1000,version===0?12:20);
 if(version===0)movie.writeUInt32BE(Math.round(duration*1000),16);else movie.writeBigUInt64BE(BigInt(Math.round(duration*1000)),24);
 const track=Buffer.alloc(version===0?84:96);track[0]=version;track.writeUIntBE(enabled?1:0,1,3);
 track.writeUInt32BE(width*65536,version===0?76:88);track.writeUInt32BE(height*65536,version===0?80:92);
 const matrix=version===0?40:52;track.writeInt32BE(rotate?0:65536,matrix);track.writeInt32BE(rotate?65536:0,matrix+4);
 track.writeInt32BE(rotate?-65536:0,matrix+12);track.writeInt32BE(rotate?0:65536,matrix+16);track.writeInt32BE(0x40000000,matrix+32);
 const timing=Buffer.alloc(version===0?24:36);timing[0]=version;timing.writeUInt32BE(1000,version===0?12:20);
 if(version===0)timing.writeUInt32BE(Math.round(duration*1000),16);else timing.writeBigUInt64BE(BigInt(Math.round(duration*1000)),24);
 const hdlr=Buffer.alloc(24);hdlr.write(handler,8,'ascii');
 const mdia=mp4Box('mdia',Buffer.concat([mp4Box('mdhd',timing),mp4Box('hdlr',hdlr)]));
 const trak=mp4Box('trak',Buffer.concat([mp4Box('tkhd',track),mdia]));
 return Buffer.concat([mp4Box('ftyp',Buffer.from('69736f6d0000020069736f6d69736f32617663316d703431','hex')),
  mp4Box('moov',Buffer.concat([mp4Box('mvhd',movie),trak])),mp4Box('mdat',Buffer.alloc(32),{extended})]);
}
