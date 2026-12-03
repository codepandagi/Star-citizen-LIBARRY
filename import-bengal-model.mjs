import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { MeshoptSimplifier } from './sources/model-tools/meshopt_simplifier.js';

const source='sources/bengal-review-20261104/Bengal-wiki.ctm';
const target='public/models/bengal.glb';
const bytes=fs.readFileSync(source);
if(bytes.toString('ascii',0,4)!=='OCTM')throw Error('Expected OpenCTM file');
const context=vm.createContext({console,Buffer});
for(const name of ['lzma','ctm'])vm.runInContext(fs.readFileSync(`sources/model-tools/${name}.js`,'utf8'),context);
const decoded=new context.CTM.File(new context.CTM.Stream(bytes));
const originalPositions=new Float32Array(decoded.body.vertices);
const originalIndices=new Uint32Array(decoded.body.indices);
const inputMin=[Infinity,Infinity,Infinity],inputMax=[-Infinity,-Infinity,-Infinity];
for(let i=0;i<originalPositions.length;i++){
  const value=originalPositions[i];if(!Number.isFinite(value))throw Error('Non-finite source vertex');
  inputMin[i%3]=Math.min(inputMin[i%3],value);inputMax[i%3]=Math.max(inputMax[i%3],value);
}
await MeshoptSimplifier.ready;
const positionalRemap=MeshoptSimplifier.generatePositionRemap(originalPositions,3);
for(let i=0;i<originalIndices.length;i++)originalIndices[i]=positionalRemap[originalIndices[i]];
const targetTriangles=600000,errorLimit=.0003;
const [simplified,error]=MeshoptSimplifier.simplify(originalIndices,originalPositions,3,targetTriangles*3,errorLimit,['Prune']);
const [compactRemap,vertexCount]=MeshoptSimplifier.compactMesh(simplified);
const vertices=new Float32Array(vertexCount*3);
const scale=990/(inputMax[1]-inputMin[1]);
for(let old=0;old<compactRemap.length;old++){
  const next=compactRemap[old];if(next===0xffffffff)continue;
  // Source is X-width/Y-length/Z-up; the viewer uses X-width/Y-up/Z-length.
  vertices[next*3]=(originalPositions[old*3]-(inputMin[0]+inputMax[0])/2)*scale;
  vertices[next*3+1]=(originalPositions[old*3+2]-inputMin[2])*scale;
  vertices[next*3+2]=(originalPositions[old*3+1]-(inputMin[1]+inputMax[1])/2)*scale;
}
// Y/Z swap reverses handedness; reverse winding to keep the original front faces.
for(let i=0;i<simplified.length;i+=3)[simplified[i+1],simplified[i+2]]=[simplified[i+2],simplified[i+1]];
const normals=new Float32Array(vertices.length),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
for(let i=0;i<vertices.length;i++){if(!Number.isFinite(vertices[i]))throw Error('Non-finite output vertex');min[i%3]=Math.min(min[i%3],vertices[i]);max[i%3]=Math.max(max[i%3],vertices[i]);}
let degenerate=0,validIndexCount=0;
const validIndices=new Uint32Array(simplified.length);
for(let i=0;i<simplified.length;i+=3){
  const a=simplified[i]*3,b=simplified[i+1]*3,c=simplified[i+2]*3;
  if(Math.max(a,b,c)>=vertices.length)throw Error('Invalid output index');
  const ux=vertices[b]-vertices[a],uy=vertices[b+1]-vertices[a+1],uz=vertices[b+2]-vertices[a+2];
  const vx=vertices[c]-vertices[a],vy=vertices[c+1]-vertices[a+1],vz=vertices[c+2]-vertices[a+2];
  const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
  if(Math.hypot(x,y,z)<1e-10){degenerate++;continue;}
  validIndices[validIndexCount++]=simplified[i];validIndices[validIndexCount++]=simplified[i+1];validIndices[validIndexCount++]=simplified[i+2];
  for(const at of [a,b,c]){normals[at]+=x;normals[at+1]+=y;normals[at+2]+=z;}
}
for(let i=0;i<normals.length;i+=3){const length=Math.hypot(normals[i],normals[i+1],normals[i+2]);if(length){normals[i]/=length;normals[i+1]/=length;normals[i+2]/=length;}else{normals[i+1]=1;}}
const outputIndices=validIndices.subarray(0,validIndexCount);
const arrays=[vertices,normals,outputIndices],bin=Buffer.concat(arrays.map(a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength)));let offset=0;
const bufferViews=arrays.map(a=>{const out={buffer:0,byteOffset:offset,byteLength:a.byteLength};offset+=a.byteLength;return out;});
const doc={asset:{version:'2.0',generator:'DSA historical RSI OpenCTM conversion; meshoptimizer 1.3.0',copyright:'Roberts Space Industries International Ltd.; Cloud Imperium Games Fan Use License',extras:{source:'https://cdn.star-citizen.wiki/images/3/32/RSI_Bengal_Carrier.ctm',sourceDate:'2016-10-24',checkedOn:'2026-11-04',scope:'Historical display exterior; not current collision, cargo or interior geometry'}},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0,name:'RSI Bengal Carrier — historical display exterior'}],meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1},indices:2,material:0}]}],materials:[{name:'Untextured display material',pbrMetallicRoughness:{baseColorFactor:[.57,.66,.72,1],metallicFactor:.2,roughnessFactor:.74},doubleSided:true}],buffers:[{byteLength:bin.length}],bufferViews,accessors:[{bufferView:0,componentType:5126,count:vertexCount,type:'VEC3',min,max},{bufferView:1,componentType:5126,count:vertexCount,type:'VEC3'},{bufferView:2,componentType:5125,count:outputIndices.length,type:'SCALAR'}]};
const json=Buffer.from(JSON.stringify(doc)),padding=Buffer.alloc((4-json.length%4)%4,32),head=Buffer.alloc(20),binaryHead=Buffer.alloc(8);
head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(28+json.length+padding.length+bin.length,8);head.writeUInt32LE(json.length+padding.length,12);head.writeUInt32LE(0x4e4f534a,16);binaryHead.writeUInt32LE(bin.length);binaryHead.writeUInt32LE(0x004e4942,4);
const output=Buffer.concat([head,json,padding,binaryHead,bin]);
fs.mkdirSync('work/before-bengal-model-20261104',{recursive:true});
if(fs.existsSync(target)&&!fs.existsSync('work/before-bengal-model-20261104/bengal.glb'))fs.copyFileSync(target,'work/before-bengal-model-20261104/bengal.glb');
fs.writeFileSync(target,output);
const report={source,source_sha256:crypto.createHash('sha256').update(bytes).digest('hex'),source_bytes:bytes.length,source_vertices:originalPositions.length/3,source_triangles:originalIndices.length/3,source_bounds:{min:inputMin,max:inputMax},source_axes:'X=width, Y=length, Z=up',conversion_axes:'X=width, Y=up, Z=length',uniform_length_calibration_m:990,uniform_scale:scale,simplification:{library:'meshoptimizer 1.3.0',target_triangles:targetTriangles,relative_error_limit:errorLimit,result_relative_error:error,estimated_error_m:error*MeshoptSimplifier.getScale(originalPositions,3)*scale,flags:['Prune'],note:'Topology-aware simplification, source positions retained; untextured exterior display only'},output:target,output_bytes:output.length,output_sha256:crypto.createHash('sha256').update(output).digest('hex'),output_vertices:vertexCount,output_triangles:outputIndices.length/3,removed_degenerate_triangles:degenerate,output_bounds:{min,max},display_dimensions_m:{width:max[0]-min[0],height:max[1]-min[1],length:max[2]-min[2]}};
fs.writeFileSync('work/bengal-conversion-report-20261104.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
