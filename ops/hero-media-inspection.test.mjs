import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inspectHeroMedia } from './hero-media-inspection.mjs';
import { makeJPEG, makePNG, makeWebP, makeMP4, pngChunk } from './hero-media-inspection-fixtures.mjs';
const reject=(pathname,bytes,type,code='HERO_MEDIA_INVALID')=>assert.throws(()=>inspectHeroMedia(pathname,bytes,type),error=>error.code===code);

test('JPEG baseline和progressive从SOF读取尺寸并要求扫描及完整结束',()=>{
 for(const progressive of [false,true])assert.deepEqual(inspectHeroMedia('/hero.jpg',makeJPEG({progressive}),'image'),{width:1280,height:720});
 const bytes=makeJPEG();reject('/hero.jpg',bytes.subarray(0,-1),'image');reject('/hero.jpg',bytes.subarray(0,-2),'image');
 const corrupt=Buffer.from(bytes);corrupt.writeUInt16BE(65535,4);reject('/hero.jpg',corrupt,'image');
 reject('/hero.jpg',makeJPEG({width:165,height:165}),'image','HERO_MEDIA_QUALITY');
});
test('PNG核对IHDR、所有CRC、完整zlib扫描数据和IEND',()=>{
 const bytes=makePNG();assert.deepEqual(inspectHeroMedia('/hero.png',bytes,'image'),{width:1280,height:720});
 reject('/hero.png',bytes.subarray(0,-1),'image');
 const corrupt=Buffer.from(bytes);corrupt[20]^=1;reject('/hero.png',corrupt,'image');
 const badCompressed=Buffer.concat([bytes.subarray(0,33),pngChunk('IDAT',Buffer.from('bad-stream')),pngChunk('IEND',Buffer.alloc(0))]);reject('/hero.png',badCompressed,'image');
 reject('/hero.png',makePNG({width:639,height:320}),'image','HERO_MEDIA_QUALITY');
});
test('WebP支持VP8、VP8L及VP8X，并核对RIFF与实际画面边界',()=>{
 for(const lossless of [false,true])for(const extended of [false,true])assert.deepEqual(inspectHeroMedia('/hero.webp',makeWebP({lossless,extended}),'image'),{width:1280,height:720});
 const bytes=makeWebP({extended:true});reject('/hero.webp',bytes.subarray(0,-1),'image');
 const mismatch=Buffer.from(bytes);mismatch.writeUIntLE(1500,24,3);reject('/hero.webp',mismatch,'image');
 const animated=Buffer.from(bytes);animated[20]|=2;reject('/hero.webp',animated,'image');
 reject('/hero.webp',makeWebP({width:640,height:319}),'image','HERO_MEDIA_QUALITY');
});
test('MP4只从bounded moov/trak视频轨读取tkhd画面和mdhd时长，支持v0/v1及扩展长度',()=>{
 for(const version of [0,1])for(const extended of [false,true])assert.deepEqual(inspectHeroMedia('/hero.mp4',makeMP4({duration:30.25,version,extended}),'video'),{width:1280,height:720,duration:30.25});
 assert.deepEqual(inspectHeroMedia('/hero.mp4',makeMP4({width:720,height:1280,rotate:true}),'video'),{width:1280,height:720,duration:30});
 reject('/hero.mp4',makeMP4({handler:'soun'}),'video');reject('/hero.mp4',makeMP4({enabled:false}),'video');
 const bytes=makeMP4();reject('/hero.mp4',bytes.subarray(0,-1),'video');reject('/hero.mp4',bytes.subarray(0,30),'video');
 const openEnded=Buffer.from(bytes);openEnded.writeUInt32BE(0,openEnded.length-40);reject('/hero.mp4',openEnded,'video');
});
test('画面至少640×320且视频时长2..300秒，边界有效，不支持格式保守拒绝',()=>{
 assert.deepEqual(inspectHeroMedia('/hero.mp4',makeMP4({width:640,height:320,duration:2}),'video'),{width:640,height:320,duration:2});
 assert.equal(inspectHeroMedia('/hero.mp4',makeMP4({duration:300}),'video').duration,300);
 for(const duration of [1.999,300.001])reject('/hero.mp4',makeMP4({duration}),'video','HERO_MEDIA_QUALITY');
 reject('/hero.mp4',makeMP4({width:639}),'video','HERO_MEDIA_QUALITY');
 reject('/hero.webp',Buffer.from('<html>challenge</html>'),'image');
 reject('/hero.webm',Buffer.from('1a45dfa3','hex'),'video');
 reject('/hero.jpg',makePNG(),'image');
 reject('/hero.mp4',new Uint8Array(10),'video');
});
