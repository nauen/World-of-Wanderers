/** Original procedural environmental audio; no samples, music or third-party assets. */
const clamp=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x));
function generator(seed){let state=seed>>>0;return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};}
export function makeNoise(length,seed=421){
 if(!Number.isSafeInteger(length)||length<1||length>1e6)throw new RangeError('Invalid sample count');
 const rand=generator(seed),array=new Float32Array(length);
 for(let i=0;i<length;i++)array[i]=rand()*2-1;
 return array;
}
export function createSoundscape(){
 let ctx=null,master=null,windGain=null,waterGain=null,windFilter=null,enabled=true,footTimer=0,ambientTimer=4,step=0;
 const rand=generator(8831);
 function noiseBuffer(seconds,seed){
  const n=Math.floor(ctx.sampleRate*seconds),buf=ctx.createBuffer(1,n,ctx.sampleRate);
  buf.getChannelData(0).set(makeNoise(n,seed));return buf;
 }
 function noiseLoop(type,frequency,q,gain){
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),level=ctx.createGain();
  src.buffer=noiseBuffer(4,Math.floor(rand()*1e8));src.loop=true;filter.type=type;filter.frequency.value=frequency;filter.Q.value=q;
  level.gain.value=gain;src.connect(filter).connect(level).connect(master);src.start();return {level,filter};
 }
 function start(){
  const C=globalThis.AudioContext||globalThis.webkitAudioContext;
  if(!C)return false;
  try{
   if(!ctx){
    ctx=new C();master=ctx.createGain();master.gain.value=enabled?.45:0;
    const compressor=ctx.createDynamicsCompressor();master.connect(compressor).connect(ctx.destination);
    const wind=noiseLoop('lowpass',310,.6,.04),water=noiseLoop('bandpass',890,.65,0);
    windGain=wind.level;windFilter=wind.filter;waterGain=water.level;
   }
   if(ctx.state==='suspended')ctx.resume().catch(()=>{});
   return true;
  }catch{return false;}
 }
 function toggle(){enabled=!enabled;if(master)master.gain.setTargetAtTime(enabled?.45:0,ctx.currentTime,.08);return enabled;}
 function burst(duration,frequency,volume,kind='lowpass'){
  if(!ctx||ctx.state!=='running'||!enabled)return;
  const time=ctx.currentTime,src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
  src.buffer=noiseBuffer(duration,Math.floor(rand()*1e8));filter.type=kind;filter.frequency.value=frequency;filter.Q.value=.85;
  gain.gain.setValueAtTime(.0001,time);gain.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),time+.015);gain.gain.exponentialRampToValueAtTime(.0001,time+duration);
  src.connect(filter).connect(gain).connect(master);src.start(time);src.stop(time+duration);
 }
 function chirp(from,to,duration,volume,type='sine',delay=0){
  if(!ctx||ctx.state!=='running'||!enabled)return;
  const t=ctx.currentTime+delay,osc=ctx.createOscillator(),gain=ctx.createGain();
  osc.type=type;osc.frequency.setValueAtTime(from,t);osc.frequency.exponentialRampToValueAtTime(to,t+duration*.8);
  gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+duration*.18);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  osc.connect(gain).connect(master);osc.start(t);osc.stop(t+duration);
 }
 function effect(name){
  if(name==='wood'){burst(.12,750,.13);chirp(160,105,.12,.06,'triangle');}
  else if(name==='stone'){burst(.1,1400,.14,'bandpass');chirp(380,190,.09,.07,'triangle');}
  else if(name==='craft'||name==='build'){burst(.16,550,.12);chirp(190,95,.18,.065,'triangle');}
  else if(name==='coin'){chirp(1650,1100,.11,.045,'triangle');chirp(2200,1650,.15,.035,'sine',.055);}
  else if(name==='shear'){burst(.22,2700,.07,'highpass');chirp(250,220,.25,.028,'triangle');}
  else if(name==='feed'){chirp(260,190,.28,.045,'triangle');burst(.19,1300,.035,'bandpass');}
  else if(name==='birth'){chirp(660,870,.18,.035);chirp(880,1100,.2,.03,'sine',.17);}
 }
 function update(dt,{moving=false,sprinting=false,surface='grass',waterDistance=100,daylight=1}={}){
  if(!ctx||ctx.state!=='running'||!enabled)return;
  const time=ctx.currentTime;
  windGain.gain.setTargetAtTime(.028+(1-daylight)*.012+.009*Math.sin(time*.4),time,.6);
  windFilter.frequency.setTargetAtTime(240+80*Math.sin(time*.32)+daylight*70,time,.7);
  waterGain.gain.setTargetAtTime(.085*clamp(1-waterDistance/16),time,.25);
  footTimer-=dt;
  if(moving&&footTimer<=0){footTimer=sprinting?.29:.46;step++;
   const frequencies={grass:620,path:1100,bridge:380};
   burst(sprinting?.15:.12,(frequencies[surface]||620)*(step%2?.9:1.1),sprinting?.105:.065,surface==='path'?'bandpass':'lowpass');
   if(surface==='bridge')chirp(145,90,.12,.035,'triangle');
  }else if(!moving)footTimer=Math.min(footTimer,.05);
  ambientTimer-=dt;
  if(ambientTimer<=0){
   ambientTimer=5+rand()*12;
   if(daylight>.45){const f=1200+rand()*900;chirp(f,f*1.35,.12,.018);chirp(f*1.2,f*.86,.17,.014,'sine',.15);}
  }
 }
 return {start,toggle,effect,update,get enabled(){return enabled;}};
}
