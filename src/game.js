import {Voyage} from './voyage.js';
import {levels,regions} from './atlas.js';
import {T,scene,cam,ren,render,shadows,PI,H,TAU,sin,cos,max,min,abs,clamp,smooth,mix,atan2,v,rng,group,halo,Batch,ivory,pearl,old,slate,ink,teal,brass,gold,light,red} from './world.js';
import {drift,motions,vistas,entrance,disk,sanctum,gate,orrery,tower,pier,span,beam,hinge,constellation,epilogue} from './works.js';
import * as sound from './echo.js';
import {traveler} from './pilgrim.js';
const $=id=>document.getElementById(id),mobile=matchMedia('(pointer: coarse)').matches||innerWidth<760;
let resolution=ren.soft?Math.min(.95,Math.sqrt(745000/(innerWidth*innerHeight))):1;
function resize(){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();ren.setPixelRatio(min(devicePixelRatio,1.7,1500/innerWidth,1240/innerHeight)*resolution);ren.setSize(innerWidth,innerHeight,false)}
resize();addEventListener('resize',resize);
const pilot=traveler();
const vistasMesh=vistas();entrance();
const west=sanctum(scene,-14,0,[[1]]),east=sanctum(scene,14,0,[[3],[0,12]],3.34,false);
const iris=gate(scene,14,-3.6);
const wall=group(scene);wall.rotation.z=H;
const firstHinge=hinge(-33,0),lastHinge=hinge(-73,H);
const moon=gate(scene,0,-27.82),sunGate=gate(wall,0,-64.45);
const gates=[iris,moon,sunGate],hinges=[firstHinge,lastHinge];
const dials=[disk(scene,0,0,[2,3]),disk(scene,14,-19,[1,2],2.83,true),disk(scene,0,-19,[2,3],2.83,true),disk(wall,0,-47,[2,3],2.83,true),disk(wall,14,-47,[3,0],2.83,true),disk(wall,14,-61,[0,1],2.83,true)];
dials[2].dir=dials[4].dir=-1;
const annex=sanctum(scene,-14,-19,[[1]],3.08,false),vault=sanctum(wall,14,-75,[[2]],3.08,false),high=sanctum(wall,0,-61,[[1],[0,5]],3.21,false);
const stars=[constellation(scene,-14,0,0),constellation(scene,-14,-19,1),constellation(wall,14,-75,2)],finale=epilogue();
const finds=stars.map((s,i)=>{
 const b=new Batch();b.ball(light,0,0,0,.071,.071,.071,9).hoop(gold,0,0,0,.119,.012,0,0,16);
 let orb=b.bake(scene);orb.layers.set(1);halo(orb,0,0,0,.91,0xffd97c,.98);
 const waves=new Batch().hoop(light,0,0,0,1,.012).hoop(gold,0,0,0,.86,.008).bake(scene);
 waves.layers.set(1);return {orb,waves,found:-20}
});
function recall(){
 finds.forEach(({orb,waves,found},i)=>{
 let age=t-found,s=stars[i],a=t*(.97+i*.11)+i*TAU/3;
 orb.visible=!!(discoveries&(1<<i));waves.visible=orb.visible&&age<1.29;
 if(!orb.visible)return;
 const local=v(s.x,.13,s.z).applyAxisAngle(v(0,0,1),i===2?H:0);
 if(waves.visible){waves.position.copy(local);waves.rotation.z=roll;waves.scale.setScalar(.17+2.81*smooth(age/1.29))}
 let dest=v(.68*cos(a),1.62+.21*sin(t*1.98+i),.62*sin(a)).applyAxisAngle(v(0,0,1),roll).add(position);
 if(ending||finished)dest.lerp(v(7.75*cos(a*.5+i),8.47+7.75*sin(a*.5+i),-114),rise);
 orb.position.copy(local).add(v(0,1.32+1.72*sin(clamp(age)*PI),0).applyAxisAngle(v(0,0,1),roll)).lerp(dest,smooth(age));
 orb.scale.setScalar(1+rise*4+max(0,1-age)*1.35);orb.rotation.set(0,a,roll)
 })
}
const moteRing=dials.map(d=>{
 let b=new Batch().hoop(light,0,.104,0,1.91,.042);
 for(let i=0;i<8;i++){b.save(0,0,0,0,i*PI/4);b.box(light,0,.109,1.9,.188,.052,.188,PI/4);b.restore()}
 const n=b.bake(d.g);n.visible=false;return n
});
const grit=new Batch().box(old,0,0,0,.051,.071,.036).bake(scene);
grit.visible=false;const dust=Array.from({length:50},()=>{let m=grit.clone();m.layers.set(1);scene.add(m);return m});
let folded=null,ending=0,finished=false,discoveries=0,wide=0,overview=false,stageTime=0,guided=0,braked=false,previousHold=null,auto=null,route=[],autoAge=0,ash=0;
function scatter(){
 const list=active();
 if(!list.length)return;
 ash=.001;
 for(let i=0;i<dust.length;i++){
 let m=dust[i],d=list[i%list.length],a=rng()*TAU,r=2.58+rng()*1.07;
 m.visible=false;m.userData={x:d.x+sin(a)*r,z:d.z+cos(a)*r,s:sin(a)*(1+rng()),c:cos(a)*(1+rng()),b:rng()*1.11,k:rng()*2.6};
 m.scale.setScalar(.4+rng()*.81)
 }}
function flecks(){
 if(!ash)return;
 ash+=dt;
 for(let m of dust){
 let {x,z,s,c,b,k}=m.userData,j=ash-b;
 m.visible=j>=0&&j<1.62;
 if(m.visible){m.position.set(x+j*s,-.041+k*j-6.4*j*j,z+j*c).applyAxisAngle(v(0,0,1),roll);m.rotation.set(j*11,j*6,j*8)}
 }
 if(ash>3)ash=0
}
let t=0,dt=0,wind=0,dusk=0,rise=0,stage=0,playing=false,paused=false,fade=0,roll=0,px=0,pz=14.5,py=0,vx=0,vz=0,face=0,yaw=0,pitch=.69,zoom=16,cyaw=yaw,cpitch=pitch,cz=zoom,turn=null,phase=0,stamp=0,turns=0;
const keys={},stick={x:0,y:0},focus=v(0,0,14),position=v(),goal=v();
function dist(x,z){return Math.hypot(x-px,z-pz)}
const mod=n=>(n%4+4)%4;
function has(d,k){return d.ports.some(p=>mod(d.k+p)===k)}
function active(){return stage===0?[dials[0]]:stage===1?dials.slice(1,3):stage===2?dials.slice(3):[]}
function held(){return active().find(d=>dist(d.x,d.z)<1.89&&stage!==0)}
function say(msg,time=5){$('caption').textContent=msg;$('caption').style.opacity=1;stamp=t+time}
function chapter(){
 $('number').textContent=['I   /   Dawn','II   /   Meridian','III   /   Zenith','IV   /   Corona'][stage];
 $('name').textContent=['The Sun Thread','The Countermarch','The Falling Sky','The Last Eclipse'][stage];
 $('chapter').style.opacity=1;stageTime=t
}
function power(){
 let [a,b,c,d,e,f]=dials;
 a.power(has(a,2));east.lit.visible=iris.opened=has(a,2)&&has(a,1);west.lit.visible=has(a,2)&&has(a,3);
 let flow=iris.opened&&has(b,2);b.power(flow);
 annex.lit.visible=false;
 flow=flow&&has(b,3)&&has(c,1);c.power(flow);moon.opened=flow&&has(c,0);
 flow=moon.opened&&stage>=2&&has(d,2);d.power(flow);
 vault.lit.visible=false;
 flow=flow&&has(d,1)&&has(e,3);e.power(flow);
 flow=flow&&has(e,0)&&has(f,2);f.power(flow);
 high.lit.visible=sunGate.opened=flow&&has(f,3);
}
power();
function valid(x,z){
 const cir=(X,Z,r)=>((x-X)**2+(z-Z)**2<r*r);
 if(stage===0){
 if(cir(0,14,3.94)||z>=6.98&&z<10.8&&abs(x)<1.59){
 return !cir(3.68,15.02,.69)&&!cir(-3.68,15.02,.69)&&!cir(2.53,11.6,.637)&&!cir(-2.53,11.6,.637)
 }
 if(cir(-14,0,2.87)||x<=-6.98&&x>=-11.72&&abs(z)<1.34)return true;
 if(cir(14,0,3.1)&&z> -2.94||x>=6.98&&x<=11.54&&abs(z)<1.34)return true;
 }
 if(stage<=1&&abs(x-14)<1.34&&z<=-2.5&&z>=-12.03&&(stage===0?z>-2.94||iris.p>.73:z< -3.84))return true;
 if(stage===1){
 if(cir(-14,-19,2.87)||x>=-11.62&&x<=-6.98&&abs(z+19)<1.34)return true;
 if(abs(x)<1.34&&z<=-25.98&&z>=-33&&(z>-27.16||moon.p>.73))return true
 }
 if(stage===2){
 if(cir(0,-33,3.1)||abs(x)<1.33&&z<-32.5&&z>=-40.02)return true;
 if(cir(14,-75,2.84)||z>=-72.65&&z<=-67.98&&abs(x-14)<1.34)return true;
 if(cir(0,-61,2.97)&&z>-63.81||x<7.03&&x>2.41&&abs(z+61)<1.34)return true;
 if(abs(x)<1.34&&z<-63.3&&z>=-73&&(z> -63.81||sunGate.p>.73))return true
 }
 if(stage===3){
 return cir(0,-73,3.1)||abs(x)<1.37&&z<=-73&&z>=-89||cir(0,-92.42,4.28)
 }
 for(let d of active()){
 let a=x-d.x,b=z-d.z;
 if(a*a+b*b<2.62**2)return true;
 for(let p of d.ports){let m=mod(p+d.k);let forward=[-b,a,b,-a][m];if(forward>=0&&forward<7.045&&abs(m%2?b:a)<1.34)return true}
 }
 return false
}
function onDeck(d,x,z){
 let a=x-d.x,b=z-d.z;
 if(a*a+b*b<d.r*d.r)return true;
 for(let p of d.ports){let m=mod(p+d.k);let f=[-b,a,b,-a][m];if(f>=0&&f<=7.049&&abs(m%2?b:a)<1.42)return true}
 return false
}
function riding(d){return onDeck(d,px,pz)}
function goStage(j){
 stage=j;chapter();power();save();overview=false;stopTravel();
 if(j===1)say('Two wheels turn in opposite directions.',5.3);
 if(j===2)say('Hold one wheel. Let the other two turn.',5.8);
 if(j===3)say('Walk into the heart of the eclipse.',5.3);
}
function lock(){
 return stage===0&&pz< -2.9&&px>11&&iris.opened||stage===1&&pz< -27&&moon.opened||stage===2&&abs(px)<1.5&&pz< -63.6&&sunGate.opened
}
function startFold(index){
 stopTravel();vx=vz=0;overview=false;folded={age:0,index,z:pz,x:px,h:hinges[index]};
 sound.motion(6.25,true);sound.bell(220,2,.061);
 $('turns').hidden=true;$('stick').style.visibility='hidden';$('caption').style.opacity=0;
 yaw=0;pitch=.53;zoom=15
}
function fold(){
 let a=folded,u=clamp((a.age+=dt)/6.3),f=smooth((u-.23)/.66),h=a.h;
 px=mix(a.x,0,smooth(u/.29));pz=mix(a.z,h.z,smooth(u/.29));face+=angle(face,0)*(1-Math.exp(-dt*4));
 roll=(a.index?1-f:f)*H;
 h.rotate(roll,u);wind+=dt*sin(u*PI);
 if(a.index)finale.transform(smooth((u-.05)/.92),0);
 if(u===1){
 folded=null;goStage(2+a.index);sound.bell(329.63);pitch=.78;zoom=16;
 $('turns').hidden=stage===3;$('stick').style.visibility='';
 }
}
function progress(){
 if(stage===0&&pz<-4.05&&px>11&&iris.opened){goStage(1);sound.bell(196)}
 if(stage===1&&pz< -29.61&&moon.opened)startFold(0);
 if(stage===2&&abs(px)<1.5&&pz< -68.84&&sunGate.opened)startFold(1);
 if(stage===3&&pz< -91.47&&!finished){
 ending=.001;vx=vz=0;stopTravel();overview=false;$('hud').hidden=true;yaw=0;zoom=10;pitch=.113;
 sound.motion(5.7,true);[146.83,220,293.66,369.99,440,587.33].forEach((note,i)=>sound.bell(note,.6*i+1,.106))
 }
 if(stage<3){
 let s=stars[stage];
 if(s.star.visible&&dist(s.x,s.z)<1.52){
 discoveries|=1<<stage;s.star.visible=false;sound.bell(440);sound.bell(659.25,.22);sound.bell([880,987.77,1174.66][stage],.51);
 finds[stage].found=t;
 say(['I   ·   A star remembers the sea.','II   ·   A star remembers the wind.','III   ·   A star remembers your name.'][stage],4.51);
 save()
 }}
 if(!guided&&stage===0&&pz<8.6&&!turns){guided=1;say(mobile?'Turn the bridge with the two arcs.':'Wind the bridge with Q or E.',5)}
 if(stage===1&&!braked&&held()){
 braked=true;say('Your weight holds this wheel still.',4.8)
 }
 if(t-stageTime>8)$('chapter').style.opacity=.62;
 if(stage===1&&t-stageTime>6.6&&guided<2&&t>stamp){guided=2;say(mobile?'Tap the eye to see both wheels.':'Space reveals the whole mechanism.',4.7)}
}
function endingScene(){
 ending+=dt;rise=smooth((ending-.8)/5.7);wind+=dt*(1-rise)*1.5;
 finale.transform(1,rise);face+=angle(face,0)*(1-Math.exp(-dt*3.5));
 if(ending>12.3){ending=0;finished=true;showMenu('end')}
}

function windUp(sign){
 if(journey.live){if(!paused)journey.windUp(sign);return}
 if(!playing||paused||turn||folded||ending||stage===3||lock())return;
 stopTravel();scatter();sound.motion();
 let list=active(),fixed=held(),ride=list.find(d=>d!==fixed&&riding(d));
 turn={age:0,sign,ride,dx:ride?px-ride.x:0,dz:ride?pz-ride.z:0,face,start:wind,list:list.filter(d=>d!==fixed)};
 vx=vz=0;
 for(let d of list)d.power(false);
 gates[stage].opened=false;
 if(stage===0){east.lit.visible=west.lit.visible=false}
 if(stage===1)annex.lit.visible=false;
 if(stage===2)high.lit.visible=vault.lit.visible=false;
 turns++
}
function advance(){
 let q=turn;if(!q)return;
 let a=clamp((q.age+=dt)/2.34),open=smooth(a/.23)*smooth((1-a)/.23),r=clamp((a-.105)/.784),m=smooth(r)*.64+.36*(r*r*r*(r*(r*6-15)+10));
 wind=q.start+m*q.sign*H;
 for(let d of q.list){
 let delta=m*q.sign*H*(d.dir||1);
 d.g.rotation.y=-d.k*H-delta;d.spin.rotation.y=-d.g.rotation.y*1.8;
 d.g.position.y=-.13*open;
 for(let {u} of d.arms)u.position.set(-sin(u.rotation.y)*.59*open,0,-cos(u.rotation.y)*.59*open);
 if(q.ride===d){
 let k=1-.59*open/max(1,Math.hypot(q.dx,q.dz))*smooth((Math.hypot(q.dx,q.dz)-1.6)/1.35);
 px=d.x+k*(q.dx*cos(delta)-q.dz*sin(delta));pz=d.z+k*(q.dx*sin(delta)+q.dz*cos(delta));face=q.face-delta
 }
 }
 if(a>=1){
 for(let d of q.list){d.k=mod(d.k+q.sign*(d.dir||1));d.g.rotation.y=-d.k*H;d.g.position.y=0}
 turn=null;power();
 if(gates[stage].opened){sound.bell(293.66);sound.bell(440,.35);say(stage===0?'Follow the thread through the arch.':'The rings are awake. Cross the arch.')}
 else if(stage===1&&!braked)say('Stand at the center to hold a wheel.',4.6)
 }
}
const angle=(a,b)=>atan2(sin(b-a),cos(b-a));

function stopTravel(){route.length=0;auto=null;autoAge=0}
function travel(x,z){
 if(!playing||paused||folded||turn||ending)return;
 // Build a visibility graph over the landings and the four ends of every wheel.
 let points=[[px,pz]],add=(x,z)=>{if(valid(x,z))points.push([x,z])};
 for(let d of active()){
 add(d.x,d.z);
 for(let p of d.ports){let a=(d.k+p)*H;add(d.x+sin(a)*6.66,d.z-cos(a)*6.66)}
 }
 for(let p of [[[0,14],[0,10],[14,0],[-14,0],[14,-5]],[[14,-6],[-14,-19],[0,-30]],[[0,-33],[14,-75],[0,-61],[0,-69]],[[0,-73],[0,-92.42]]][stage])add(...p);
 let near=points.reduce((a,b)=>Math.hypot(x-a[0],z-a[1])<Math.hypot(x-b[0],z-b[1])?a:b);
 if(Math.hypot(x-near[0],z-near[1])<1.69)[x,z]=near;
 if(!valid(x,z))return;
 add(x,z);
 let prev=points.map(()=>-1),queue=[0],dest=points.length-1;
 prev[0]=0;
 while(queue.length&&prev[dest]<0){
 let i=queue.shift(),[a,b]=points[i];
 for(let j=1;j<points.length;j++)if(prev[j]<0){
 let [c,d]=points[j],n=Math.ceil(Math.hypot(c-a,d-b)*10),free=true;
 for(let k=1;k<n;k++){if(!valid(mix(a,c,k/n),mix(b,d,k/n))){free=false;break}}
 if(free){prev[j]=i;queue.push(j)}
 }}
 stopTravel();
 if(prev[dest]<0){say('The path is broken.',2);return}
 for(let j=dest;j;j=prev[j])route.unshift(points[j]);
 auto=route.shift();
}
const pointer=new T.Raycaster(),marker=new Batch().hoop(light,0,0,0,.29,.03).bake(scene);marker.visible=false;
function pointTo(x,y){
 const ray=pointer.ray;
 pointer.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),cam);
 if(journey.live)return journey.tap(x,y,ray);
 let local=v();if(!ray.intersectPlane(new T.Plane(v(-sin(roll),cos(roll),0),0),local))return;
 local.applyAxisAngle(v(0,0,1),-roll);
 travel(local.x,local.z)
}
function walk(){
 let h=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+stick.x;
 let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-stick.y;
 let g=4.45/max(1,Math.hypot(h,f)),tx=(h*cos(cyaw)-f*sin(cyaw))*g,tz=(-f*cos(cyaw)-h*sin(cyaw))*g;
 if(h||f)stopTravel();
 if(auto){
 let dx=auto[0]-px,dz=auto[1]-pz,d=Math.hypot(dx,dz),m=min(4.45,d/max(.065,dt));
 tx=dx/max(.001,d)*m;tz=dz/max(.001,d)*m;
 if(d<.16){auto=route.shift();autoAge=0;vx=vz=tx=tz=0}
 else if((autoAge+=dt)>13)stopTravel()
 }
 let k=1-Math.exp(-dt*(auto?24:h||f?13:19));vx=mix(vx,tx,k);vz=mix(vz,tz,k);
 let n=Math.ceil(dt/.014),lastX=px,lastZ=pz;
 for(let i=0;i<n;i++){
 if(valid(px+vx*dt/n,pz))px+=vx*dt/n;else vx=0;
 if(valid(px,pz+vz*dt/n))pz+=vz*dt/n;else vz=0
 }
 if(auto&&autoAge>0&&dt>0&&lastX===px&&lastZ===pz)stopTravel();
 if(Math.hypot(vx,vz)>.24)face+=angle(face,atan2(-vx,-vz))*(1-Math.exp(-dt*15));
}
const originals=scene.children.filter(o=>o!==pilot.root&&o.renderOrder!==-100);
const journey=new Voyage(say,mobile);
let savedView=[],quality=0;
function centre(){
 zoom=journey.live?16.8:16;pitch=journey.live?[.605,.48,.608,.64,.585][journey.l.region]:.7;yaw=0;overview=false
}
function chapterTwo(i=journey.data.index,fresh=false,arrive=false){
 if(!journey.live){
 if(!playing)begin();savedView=originals.map(o=>o.visible);
 originals.forEach(o=>o.visible=false);folded=turn=null;ending=rise=0;finished=false;stopTravel()
 }
 if(paused)leaveMenu();
 journey.load(i,fresh,arrive);centre();wide=cyaw=0;cpitch=pitch;cz=zoom;
}
function back(){
 journey.close();originals.forEach((o,i)=>o.visible=savedView[i]);
 reset(resume?.stage||0);fade=1;leaveMenu()
}
function world(){
 if(journey.live){
 let j=journey;
 let h=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+stick.x;
 let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-stick.y;
 j.update(t,dt,h,f,cyaw+angle(cyaw,0)*wide+(j.l.rose?.44*wide:0));
 if(j.exit===1){chapterTwo(j.index+1,false,true);j.update(t,0,0,0,0)}
 if(j.ending>=9&&!j.done){j.done=true;showMenu('home')}
 if(t>stamp)$('caption').style.opacity=0;
 $('hud').classList.toggle('survey',overview);
 position.set(j.x,j.y+(j.l.nodes[j.at].kind==='leaf'?.166:.083),j.z).applyAxisAngle(v(0,0,1),j.roll);
 pilot.root.position.copy(position);pilot.root.rotation.order='ZYX';pilot.root.rotation.set(0,j.face,j.roll);
 pilot.update(t,dt,j.speed,j.force);
 rise=smooth((j.final-.19)/.81)*.71+(j.data.won&&!j.l.final?.21:0);dusk=j.l.day*(1-rise);return
 }
 if(playing){
 $('hud').classList.toggle('survey',overview);
 fade=clamp(fade+dt/1.9);
 if(ending)endingScene();else if(folded)fold();else if(turn)advance();else{walk();progress()}
 if(t>stamp)$('caption').style.opacity=0;
 let fixed=held();
 if(fixed!==previousHold){
 for(let i=0;i<moteRing.length;i++)moteRing[i].visible=dials[i]===fixed;
 if(fixed)sound.bell(392,0,.043);previousHold=fixed
 }
 $('mode').textContent=turn?'Turning':fixed?'Brake':'Wind';
 $('turns').classList.toggle('held',!!fixed);
 sound.update(t,stage,Math.hypot(vx,vz)*dt,turn,roll);
 }
 py=-1.4*smooth((pz-6.98)/3.43)+.071+(turn?.ride?turn.ride.g.position.y:0)+clamp((-80-pz)/8.18)*2.11;
 position.set(px,py,pz).applyAxisAngle(v(0,0,1),roll);
 pilot.root.position.copy(position);pilot.root.rotation.order='ZYX';pilot.root.rotation.set(0,face,roll);
 pilot.update(t,dt,Math.hypot(vx,vz)/4.45,folded?sin(PI*folded.age/6.3):turn?sin(PI*turn.age/2.34):0);
 for(let g of gates)g.animate(dt);
 for(let fn of drift)fn(t,wind);
 marker.visible=!!auto;
 if(auto){
 let [x,z]=route.length?route[route.length-1]:auto;
 marker.position.set(x,.137-1.4*smooth((z-6.98)/3.43)+2.11*clamp((-80-z)/8.18),z).applyAxisAngle(v(0,0,1),roll);marker.rotation.z=roll;marker.scale.setScalar(1+.24*sin(t*6))
 }
 flecks();recall();dusk=clamp((roll/H)*.47+.23*smooth((-pz-15)/19))*(1-rise)
}
function camera(){
 let intro=smooth(fade),portrait=cam.aspect<1;
 const blend=1-Math.exp(-dt*(ending?1.35:5.7));
 wide=mix(wide,overview?1:0,1-Math.exp(-dt*4.75));
 cyaw+=angle(cyaw,yaw)*blend;cpitch=mix(cpitch,pitch,blend);cz=mix(cz,zoom,blend);
 let yawCam=cyaw+angle(cyaw,0)*wide;
 if(journey.live){
 $('overview').classList.toggle('selected',overview);
 journey.camera(dt,wide,yawCam,cpitch,cz);return
 }
 let looking=v(-sin(yawCam),0,-cos(yawCam));
 let transition=folded?sin(PI*folded.age/6.3):0;
 let look=goal.set(px,py+.91+rise*1.4,pz).addScaledVector(looking,1.93);
 let [mx,mz,spanX,spanZ]=[[0,1,39,24],[0,-18,42,29],[7,-55,29,48],[0,-82,16,29]][stage];
 if(overview||wide>.001)look.lerp(v(mx,.54,mz),wide*.82);
 focus.lerp(look,1-Math.exp(-dt*8));
 let height=mix(cpitch,1.395,wide)-transition*.305;
 const endingBlend=ending?smooth((ending-.46)/6.2):0;
 const fov=49+wide*23+endingBlend*(portrait?24:11);
 if(Math.abs(cam.fov-fov)>.005){cam.fov=fov;cam.updateProjectionMatrix()}
 let d=mix(cz*(portrait?1.17:1)+transition*8,max(spanX/cam.aspect,spanZ)*.832,wide);
 let offset=v(sin(yawCam)*cos(height),sin(height),cos(yawCam)*cos(height)).multiplyScalar(d);
 let axis=v(0,0,1);
 let target=focus.clone().applyAxisAngle(axis,roll);
 let cp=target.clone().add(offset.applyAxisAngle(axis,roll));
 cam.position.set((portrait?-1.1:-2.29)+.37*sin(t*.091),3.82+.15*sin(t*.24),portrait?28.4:25.21).lerp(cp,intro);
 let sight=v(portrait?1.7:-3.41,portrait?3.57:.57,-5.1).lerp(target,intro);
 if(endingBlend>0){
 cam.position.lerp(v(0,5.94,-76.21),endingBlend);
 sight.lerp(v(0,7.17,-108),endingBlend)
 }
 cam.up.set(-sin(roll),cos(roll),0);cam.lookAt(sight);
 wall.visible=!(folded?.index===1||stage===3&&cam.position.z>position.z);
 const done=stage===3||folded?.index===1;
 if(done)firstHinge.pivot.visible=false;else firstHinge.pivot.visible=true;
 
 vistasMesh.visible=!(stage===2&&(wide>.03||cam.position.x< -23)||folded&&cam.position.x< -20);
 $('overview').classList.toggle('selected',overview);
 // Move obstructing frames out of the sightline as the traveler passes beneath them.
 let gap=(z)=>{let f=(z-position.z)/(cam.position.z-position.z);return f>0&&f<1?position.clone().lerp(cam.position,f):null};
 for(let arch of gates){
 const o=arch.g,mid=o.getWorldPosition(v()),cross=gap(mid.z);
 o.visible=!(folded&&mid.z>position.z)&&!(cross&&cross.distanceTo(mid)<6.95&&abs(position.z-mid.z)<13.5)
 }
 for(let h of hinges){
 let cross=gap(h.z);
 let r=cross?Math.hypot(cross.x,cross.y):100;
 let hide=playing&&!folded&&r<12.54&&r>3.78&&abs(position.z-h.z)<18;
 for(let u of h.drums)u.visible=!hide;
 }
}

const storeKey='eidolon.sky.v1';
let resume=null;
try{resume=JSON.parse(localStorage.getItem(storeKey))}catch{}
function save(clear=false){
 try{if(clear){localStorage.removeItem(storeKey);resume=null}
 else{resume={stage,discoveries,turns};localStorage.setItem(storeKey,JSON.stringify(resume))}}catch{}
}
function reset(j,fresh=false){
 if(fresh){discoveries=turns=guided=0;braked=false;save(true)}
 stopTravel();folded=turn=null;ending=rise=0;finished=false;stage=j;roll=j===2?H:0;
 vx=vz=face=yaw=0;pitch=.7;zoom=16;overview=false;wide=0;
 px=[0,14,0,0][j];pz=[14.5,-6.3,-33,-73][j];focus.set(px,0,pz-2);
 dials.forEach((d,i)=>{d.k=([0,1,1,2,2,2][i]<j?[3,1,2,3,0,2][i]:0);
 d.g.rotation.y=-d.k*H;d.g.position.y=0;d.spin.rotation.y=0;for(let {u} of d.arms)u.position.set(0,0,0)});
 firstHinge.rotate(j>=2?H:0,j>=2?1:0);lastHinge.rotate(j===3?0:H,j===3?1:0);
 finale.transform(j===3?1:0,0);
 stars.forEach((s,i)=>s.star.visible=!(discoveries&(1<<i)));
 for(let m of dust)m.visible=false;ash=0;
 power();gates.forEach(g=>g.p=g.opened?1:0);
 $('turns').hidden=stage===3;$('stick').style.visibility='';$('hud').hidden=false;$('caption').style.opacity=0;
 chapter();if(!fresh)save()
}
finale.transform(0,0);lastHinge.rotate(H,0);
function begin(){
 if(playing)return;playing=true;sound.start();
 $('title').style.opacity=0;$('title').style.pointerEvents='none';$('begin').disabled=true;setTimeout(()=>$('title').hidden=true,850);$('hud').hidden=false;
 if(resume&&resume.stage>=0&&resume.stage<=3){
 discoveries=resume.discoveries;turns=resume.turns;reset(resume.stage);
 fade=1;say('The observatory remembers.',3)
 }else{chapter();say(mobile?'Walk with the left circle. Drag to look.':'WASD to walk  ·  Drag to look  ·  Q / E to wind',6)}
}
function leaveMenu(){
 $('menu').hidden=true;paused=false;sound.pause(false);last=performance.now()
}
function showMenu(page='pause'){
 if(!playing||ending)return;
 $('hud').hidden=false;suspended();paused=true;
 $('menu').hidden=false;
 if(page!=='end')sound.pause(true);
 let a=$('menu');a.replaceChildren();
 function label(el,s,c=''){let n=document.createElement(el);n.className=c;n.textContent=s;a.append(n);return n}
 function button(s,fn,c=''){let el=label('button',s,c);el.onclick=fn;return el}
 if(page==='pause'||page==='home'||page==='end')button('EIDOLON   ·   I   II   III',()=>{location.hash='';location.reload()},'caps');
 if(journey.live){
 const j=journey,l=j.l,mem=levels.filter((n,i)=>j.data.found>>i&1);
 label('div',mem.length+' / 6   ·   Echoes','caps');
 if(page==='home'){
 label('h2',mem.length===6?'Every name, a star.':'The second sunrise');
 label('p',mem.length===6?'The keepers are still here. Every night, they light the road for someone walking home.':'The second sun was a lantern. Someone on the far side has answered.');
 button('Stay at sunrise',leaveMenu,'word');button('Visit a passage',()=>showMenu('map'));button('The original journey',back);return
 }
 if(page==='map'){
 label('h2','Passages');let deck=label('div','','index');
 levels.forEach((n,i)=>{
 if(i>j.data.reached)return;
 let b=button((i+1)+'   '+n.name+(j.data.found>>i&1?'  ✦':''),()=>chapterTwo(i,true));
 deck.append(b)
 });label('p','Choose a passage to enter at its beginning. Your echoes stay with you.');
 button('Return',leaveMenu,'word');return
 }
 if(page==='echo'){
 label('h2','The missing');
 for(let n of mem)label('p',n.record);
 if(!mem.length)label('p','Six fragments of the keepers’ last star chart lie beyond the path. Follow the floating diamonds.');
 button('Return',leaveMenu,'word');return
 }
 label('h2',l.name);
 if(page==='help'){
 label('p',l.clue);
 label('p','Wind the numbered floor beneath you. A gold + moves in the same direction, a − moves in reverse. The eye reveals every stop.');
 label('p',mobile?'Tap a floor or walk with the left circle. Drag to look. Pinch to zoom.':'Click a floor or use WASD. Drag to look, scroll to zoom. Space surveys the route. Q and E turn. Z rewinds. P hides the controls.');
 button('Next move',()=>{let hint=j.hint();leaveMenu();say(hint,7.8)});
 if(l.secret>=0&&!(j.data.found>>j.index&1))button('Find the echo',()=>{let hint=j.hint(l.secret);leaveMenu();say(hint,7)});
 button('Return',leaveMenu,'word');return
 }
 button('Resume',leaveMenu,'word');
 if(j.stack.length&&!j.final&&!j.exit)button('Undo last turn',()=>{j.undo();leaveMenu()});
 button('Restart passage',()=>chapterTwo(j.index,true));
 button('Passages',()=>showMenu('map'));
 button('Collected echoes',()=>showMenu('echo'));
 button('Recenter view',()=>{centre();leaveMenu()});
 button(sound.muted?'Sound off':'Sound on',function(){sound.mute();this.textContent=sound.muted?'Sound off':'Sound on'});
 const modes=['Auto','Fine','Low'];
 button('Detail  ·  '+modes[quality],function(){quality=(quality+1)%3;this.textContent='Detail  ·  '+modes[quality];resolution=quality===2?.64:1;shadows(quality===1?2048:1024);resize()});
 button('Return to Part I',back);return
 }
 const count=stars.filter(s=>!s.star.visible).length;
 label('div',count+' / 3   ·   Stars recalled','caps');
 if(page==='end'){
 save(true);label('h2',count===3?'The stars know your name.':'The sun returns.');
 label('p',count===3?'For a moment, every shadow points home.':'Above the clouds, the first day begins.');
 button('Enter Part II',()=>chapterTwo(),'word');button('Stay awhile',()=>{leaveMenu();$('hud').hidden=false;pitch=.32;zoom=12},'word');
 button('Begin again',()=>{reset(0,true);leaveMenu()});return
 }
 if(page==='restart'){
 label('h2','Return to dawn?');label('p','This clears the current journey and the stars you found.');
 button('Begin again',()=>{reset(0,true);leaveMenu()},'word');button('Keep playing',leaveMenu);return
 }
 if(page==='help'){
 label('h2',$('name').textContent);
 label('p',['Connect the golden line to the arch on the right. Stand on a bridge as it turns to ride it across the void.','Carry light from the right wheel to the left, then to the hanging rings. Stand inside the brass circle to hold a wheel still.','Turn the light through all three wheels. Hold a different center to change which pair moves. The last span leads left to the arch.','Follow the rising steps to the altar.'][stage]);
 label('p',mobile?'Tap a path or use the left circle to walk. Drag to look, pinch to zoom. The eye shows the whole route.':'Walk with WASD or tap a path. Drag to look, scroll to zoom. Space shows the whole route. Q and E wind the wheels.');
 if(stage>0&&stage<3&&stars[stage].star.visible)label('p','A wandering star lies beyond the circuit. Ride a loose end to reach it.');
 if(stage<3)button('Next move',()=>{leaveMenu();say(hint(),8.4)});
 button('Return',leaveMenu,'word');return
 }
 label('h2','Stillness');
 button('Resume',leaveMenu,'word');
 button('Enter Part II',()=>chapterTwo());button('Field notes',()=>showMenu('help'));button(sound.muted?'Sound off':'Sound on',function(){sound.mute();this.textContent=sound.muted?'Sound off':'Sound on'});
 button('Recenter view',()=>{pitch=.68;yaw=0;overview=false;zoom=16;leaveMenu()});
 button('Restart this passage',()=>{reset(stage);leaveMenu()});button('New journey',()=>showMenu('restart'))
}
function hint(){
 if(turn||folded)return 'Let the rings settle.';
 if(stage>=3)return 'Follow the last stair.';
 const beyond=(stage===0&&px< -7)||(stage===1&&px< -7)||(stage===2&&px>7&&pz< -68);
 if(gates[stage].opened&&!beyond)return 'Follow the lit path beyond the arch.';
 const ds=active(),n=ds.length,source=ds.findIndex(riding);
 const names=[['first'],['right','left'],['lower left','lower right','upper right']][stage];
 const ports=stage===1?[[3,1]]:[[1,3],[0,2]];
 const stack=[[ds.map(d=>d.k),source,'']],visited=new Set();
 for(let [k,at,first] of stack){
 let key=k.join('')+':'+at;if(visited.has(key))continue;visited.add(key);
 let yes=(i,p)=>ds[i].ports.includes(mod(p-k[i]));
 let joins=Array.from({length:n-1},(_,i)=>yes(i,ports[i][0])&&yes(i+1,ports[i][1]));
 if((at>=0||!beyond)&&yes(0,2)&&joins.every(Boolean)&&yes(n-1,[1,0,3][stage]))return first||'Walk through the arch.';
 if(at<0){
 let island=beyond,i=island?n-1:0;
 if(yes(i,island?(stage===2?0:3):2))stack.push([k,i,first||(island?'Return to the nearest wheel.':'Cross to the first wheel.')])
 }else for(let j of [at-1,at+1])if(j>=0&&j<n&&joins[min(j,at)])stack.push([k,j,first||'Walk to the '+names[j]+' wheel.']);
 for(let dir of [-1,1])for(let brake of (n>1&&at>=0?[false,true]:[false])){
 let act=stage===0?'Wind the bridge':brake?'Stand on the '+names[at]+' brake':at>=0&&n>1?'Stand on an arm':'Wind all wheels';
 stack.push([ds.map((d,j)=>mod(k[j]+(brake&&j===at?0:dir*(d.dir||1)))),at,first||act+'  ·  '+(dir<0?'Turn left':'Turn right')])
 }
 }
 return 'Ride a turning arm back toward the thread.'
}
function suspended(){for(let key in keys)keys[key]=false;stick.x=stick.y=0;$('stick').firstChild.style.transform=''}
function toggleOverview(){
 if(!playing||paused||folded||ending)return;
 overview=!overview;
 if(overview){yaw=0;wide=max(wide,.001)}$('overview').classList.toggle('selected',overview)
}
$('pause').onclick=()=>showMenu();$('help').onclick=()=>showMenu('help');$('overview').onclick=toggleOverview;
$('part').disabled=false;$('part').onclick=()=>chapterTwo();
$('part').textContent=journey.data.history[journey.data.index]?'Continue Part II':'Enter Part II';
$('begin').disabled=false;$('begin').textContent=resume?'Resume Part I':'Begin Part I';$('begin').onclick=begin;
$('left').onclick=()=>windUp(-1);$('right').onclick=()=>windUp(1);
addEventListener('keydown',e=>{
 if(e.repeat)return;
 if(!playing&&e.target?.tagName!=='BUTTON'&&['Enter','Space'].includes(e.code)){e.preventDefault();return chapterTwo()}
 if(!playing)return;
 if(e.code==='Escape'){if(finished&&paused)$('hud').hidden=false;paused?leaveMenu():showMenu();return}
 if(paused||ending)return;
 if(e.code==='Space'){e.preventDefault();toggleOverview();return}
 if(e.code==='KeyP')$('hud').hidden=!$('hud').hidden;
 if(e.code==='KeyZ'&&journey.live)journey.undo();
 if(e.code==='KeyH')showMenu('help');
 keys[e.code]=true;
 if(e.code==='KeyQ'||e.code==='KeyE')windUp(e.code==='KeyQ'?-1:1)
});
addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('blur',suspended);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing&&!paused&&!ending)showMenu()});
const fingers=new Map();
let drag=null,pinch=0;
const spread=()=>{let [a,b]=fingers.values();return Math.hypot(a[0]-b[0],a[1]-b[1])};
$('view').onpointerdown=e=>{if(playing&&!paused&&!ending&&!folded){$('view').setPointerCapture(e.pointerId);
 fingers.set(e.pointerId,[e.clientX,e.clientY]);if(fingers.size>1){pinch=spread();drag=null;return}
 drag={x:e.clientX,y:e.clientY,travel:0,id:e.pointerId}}};
$('view').onpointermove=e=>{
 if(fingers.has(e.pointerId))fingers.set(e.pointerId,[e.clientX,e.clientY]);
 if(fingers.size>=2){
 let d=spread();if(overview)toggleOverview();
 zoom=clamp(zoom*max(1,pinch)/max(1,d),6,27);pinch=d;return
 }
 if(drag?.id===e.pointerId){
 let dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 drag.travel+=Math.hypot(dx,dy);
 if(drag.travel>6){
 if(overview)toggleOverview();yaw-=dx*.006;pitch=clamp(pitch+dy*.005,.095,1.411)
 }
 drag.x=e.clientX;drag.y=e.clientY
}};
$('view').onpointerup=e=>{if(drag?.id===e.pointerId&&drag.travel<7)pointTo(e.clientX,e.clientY)};
$('view').onlostpointercapture=e=>{fingers.delete(e.pointerId);if(e.pointerId===drag?.id)drag=null};
$('view').onwheel=e=>zoom=clamp(zoom+e.deltaY*.015,6,27);

$('stick').onpointerdown=e=>{$('stick').setPointerCapture(e.pointerId);moveStick(e)};
function moveStick(e){if(!$('stick').hasPointerCapture(e.pointerId))return;
 let rect=$('stick').getBoundingClientRect(),x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2,b=max(32,Math.hypot(x,y));
 stick.x=x/b;stick.y=y/b;$('stick').firstChild.style.transform='translate('+stick.x*31+'px,'+stick.y*31+'px)'}
$('stick').onpointermove=moveStick;$('stick').onlostpointercapture=()=>{stick.x=stick.y=0;$('stick').firstChild.style.transform=''};
let last=performance.now(),counter=0,fpst=last,adapt=last;

function frame(now){
 dt=min(.22,max(0,(now-last)*.001));last=now;
 if(!paused){
 t+=dt;
 world();camera();
 render(position,t,dusk,rise,!counter||!ren.soft||counter%6===0||journey.anim&&counter%3===0);
 if(++counter%10===0){
 let fps=10000/(now-fpst),cap=ren.soft?Math.min(1,Math.sqrt(576000/(innerWidth*innerHeight))):1;
 if(!quality&&playing&&now-adapt>1800&&!document.hidden){
 let bottom=ren.soft?Math.min(.68,Math.sqrt(293000/(innerWidth*innerHeight))):.65;
 let s=fps<(ren.soft?21:32)?Math.max(bottom,resolution*.83):fps>(ren.soft?39:55)?Math.min(cap,resolution*1.09):resolution;
 if(Math.abs(s-resolution)>.025){resolution=s;resize()}
 adapt=now
 }fpst=now}
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame);
