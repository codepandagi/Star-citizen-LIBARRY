export function hangarPhase(s,now=Date.now()){
 const a=s?.adminSettings,up=Number(a?.powerUpDuration)*60000,down=Number(a?.powerDownDuration)*60000,cool=Number(a?.cooldownDuration)*60000;
 if(!s?.isRunning||!Number.isFinite(s.startTime)||now<s.startTime||![up,down,cool].every(x=>Number.isFinite(x)&&x>0))return {phase:'unknown',label:'计时不可用'};
 const elapsed=(now-s.startTime)%(5*up+5*down+cool);let phase,label,remaining,leds;
 if(elapsed<5*up){phase='charging';label='充能中';remaining=5*up-elapsed;leds=Math.floor(elapsed/up);}
 else if(elapsed<5*up+5*down){phase='open';label='预计开放';remaining=5*up+5*down-elapsed;leds=5-Math.floor((elapsed-5*up)/down);}
 else{phase='cooldown';label='冷却中';remaining=5*up+5*down+cool-elapsed;leds=0;}
 return {phase,label,leds,next_change:new Date(now+remaining).toISOString(),anchor:s.lastUpdateTimeString||null,cycle_minutes:(5*up+5*down+cool)/60000};
}
export function hangarAnimation(phase,now=Date.now()){const remaining=Math.max(0,Date.parse(phase.next_change)-now);if(phase.phase==='charging'&&remaining<=30*60000)return {state:'approaching',intensity:1};if(phase.phase==='open')return remaining<=10*60000?{state:'fading',intensity:remaining/(10*60000)}:{state:'lit',intensity:1};return {state:'off',intensity:0};}

// NTP-style midpoint calibration excludes server processing (including an upstream
// fetch) when both server timestamps are available. It does not alter source anchors.
export function hangarServerOffset(serverTime,sentAt,receivedAt=Date.now(),serverReceivedAt=null){
 const sent=Number(sentAt),received=Number(receivedAt),serverSent=Date.parse(serverTime),serverReceived=Date.parse(serverReceivedAt);
 const roundTrip=received-sent;
 if(![sent,received,serverSent].every(Number.isFinite)||roundTrip<0||roundTrip>30000)return 0;
 if(Number.isFinite(serverReceived)&&serverReceived<=serverSent&&serverSent-serverReceived<=roundTrip){
  return ((serverReceived-sent)+(serverSent-received))/2;
 }
 return serverSent-(sent+received)/2;
}
