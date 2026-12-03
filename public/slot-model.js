export function matchesSlot(slot,item){
 if(slot.editable!==true)return {match:false,reason:'源槽位未标为可编辑'};
 if(!Number.isFinite(item.size)||!Number.isFinite(slot.min_size)||!Number.isFinite(slot.max_size)||item.size<slot.min_size||item.size>slot.max_size)return {match:false,reason:'尺寸不符或未提供'};
 const types=slot.compatible_types?.length?slot.compatible_types:[{type:slot.type,sub_types:[]}];const t=types.find(x=>x.type===item.type);if(!t)return {match:false,reason:'类型不符'};
 const unknownSub=!item.sub_type||item.sub_type==='UNDEFINED';if(t.sub_types?.length&&!unknownSub&&!t.sub_types.includes(item.sub_type))return {match:false,reason:'子类型不符'};
 const tags=new Set((item.tags||[]).map(x=>String(x).toLowerCase()));if((slot.required_tags||[]).some(x=>!tags.has(String(x).toLowerCase())))return {match:false,reason:'未满足源槽位要求标签'};
 if(slot.game_version&&item.game_version&&slot.game_version!==item.game_version)return {match:false,reason:'版本不一致'};
 return {match:true,confidence:'尺寸与类型匹配候选，仍需游戏内核验',subtype_unknown:!!(unknownSub&&t.sub_types?.length)};
}
