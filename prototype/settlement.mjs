/** Shared village simulation. No renderer or wall-clock dependency. */
const names=['Ada','Borin','Mira','Edwin','Sella','Tomas','Iris','Hugo'];
export const ACTIVITIES=Object.freeze({
 sleep:'Schlafen',rest:'Ausruhen',eat:'Essen',hungry:'Nahrung suchen',
 farm:'Feldarbeit',wood:'Holz sammeln',stone:'Stein gewinnen',craft:'Bretter fertigen',
 repair:'Gebäude instand halten',social:'Austausch auf dem Dorfplatz'
});
const goods={farm:'grain',wood:'wood',stone:'stone',craft:'plank'};
const target={grain:24,wood:18,stone:12,plank:8};
const clamp=(n,lo=0,hi=100)=>Math.min(hi,Math.max(lo,n));
export function createSettlement(){
 return {hour:0,condition:85,log:[],agents:names.map((name,i)=>({
  id:i,name,hunger:12+i*3,energy:85+i,activity:'social',target:null,
  skills:{farm:30+(i*17)%65,wood:30+(i*29+10)%65,stone:30+(i*23+20)%65,craft:30+(i*37+30)%65}
 }))};
}
function event(s,agent,activity,delta){
 s.log.push({hour:s.hour,agent:agent.id,activity,delta});
 if(s.log.length>60)s.log.shift();
}
const suitable=(resources,type)=>resources.filter(r=>r.type===type&&r.npcAccess!==false&&Number.isInteger(r.stock)&&r.stock>0);
export function chooseActivity(agent,settlement,market,resources,season,hour){
 if(hour<6||hour>=22)return 'sleep';
 if(agent.hunger>=36&&market.stock.grain>0)return 'eat';
 if(agent.energy<24)return 'rest';
 if(agent.hunger>=85&&season===3)return 'hungry';
 if(hour>=19)return 'social';
 // Each worker compares local shortages and their own learned proficiency.
 const options=[];
 for(const [job,good] of Object.entries(goods)){
  if(job==='farm'&&season===3)continue;
  if(job==='wood'&&!suitable(resources,'tree').length)continue;
  if(job==='stone'&&!suitable(resources,'rock').length)continue;
  if(job==='craft'&&(market.stock.wood<2||market.stock.stone<1))continue;
  const shortage=clamp(1-market.stock[good]/target[good],0,1.5);
  const priority=shortage*90+agent.skills[job]*.3+(job==='farm'&&agent.hunger>=36?45:0);
  options.push([job,priority]);
 }
 if(settlement.condition<85&&market.stock.plank>0)options.push(['repair',(100-settlement.condition)*2]);
 options.sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
 return options[0]?.[1]>20?options[0][0]:'social';
}
export function stepSettlement(s,market,resources,season,hour){
 if(!Number.isInteger(hour)||hour<0||hour>=24||!Number.isInteger(season)||season<0||season>3)throw new RangeError('Invalid time');
 s.hour++;
 if(hour===0){
  market.tick++;
  // Village households periodically purchase fabric; a communal loom converts raw wool.
  if(market.stock.cloth>0)market.stock.cloth--;
  if(market.stock.wool>=2&&market.stock.cloth<3){market.stock.wool-=2;market.stock.cloth++;}
  s.condition=Math.max(0,s.condition-4);
  // Renewable timber, but mined stone is finite.
  if(market.tick%3===0)for(const r of resources)if(r.type==='tree')r.stock=Math.min(3,r.stock+1);
 }
 // Rotate decision order so the same resident does not always get scarce food first.
 for(let offset=0;offset<s.agents.length;offset++){
  const a=s.agents[(offset+s.hour)%s.agents.length];
  a.hunger=clamp(a.hunger+3);
  const activity=chooseActivity(a,s,market,resources,season,hour);
  a.activity=activity;a.target=null;
  if(activity==='sleep'||activity==='rest'){a.energy=clamp(a.energy+(activity==='sleep'?14:9));continue;}
  if(activity==='eat'){market.stock.grain--;a.hunger=clamp(a.hunger-38);event(s,a,activity,{grain:-1});continue;}
  if(activity==='social'||activity==='hungry'){a.energy=clamp(a.energy+2);continue;}
  a.energy=clamp(a.energy-6-(a.hunger>65?3:0));
  const resourceType=activity==='wood'?'tree':activity==='stone'?'rock':null;
  const source=resourceType?suitable(resources,resourceType)[0]:null;
  if(source)a.target=source.id;
  // A work shift yields something every two simulated hours; no production without inputs.
  if((hour+a.id)%2!==0)continue;
  let delta={};
  if(activity==='farm'){
   const yieldAmount=season===2?3:season===1?2:1;
   market.stock.grain+=yieldAmount;delta={grain:yieldAmount};
  }else if(resourceType&&source){
   source.stock--;market.stock[activity]++;delta={[activity]:1};
  }else if(activity==='craft'&&market.stock.wood>=2&&market.stock.stone>=1){
   market.stock.wood-=2;market.stock.stone--;market.stock.plank++;delta={wood:-2,stone:-1,plank:1};
  }else if(activity==='repair'&&market.stock.plank>0){
   market.stock.plank--;s.condition=clamp(s.condition+8);delta={plank:-1};
  }
  if(Object.keys(delta).length){
   if(Object.hasOwn(a.skills,activity))a.skills[activity]=clamp(a.skills[activity]+.2);
   event(s,a,activity,delta);
  }
 }
 return s;
}
export function settlementSummary(s){
 const average=key=>Math.round(s.agents.reduce((n,a)=>n+a[key],0)/Math.max(1,s.agents.length));
 return {population:s.agents.length,hunger:average('hunger'),energy:average('energy'),condition:s.condition};
}
