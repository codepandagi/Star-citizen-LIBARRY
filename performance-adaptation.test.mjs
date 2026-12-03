import {test} from 'node:test';
import assert from 'node:assert/strict';
import {qualityFactors,applyQuality} from './public/crafting-model.js';
import {fittingReport,fittingQualityBreakdown,compareReports,compareCSV} from './public/fitting-report.js';
import {selectHeroVariant,heroDisplaySize} from './public/hero-fit.js';
import fs from 'node:fs';
const net={usage:{power:{min:1,max:2}},states:[{name:'Online',deltas:[{type:'Consumption',resource:'Power',rate:2,minimum_fraction:.5}]}]};
const item={name:'Shield',type:'Shield',size:1,profile:{shield:{max_health:100,regen_rate:10},resource_network:net}};
const slots=[{id:'s',type:'Shield',path:'shield',editable:true,min_size:1,max_size:1,current:item}];
const ship={name:'fixture',raw:{power:{generation_segments:10},shield:{hp:100,regeneration:10},health:800,armor:{health:300},signature:{ir_shields:500,em_shields:1000},cross_section:{length:10,width:20,height:30},cross_section_max:30}};
const metric=(r,id)=>r.metrics.find(m=>m.id===id);
const aspect={quality:1000,initial_quality:500,modifiers:[{property_key:'shield_maxhealth',value_segments:[{quality_min:0,quality_max:1000,modifier_at_start:1,modifier_at_end:2}]}]};
test('材料分段品质经组件进入护盾汇总，源数据不变、重复计算不累加',()=>{const before=JSON.stringify({ship,slots,aspect});const upgraded=applyQuality(item,qualityFactors([aspect],new Set([0])));const a=fittingReport(ship,slots),b=fittingReport(ship,slots,{s:upgraded});assert(Math.abs(metric(b,'shield').value-400/3)<1e-8);assert(Math.abs(compareReports(a,b).find(m=>m.id==='shield').delta-100/3)<1e-8);assert.deepEqual(b,fittingReport(ship,slots,{s:upgraded}));assert.equal(JSON.stringify({ship,slots,aspect}),before);assert.equal(metric(b,'cooling_margin'),undefined);});
test('更换型号后品质与关闭仅作用于指定挂点，船体/CS不随电量缩放',()=>{const replacement=applyQuality({...item,profile:{...item.profile,shield:{max_health:200,regen_rate:20}}},{shield_maxhealth:1.5});const b=fittingReport(ship,slots,{s:replacement},{s:{enabled:false}});assert.equal(metric(b,'shield').value,0);assert.equal(metric(b,'health').value,800);assert.equal(metric(b,'cs').value,30);assert.equal(metric(b,'ir').value,500);assert.equal(metric(b,'ir').complete,false);});
test('调电量保持额定参考，零供电停止护盾，正值低于启动门槛有明确状态',()=>{
 const reduced=fittingReport(ship,slots,{}, {s:{allocation:1}});
 assert.equal(metric(reduced,'shield').value,100);
 assert.equal(metric(reduced,'shield').complete,false);
 const off=fittingReport(ship,slots,{}, {s:{allocation:0}});
 assert.equal(metric(off,'shield').value,0);
 assert(!off.constraints.some(row=>row.label.includes('启动供电')));
 assert.equal(fittingReport(ship,slots,{}, {s:{allocation:0.5}}).status,'不可行');
});
test('品质差值以同一替换型号的基础参数为准，供电状态保持一致',()=>{
 const alternative={...item,profile:{...item.profile,shield:{max_health:200,regen_rate:20}}};
 for(const [factor,delta] of [[1.5,100],[0.8,-40]]){
  const replacement={s:applyQuality(alternative,{shield_maxhealth:factor})};
  const active=fittingReport(ship,slots,replacement);
  assert.deepEqual(fittingQualityBreakdown(active,ship,slots,replacement,{}).get('shield'),{base:200,delta,complete:true});
  assert.equal(metric(active,'shield').value,200+delta);
  assert.equal(replacement.s.profile.shield.max_health,200+delta);
  const off={s:{allocation:0}};
  assert.equal(fittingQualityBreakdown(fittingReport(ship,slots,replacement,off),ship,slots,replacement,off).has('shield'),false);
 }
});
test('未知发电不等于断电，缺失结果与CSV不伪造为零',()=>{const a=fittingReport({raw:{shield:{hp:100}}},slots);assert.equal(metric(a,'power').value,null);assert.equal(metric(a,'shield').value,100);assert.equal(metric(a,'shield').complete,false);assert.equal(metric(a,'power_margin'),undefined);assert(compareCSV(a,a).includes('未收录'));});
test('五档屏幕自动选素材且锐利层永不放大',()=>{const d=JSON.parse(fs.readFileSync('public/posters.json','utf8'));for(const width of [3840,2560,1920,1366,390])for(const v of d.videos.explore){const variant=selectHeroVariant(v,width,true);assert.equal(variant.width,width<=1280?1280:1920);assert.equal(variant.type,width<=1280?'video/mp4':'video/webm');const size=heroDisplaySize(width,width<=900?Math.max(300,Math.min(width*.62,460)):Math.max(360,Math.min(width*.42,820)),variant.width,variant.height);assert(size.scale<=1);assert(fs.existsSync('public'+variant.src));}assert.equal(selectHeroVariant(d.videos.explore[0],1920,false).type,'video/mp4');});
