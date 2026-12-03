export function posterDay(time=Date.now()){return Math.floor((Number(time)+8*60*60*1000)/86400000);}
export function firstPosterIndex(length,time=Date.now()){if(!Number.isInteger(length)||length<1)return 0;return ((posterDay(time)%length)+length)%length;}
export function nextPosterIndex(index,direction,length){return ((index+direction)%length+length)%length;}
