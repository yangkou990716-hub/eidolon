let ac,master,rev,noise,amb,current=0,next=0,step=0;
export let muted=false;
function gain(vol,pipe){
 let a=ac.createGain();a.gain.value=vol;a.connect(pipe||master);return a
}
function env(node,t,delay,vol,d){
 let a=gain(.0001);a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(vol,t+delay);a.gain.exponentialRampToValueAtTime(.0001,t+d);node.connect(a);node.start(t);node.stop(t+d+.05);return a
}
function tone(f,delay,v,d,attack=.008,fall=1,amount=.33){
 let node=ac.createOscillator(),t=ac.currentTime+delay;
 node.frequency.setValueAtTime(f,t);node.frequency.exponentialRampToValueAtTime(f*fall,t+d);
 let a=env(node,t,attack,v,d);
 if(amount)a.connect(gain(amount,rev))
}
function air(freq,q){
 let band=ac.createBiquadFilter();band.type='bandpass';band.frequency.value=freq;band.Q.value=q;
 let n=ac.createBufferSource();n.buffer=noise;n.loop=true;n.connect(band);n.start(0,Math.random()*3);
 return {n,band}
}
function sand(freq,d,v,delay=0,attack=.023,q=.67){
 let {n,band}=air(freq,q),a=gain(.0001),t=ac.currentTime+delay;
 band.connect(a);a.connect(gain(.28,rev));a.gain.setValueAtTime(.0001,t);
 a.gain.exponentialRampToValueAtTime(v,t+attack);a.gain.exponentialRampToValueAtTime(.0001,t+d);
 band.frequency.exponentialRampToValueAtTime(freq*.4,t+d);n.stop(t+d)
}
export function start(){
 try{
 if(ac){ac.resume();return}
 ac=new (window.AudioContext||window.webkitAudioContext)();ac.resume();
 let out=ac.createDynamicsCompressor();out.connect(ac.destination);master=gain(muted?0:.62,out);
 let sr=ac.sampleRate;
 noise=ac.createBuffer(1,sr*5,sr);let a=noise.getChannelData(0);
 for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
 let impulse=ac.createBuffer(2,sr*3.8,sr);
 for(let j=0;j<2;j++){let b=impulse.getChannelData(j);
 for(let i=0;i<b.length;i++)b[i]=(Math.random()*2-1)*Math.pow(1-i/b.length,5.1)*(i<sr*.029?.02:1)}
 rev=ac.createConvolver();rev.buffer=impulse;rev.connect(gain(.71));
 amb=air(380,.71);amb.band.connect(gain(.154));air(87,.78).band.connect(gain(.23));
 bell(146.83,0,.091)
 }catch{ac=null}
}
export function mute(){muted=!muted;if(ac)master.gain.setTargetAtTime(muted?0:.62,ac.currentTime,.031)}
export function pause(stop){if(ac)stop?ac.suspend():ac.resume()}
export function bell(f=293.66,delay=0,v=.09){
 if(!ac)return;
 for(let [k,w] of [[1,1],[2.004,.32],[3.008,.19],[4.237,.082],[6.67,.036]])tone(f*k,delay,v*w,6.8/Math.sqrt(k),.022,1,.95)
}
export function motion(d=2.34,large=false){
 if(!ac)return;
 let size=large?1.5:1;
 sand(214,d+.3,.42*size,0,d*.39);
 sand(1020,d,.064*size,.14,d*.37,1.3);
 tone(42,.03,.144*size,d+.3,d*.42,1.21,.72);
 tone(76,.06,.082,d,d*.26,.87);
 for(let i=0;i<d*4;i++){
 let q=i/(d*4);
 sand(474+Math.random()*117,.28,.081+.11*Math.sin(q*Math.PI),d*(Math.acos(1-2*q)/Math.PI)*.88,.008,1.67)
 }
 for(let t of [.04,d-.168]){
 sand(162,1.35,.71,t);sand(1340,.49,.097,t+.027);
 tone(78,t,.24,1.66,.012,.49);tone(289,t,.043,2.07,.004,.98,.9)
 }
 if(large){bell(110,.6);bell(164.81,2.4)}
}
export function update(t,phase,speed,turn,roll){
 if(!ac)return;
 amb.band.frequency.value=385+91*Math.sin(t*.207)+62*Math.sin(t*.55)+roll*145;
 if(speed>.003&&!turn){
 step-=speed;
 if(step<=0){step=1;sand(396+Math.random()*76,.224,.155);tone(123+Math.random()*13,0,.028,.181,.005,.55)}
 }
 if(ac.currentTime>next||phase!==current){
 let chord=[[73.42,110,146.83,220,329.63],[65.41,98,146.83,196,293.66],[55,82.41,110,164.81,246.94],[73.42,110,185,220,293.66],[73.42,110,164.81,220,329.63],[55,82.41,123.47,164.81,220],[61.74,92.5,138.59,185,246.94],[87.31,130.81,164.81,220,329.63],[49,73.42,110,146.83,220]][phase];
 chord.forEach((f,i)=>{tone(f,i*.77,.039*(1-i*.137),11+i,3.8,1,.68);tone(f*1.004,i*.87,.017,12.6,4.7,1,.5)});
 if(Math.random()>.28)bell(chord[2+Math.floor(Math.random()*3)]*2,Math.random()*3,.024);
 current=phase;next=ac.currentTime+8+Math.random()*4
 }}


const timbres={
 vault:'orbit',swing:'slide',balance:'lift',hinge:'wheel',final:'screw',link:'slide',
 duet:'slide',house:'orbit',pour:'leaf',switch:'slide',reflection:'leaf',model:'orbit'
}
const rates={slide:198,lift:123,screw:164,leaf:329,orbit:92,wheel:110}
export function coupling(kind,pan,d){
 if(!ac||!Number.isFinite(pan)||!Number.isFinite(d)||d<=0)return
 kind=timbres[kind]??kind
 const rate=rates[kind]
 if(!Number.isFinite(rate))return
 let p=ac.createStereoPanner?.()||gain(.85);
 if(p.pan){p.pan.value=Math.max(-.9,Math.min(.9,pan));p.connect(master)}
 for(let j=0;j<4;j++){
 let k=ac.currentTime+d*(.09+.71*j/3),n=ac.createOscillator();n.frequency.value=rate*(1+.504*j);
 let a=env(n,k,.013,.049,1.29);a.disconnect();a.connect(p);a.connect(gain(.6,rev))
 }
 if(kind==='leaf')sand(1730,1.7,.097,.31,.53);
 if(kind==='screw'||kind==='lift')bell(rate*2,d-.15,.064)
}
// A small travelling lamp has a short, dry latch. Across the gap the
// keeper's heavier bronze latch answers in a lower register, two taps with
// the same interval. Both sounds follow the actual gesture, not a loop.
export function lampClick(far=false){
 if(!ac||muted)return
 const f=far?392:587.33
 tone(f,0,far?.039:.05,far?.84:.30,.01,.985,far?.83:.16)
 tone(f*2.73,.009,.016,.19,.011,.96,.23)
 sand(f*2.5,.105,.043,0,.012,2.1)
}
export function seamSound(){
 if(!ac||muted)return
 // Cloth slipping down over new metal, not an extra bell for the puzzle.
 sand(1160,.30,.044,0,.075,1.26)
 tone(349.23,.11,.038,.35,.016,.957,.28)
}
export function memory(i){
 let f=[220,164.81,185,261.63,146.83][i];
 [1,1.5,2,2.5,3].forEach((k,j)=>bell(f*k,.34*j,.077-j*.009))
}
let waterBed
export function river(distance,awake,dt){
 if(!ac)return
 if(!waterBed){
  let source=air(1680,.54),a=gain(.0001)
  source.band.connect(a);waterBed=a
 }
 waterBed.gain.setTargetAtTime(.0001+(1-distance)**2*(awake?.21:.095),ac.currentTime,.24)
}

// Sustained machinery is intentionally absent from the west gallery.
let lastTone=0
export function resonance(t,z,state,moving){
 if(!ac||t<lastTone)return
 lastTone=t+(moving?2.83:5.27)
 let wet=state.gate&&state.valve&&state.slide
 if(z===1){
  tone(48.99,0,.061,4.81,.7,1.012,.65)
  for(let i=0;i<3;i++)sand(209+i*16,.65,.093,.39*i,.07,2.3)
  if(state.gear)tone(293.66,.29,.02,3.7,.063,.991,.58)
 }else if(z===2){
  for(let i=0;i<5;i++)sand(1571+130*i,.89,.069+.008*i,i*.39,.22,1.4)
  if(wet)bell(523.25,.85,.023)
 }else if(z===3){
  let f=state.hook===2?246.94:185
  for(let i=0;i<3;i++)tone(f*[1,1.5,2.004][i],i*.33,.025,5.1,1.7,1,1.05)
 }else if(z===4){
  if(state.lift)tone(65.41,0,.034,3.47,.86,.88,.92)
 }else if(z===5){
  if(state.final)for(let i=0;i<3;i++)bell([293.66,440,659.25][i],i*1.28,.039)
 }else sand(570,4.8,.095,0,1.89,.61)
}
