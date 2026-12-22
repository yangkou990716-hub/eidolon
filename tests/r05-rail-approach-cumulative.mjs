import fs from 'node:fs';import assert from 'node:assert/strict';import {load,install,$,ready} from './runtime.mjs';import {liveBodyProbe} from '../tools/r04-live-body-probe.mjs';
install(390,844);const {ui}=await load('interface.js'),{g}=ui,{cam,v,T,scene}=await load('world.js'),{bearingForces}=await load('truss-zone-rules.js');await ready();const O=process.env.OUTPUT,D='art-evidence/b04-portrait-review';fs.mkdirSync(O,{recursive:true});$('third').click();let tick=0,moves=[],shots=[];
const step=n=>{for(let i=0;i<n;i++){g.step(1/60);tick++;if(g.anim?.kind==='truss-shift'){let p=bearingForces(g.s);moves.push({tick,p:g.pos.toArray(),a:g.city.trussModel.cargo.position.x,caps:g.city.trussModel.railStops.map(u=>u.cap.position.y),fraction:g.anim.fraction});}}};
const raw=fs.readFileSync(process.env.WITNESS,'utf8');ui.menu('transfer');const dom=(function nodes(n){return[n,...(n.children||[]).flatMap(nodes)]})($('menu')),f=dom.find(n=>n.tagName==='INPUT');f.files=[new File([raw],'real-truss-load.json')];await f.onchange();dom.find(x=>x.textContent==='讀入並取代進度').click();assert(g.at==='trussLoad');step(99);
const el=$('view'),stick=$('stick'),Y=v(0,1,0);const press=txt=>{ui.refresh();ui.pins();ui.paint();const b=$('dock').children.find(x=>x.textContent.includes(txt));assert(b&&b['aria-disabled']!=='true',txt);b.click();for(let j=0;j<1700&&(g.pending||g.anim||g.route.length);j++)step(1);step(15);};
const shot=(n)=>{const state=bearingForces(g.s);g.photo(true);fs.writeFileSync(O+'/'+n+'.png',el.toBuffer('image/png'));const mat=g.city.trussModel.cargo.children[0],a=mat.geometry.attributes.position;let localBound=new T.Box3().setFromBufferAttribute(a);shots.push({n,slot:g.s.trussSocket,foot:g.pos.toArray(),eye:cam.position.toArray(),quat:cam.quaternion.toArray(),cargo:g.city.trussModel.cargo.position.toArray(),caps:g.city.trussModel.railStops.map(u=>u.cap.position.y),force:[state.left,state.right],mesh:JSON.stringify([localBound.min,localBound.max]),tri:mat.geometry.index.count/3});};
shot('01-站臺原始鏡');press('移貨架向右');press('移貨架向右');shot('02-真滑至中段');
function straight(t){const e=()=>{let d=t.clone().sub(g.pos).applyQuaternion(g.frame().invert()).applyAxisAngle(Y,-g.cy);d.y=0;d.normalize();return {pointerId:1,clientX:54+d.x*38,clientY:780+d.z*38};};stick.onpointerdown(e());for(let i=0;i<480&&g.pos.distanceTo(t)>.14;i++){stick.onpointermove(e());step(1);}stick.onlostpointercapture();step(24);assert(g.pos.distanceTo(t)<.22,[g.at,g.pos.toArray(),t.toArray()].join('/'));}
const {locate}=await load('support.js');
function steerTo(target){let h=.24,start=g.pos.clone(),X=181,Z=-119;
 const to=(i,j)=>v(X+i*h,22,Z+j*h),ix=p=>[Math.round((p.x-X)/h),Math.round((p.z-Z)/h)],key=(i,j)=>i+'/'+j;
 const ground=(p)=>{if(Math.hypot(p.x-X,p.z-Z)>6.31)return false;const u=locate(g.ground,'trussLoad',p.clone());return u&&u[1]==='trussLoad'};
 if(!ground(target))throw Error('target unavailable '+target.toArray());let [si,sj]=ix(start),front=[[si,sj]],old=new Map([[key(si,sj),null]]),last=null;
 for(let n=0;n<front.length;n++){let [i,j]=front[n],p=to(i,j);if(p.distanceTo(target)<.38){last=[i,j];break;}for(let [a,b] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){let I=i+a,J=j+b,k=key(I,J),q=to(I,J);if(old.has(k)||!ground(q)||!ground(q.clone().lerp(p,.5)))continue;old.set(k,[i,j]);front.push([I,J]);}}
 if(!last)throw Error('no supported path from '+start.toArray()+' to '+target.toArray());
 let course=[target];for(let q=last;q; q=old.get(key(...q)))course.unshift(to(...q));let nodes=[start];for(let i=1;i<course.length;){const a=nodes.at(-1);let n=i;for(let j=i;j<course.length;j++){const q=course[j],dist=a.distanceTo(q);let good=true;for(let u=0;u<=dist;u+=.065){let c=a.clone().lerp(q,dist?u/dist:0);if(!ground(c)){good=false;break;}}if(!good)break;n=j;}nodes.push(course[n]);i=n+1;}
 for(let p of nodes.slice(1))straight(p);
}
const drag=(dx,dy)=>{const n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/100);for(let i=0;i<n;i++){const ev=(a,b)=>({button:0,pointerId:2,clientX:a,clientY:b});el.onpointerdown(ev(188,380));el.onpointermove(ev(188+dx/n,380+dy/n));el.onpointerup(ev(188+dx/n,380+dy/n));}};const faceToward=y=>drag(-Math.atan2(Math.sin(y-g.yaw),Math.cos(y-g.yaw))/.006,0);
 const left=process.argv.includes('--left'),sign=left?1:-1;
if(left){straight(v(185.0,22,-119));straight(v(185.0,22,-115.0));straight(v(184.0,22,-114.2));straight(v(182.45,22,-113.75))}
else{steerTo(v(177.9,22,-116.9));steerTo(v(177.95,22,-114.3));steerTo(v(179.55,22,-113.75))}el.onwheel({deltaY:-1500});faceToward(-.74);step(120);shot('03-實走至軌邊最近鏡');

const evidence={inputSave:'Original art59 trussLoad File at slot0; ordinary two right presses reach 2, then local joystick around left corner to rail rear.',start:{foot:g.pos.toArray(),slot:g.s.trussSocket,at:g.at},attempts:[]};
function snap(){return {tick,foot:g.pos.toArray(),slot:g.s.trussSocket,route:g.route.slice(),pending:g.pending?{i:g.pending.i,index:g.pending.index,access:g.pending.access}:null,anim:g.anim?.kind||null,saveCount:g.saved.count}}

const control=process.argv.includes('--control'),command=left?'移貨架向左':'移貨架向右'
const probe=liveBodyProbe(T,v,g,scene,{eligible:q=>q.at==='trussLoad',spacing:.13})
function send(){
 ui.refresh();ui.pins();ui.paint()
 const b=$('dock').children.find(x=>x.textContent.includes(command))
 assert(b&&b['aria-disabled']!=='true',command)
 b.click()
}
if(!control){
 const saved0=JSON.stringify(g.saved),count0=g.count
 send();assert(g.pending?.approach?.length>0)
 // The ordinary joystick still overrides the approach. No committed move.
 const p={pointerId:1,clientX:54+39*sign,clientY:780}
 stick.onpointerdown(p);step(1);stick.onlostpointercapture()
 assert(!g.anim&&!g.pending&&!g.route.length&&g.count===count0)
 assert.equal(JSON.stringify(g.saved),saved0)
 step(10);steerTo(v(181+sign*1.45,22,-113.75))
}
for(let run=0;run<(control?2:1);run++){
 const rec={pre:snap(),raw:[],routePoints:[],peak:0}
 send();rec.routePoints=g.pending?.approach?.map(p=>p.toArray())||[]
 if(!control)assert(rec.routePoints.length>0,'there must be real around-cart waypoints')
 for(let n=0;n<1200;n++){
  const old=g.pos.clone();step(1)
  rec.peak=Math.max(rec.peak,old.distanceTo(g.pos))
  if(!g.anim)probe.take(tick/60)
  if(n%14===0)rec.raw.push(snap())
  if(!g.pending&&!g.anim&&!g.route.length){rec.finishedAfter=(n+1)/60;break}
 }
 rec.after=snap();evidence.attempts.push(rec)
 assert.equal(g.s.trussSocket,control?2:left?1:3)
 assert(rec.peak<=.10,'no teleport '+rec.peak)
 if(control)assert.equal(rec.after.saveCount,rec.pre.saveCount,'failed approach must not write progress')
 else {
  assert.equal(rec.after.saveCount,rec.pre.saveCount+1)
  assert.equal(JSON.parse(localStorage.getItem('eidolon.infinite.3')).s.trussSocket,g.s.trussSocket)
  assert.equal(g.at,'trussLoad')
 }
}
assert.equal(probe.report.obstructions.length,0,JSON.stringify(probe.report.obstructions.slice(0,2)))
evidence.body=probe.report
evidence.direction=command
fs.writeFileSync(O+'/repro.json',JSON.stringify(evidence,null,2));console.log(JSON.stringify(evidence))
