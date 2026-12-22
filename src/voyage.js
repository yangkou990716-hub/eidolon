import {text} from './legacyText.js'
import {scene,cam,ren,T,PI,H,clamp,sin,cos,abs,atan2,v,max,min,mix,smooth} from './world.js';
import {district} from './city.js';
import {pose,change,connections,walkable,open,solve,unit,floor} from './kinetics.js';
import {levels,regions} from './atlas.js';
import * as sound from './echo.js';
const $=id=>document.getElementById(id),Z=v(0,0,1),key='eidolon.voyage.2',ids=['○','I','II','III','IV','V','VI','VII'];
const names=text.actions;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),eq=(a,b)=>abs(a-b)<.04;
const direction=(a,b)=>atan2(sin(b-a),cos(b-a));
export class Voyage{
 constructor(say,mobile){
 this.say=say;this.mobile=mobile;this.live=false;
 let data={};try{data=JSON.parse(localStorage.getItem(key))||{}}catch{}
 this.data={index:0,reached:0,found:0,total:0,history:{},...data};
 if(!Number.isInteger(this.data.index)||!levels[this.data.index])this.data.index=0;
 if(!this.data.history||typeof this.data.history!=='object')this.data.history={};
 this.chart=document.createElement('canvas');this.chart.id='chart';$('pins').append(this.chart);
 this.pins=Array.from({length:8},()=>{let el=document.createElement('div');el.className='pin';$('pins').append(el);return el})
 }
 save(){
 let {data,index:i,state:s,at}=this;
 data.index=i;data.reached=max(data.reached,i);
 data.history[i]={s,at};
 try{localStorage.setItem(key,JSON.stringify(data))}catch{}
 }
 load(i,fresh=false,arrive=false){
 if(this.city)this.city.dispose();
 let l=this.l=levels[this.index=i],rec=!fresh&&this.data.history[i];
 if(!rec||!l.nodes[rec.at]||!Array.isArray(rec.s)||rec.s.length!==l.nodes.length||rec.s.some((x,j)=>!Number.isInteger(x)||x<l.nodes[j].lo||x>l.nodes[j].hi))rec=null;
 this.live=true;this.city=district(l);ren.clearMeshes?.();
 this.stack=[];this.route=[];this.age=this.wind=this.door=this.final=this.exit=this.ending=this.face=0;
 this.done=false;this.anim=null;
 this.restore(rec?.s||l.initial,rec?.at??0);
 this.roll=l.invert?PI:0;this.fromRoll=arrive&&i===4?0:arrive&&i===7?PI:this.roll;
 this.look=v(this.x,this.y+.81,this.z-2);
 this.approach=arrive;this.roll=this.fromRoll;
 if(this.fromRoll!==(l.invert?PI:0))sound.motion(4,true);
 $('hud').hidden=false;$('pins').hidden=false;$('turns').hidden=false;$('stick').style.visibility='';
 $('number').textContent=String(i+1).padStart(2,'0')+'  /  '+regions[l.region];
 $('name').textContent=l.name;$('chapter').style.opacity=1;
 $('veil').style.opacity=arrive?1:0;
 this.say(!i&&!rec?(this.mobile?text.boardTouch:text.boardKeys):(rec?text.loaded:l.legend),6);
 this.save()
 }
 restore(s,at){
 this.state=s;this.at=at;this.edges=connections(this.l,s);this.p=this.l.nodes.map((n,i)=>pose(n,s[i]));
 let {x,y,z}=this.p[at];Object.assign(this,{x,y,z,vx:0,vz:0,ph:s,anim:null,route:[],dry:false});
 this.wet=walkable(this.edges,0)
 }
 undo(){
 if(this.exit||this.final||this.ending)return;
 let rec=this.stack.pop();if(!rec){this.say(text.noUndo,2);return}
 this.restore(rec.s,rec.at);this.save();sound.bell(246.94,0,.055)
 }
 close(){
 this.live=false;this.city.dispose();this.city=null;$('pins').hidden=true;$('veil').style.opacity=0;
 for(let id of ['left','right'])$(id).classList.toggle('stop',false)
 }
 // Read only current solids in view. This must not call solve(), inspect future phases,
 // name an unseen destination or trigger a movement, camera turn or mechanical change.
 // Read the opaque district as rendered from this exact camera, only
 // when the player asks. Samples are on a central patch of the actual
 // deck; an in-frustum island hidden by a roof or another deck is not a
 // witness. Moving gears and the island's OWN furniture can mask it too.
 fieldSight(i,opaque,bounds=new Map()){
  const island=this.city.isles[i],q=this.p[i];
  if(!q||!island?.g.visible)return false
  const root=this.city.root;if(!root?.visible)return false
  if(!opaque){root.updateWorldMatrix(true,true);opaque=[];root.traverseVisible(m=>{if(m.isMesh&&m.material?.visible!==false&&(!m.material.transparent||m.material.depthWrite))opaque.push(m)})}
  const cast=new T.Raycaster();cast.layers.mask=cam.layers.mask
  const eye=cam.getWorldPosition(v()),hit=[],floorCast=new T.Raycaster();
  const below=v(0,-1,0).transformDirection(root.matrixWorld),top=below.clone().negate(),deck=[];
  island.g.traverseVisible(m=>{if(m.isMesh&&m.material?.visible!==false)deck.push(m)});
  // Cheap enclosing boxes reject triangles outside this short ray. Boxes
  // are valid only for this observation; a rotating gear cannot keep stale bounds.
  const hitBox=v();function nearRay(m,c){let b=bounds.get(m);
   if(!b){const geometry=m.geometry;if(!geometry.boundingBox)geometry.computeBoundingBox();b=geometry.boundingBox.clone().applyMatrix4(m.matrixWorld).expandByScalar(.003);bounds.set(m,b)}
   return b.containsPoint(c.ray.origin)||!!c.ray.intersectBox(b,hitBox)&&hitBox.distanceToSquared(c.ray.origin)<=c.far*c.far
  }
  let clear=0;
  for(const [dx,dz] of [[0,0],[-.95,-.62],[.95,-.62],[-.95,.62],[.95,.62]]){
   const sample=root.localToWorld(v(q.x+dx,q.y+.43,q.z+dz))
   floorCast.set(sample,below);floorCast.far=.85;const floor=floorCast.intersectObjects(deck.filter(m=>nearRay(m,floorCast)),false).find(h=>h.face&&h.face.normal.clone().transformDirection(h.object.matrixWorld).dot(top)>.62);
   if(!floor)continue;
   const point=floor.point.clone().addScaledVector(top,.035),ndc=point.clone().project(cam)
   if(ndc.z< -1||ndc.z>1||abs(ndc.x)>.95||abs(ndc.y)>.89)continue;
   const dir=point.clone().sub(eye),dist=dir.length();if(dist<.20)continue;
   cast.set(eye,dir.multiplyScalar(1/dist));cast.near=.10;cast.far=dist-.07
   let blocked=false
   for(const mesh of opaque){if(!cast.layers.test(mesh.layers)||!nearRay(mesh,cast))continue;hit.length=0;mesh.raycast(cast,hit);if(hit.length){blocked=true;break}}
   if(!blocked&&++clear>=2)return true
  }
  return false
 }
 fieldRelation(branch=false){
  const {l,p,at}=this,here=p[at],n=l.nodes[at];
  if(this.final>0&&this.final<1)return '門後的階梯還在展開。等它停穩，再看哪一級能落腳。';
  if(this.final===1)return '階梯已經展開，階面從門後往外延伸。';
  if(this.anim||this.exit)return '等踏面停靠，再對照門檻；現在重合的只是運動中的輪廓。';
  let opaque=null;const bounds=new Map();
  const evidence=i=>{if(i===at)return false;if(!opaque){opaque=[];this.city.root.updateWorldMatrix(true,true);this.city.root.traverseVisible(m=>{if(m.isMesh&&m.material?.visible!==false&&(!m.material.transparent||m.material.depthWrite))opaque.push(m)})}return this.fieldSight(i,opaque,bounds)};
  const joined=i=>this.edges.some(e=>e.includes(at)&&e.includes(i));
  if(branch){
   if(l.secret>=0&&(this.data.found>>this.index&1))return '這區的回音已收下，原來的菱形不會再出現。';
   return '支路用懸空的菱形作記號。先找看得清楚的踏面；沒看見菱形就不標方向。'
  }
  const targets=p.map((q,i)=>({i,q,d:Math.hypot(q.x-here.x,q.z-here.z)})).filter(x=>x.i!==at&&x.i!==l.secret&&this.city.isles[x.i]?.g.visible);
  targets.sort((a,b)=>Math.hypot(a.d,a.q.y-here.y)-Math.hypot(b.d,b.q.y-here.y)||a.i-b.i);
  // The first proven visible deck in the same distance/tie order is exactly
  // what testing every deck then sorting would return. Do not trace the rest.
  const target=targets.find(x=>evidence(x.i));
  if(!target)return '從這個角度看不到另一個清楚的踏面。可以轉頭或俯瞰，角色都不必離開原位。';
  const {i,q,d}=target,dy=q.y-here.y;
  const name=i===0?'出發臺':i===l.goal?'門臺':'平臺 '+ids[i],label='腳下與'+name+'：';
  const metre=x=>Number(x.toFixed(2))+' 公尺';
  if(abs(dy)>.01)return label+'柱上刻度顯示，對面比你'+(dy>0?'高':'低')+' '+metre(abs(dy))+'。從上面看似相接，其實不同層。';
  if(joined(i))return label+'同高，兩端已有連續踏面。'+(l.water?(this.wet.has(at)?'你這邊的水槽也通到泉眼。':'但腳下這側並未通到泉眼。'):'可以在原地轉頭，從側面核對。');
  if(abs(d-unit)>.02)return label+'兩座平臺一樣高，但邊緣之間還隔著空隙。';
  const mouth=(node,phase,dx,dz)=>!node.ports||node.ports.includes((Math.round(atan2(dx,-dz)*2/PI)-phase+8)%4);
  const a=mouth(n,this.state[at],q.x-here.x,q.z-here.z),b=mouth(l.nodes[i],this.state[i],here.x-q.x,here.z-q.z);
  return label+'同高，'+(!a&&!b?'兩邊水槽的開口都沒朝著對方。':!a?'你這邊的水槽開口沒朝向對岸。':!b?'對岸的水槽開口沒朝向你。':'中間沒有連續踏面。');
 }
 hint(target=this.l.goal){
 if(this.final)return text.stairs;
 let path=solve(this.l,this.state,this.at,target);
 if(!path)return text.rewind;
 if(!path.length)return target===this.l.goal?text.gold:text.star;
 let [i,d]=path[0],cmd=d>0?(this.mobile?'右箭頭':' E'):(this.mobile?'左箭頭':' Q');
 return text.move(ids[i],cmd)
 }
 windUp(dir){
 if(this.anim||this.exit||this.final||this.ending)return;
 const {state:s,l,at:i,p}=this,n=l.nodes[i];
 if(!n.drive||dist(this,p[i])>2.19){
 this.say(text.numbered,2.7);return
 }
 let next=change(l,s,i,dir);
 if(!next){
 let [j]=n.drive.find(([j,d])=>{let m=l.nodes[j],q=s[j]+d*dir;return !m.cycle&&(q<m.lo||q>m.hi)});
 this.say(text.stop(ids[j]),2);sound.bell(82.41,0,.036);return
 }
 this.stack.push({s,at:i});this.route=[];this.vx=this.vz=0;
 let duration=n.kind==='wheel'?2.66:n.kind==='orbit'?2.32:n.kind==='leaf'?1.43:1.82;
 let moving=new Set(n.drive.map(([j])=>j));
 this.anim={age:0,duration,i,dir,moving,next,f:0,start:this.wind,after:connections(l,next)};
 sound.motion(duration);sound.coupling(n.kind,(p[n.drive[1]?.[0]??i].x-this.x)/15,duration);
 this.data.total++;$('caption').style.opacity=0
 }
 advance(dt){
 let m=this.anim;let f=m.f=clamp((m.age+=dt)/m.duration);
 let u=clamp((f-.153)/.66),q=.53*smooth(u)+.47*u**3*(10+u*(-15+6*u));
 q+=.004*sin(clamp((f-.8)/.18)*PI*2)*smooth((1-f)*8);
 this.wind=m.start+m.dir*q;
 let ph=this.ph=this.state.slice();
 for(let [j,d] of this.l.nodes[m.i].drive)ph[j]+=m.dir*d*q;
 let old=this.p[m.i],p=this.p=this.l.nodes.map((n,i)=>pose(n,ph[i])),a=p[m.i],da=a.a-old.a;
 let dx=this.x-old.x,dz=this.z-old.z;
 this.x=a.x+dx*cos(da)+dz*sin(da);this.z=a.z-dx*sin(da)+dz*cos(da);this.face+=da;this.y=a.y;
 if(f>=1){
 this.anim=null;this.edges=m.after;this.ph=this.state=m.next;
 this.wet=walkable(this.edges,0);this.save();
 if(this.edges.some(e=>e.includes(m.i)))sound.bell([329.63,246.94,392,440,293.66][this.l.region],0,.052)
 }
 }
 valid(x,z){
 let {p,at,y}=this,point={x,z};
 if(this.final===1&&abs(x-this.city.end.x)<1.49&&z<=this.city.end.z&&z>=this.city.end.z-27.3)return true;
 if(this.final===1&&z<this.city.end.z-1.8)return false;
 if(this.anim)return dist(point,p[at])<=2.19&&(this.l.nodes[at].kind!=='slide'||abs(x-p[at].x)<1.54||abs(z-p[at].z)>1.72);
 for(let i=0;i<p.length;i++)if(eq(y,p[i].y)&&dist(point,p[i])<=2.21){
 let n=this.l.nodes[i];
 if(n.kind==='slide'&&abs(x-p[i].x)>1.54&&abs(z-p[i].z)<1.72)return false;
 if(i===this.l.goal&&z<p[i].z-1.1&&!this.final)return false;
 return true
 }
 for(let [i,j] of this.edges){
 let a=p[i],b=p[j];if(!eq(y,a.y))continue;
 let ux=(b.x-a.x)/unit,uz=(b.z-a.z)/unit,rx=x-a.x,rz=z-a.z;
 if(abs(rx*uz-rz*ux)<.96&&abs(rx*ux+rz*uz-unit/2)<unit/2)return true
 }
 return false
 }
 go(i){
 if(this.anim||this.exit||this.ending||this.final&&this.final<1)return;
 if(this.final===1){let a=this.city.end;this.route=[a,{x:a.x,y:a.y+3.96,z:a.z-26.4}];if(this.z<a.z)this.route.shift();return}
 let from=this.at,prev={[from]:-1},seen=[from];
 for(let k of seen)for(let [a,b] of this.edges){
 let u=a===k?b:b===k?a:null;if(u!==null&&prev[u]==null){seen.push(u);prev[u]=k}
 }
 if(prev[i]==null){this.say(text.apart,2);return}
 this.route=[];for(let j=i;j!==-1;j=prev[j])this.route.unshift(this.p[j]);
 if(this.route.length>1){
 let a=this.p[from],b=this.route[1];
 if(dist(this,a)<.22||dist(this,a)+dist(this,b)<unit+.07)this.route.shift()
 }
 }
 tap(x,y,ray){
 let pos=ray.origin.clone().applyAxisAngle(Z,-this.roll),d=ray.direction.clone().applyAxisAngle(Z,-this.roll);
 if(this.final===1){this.go(this.l.goal);return}
 let best=null,score=Infinity;
 this.p.forEach((p,i)=>{
 let t=(p.y-pos.y)/d.y,hit=pos.clone().addScaledVector(d,t);
 let pin=this.pins[i],near=pin.screen?Math.hypot(pin.screen.x-x,pin.screen.y-y):Infinity;
 let delta=dist(p,hit),s=near<17?-2+near*.04:delta;
 if(delta<1.88)s=delta*.27-2.4;
 if(t>0&&s<score&&s<3.1){best=i;score=s}
 });
 if(best!=null)return this.go(best);
 let dest=pos.addScaledVector(d,(this.y-pos.y)/d.y);
 if(this.valid(dest.x,dest.z))this.route=[dest]
 }
 walk(dt,h,f,yaw){
 let k=4.78/max(1,Math.hypot(h,f)),tx=(h*cos(yaw)-f*sin(yaw))*k,tz=(-f*cos(yaw)-h*sin(yaw))*k;
 if(h||f)this.route=[];
 let dest=this.route[0];if(dest){
 let len=dist(this,dest),s=min(4.78,len/max(.059,dt))/max(.001,len);tx=(dest.x-this.x)*s;tz=(dest.z-this.z)*s;
 if(len<.15){this.route.shift();this.vx=this.vz=tx=tz=0}
 }
 let b=1-Math.exp(-dt*(dest?27:h||f?14:20));
 this.vx=mix(this.vx,tx,b);this.vz=mix(this.vz,tz,b);
 let n=Math.ceil(dt/.012);
 for(let j=0;j<n;j++){
 let x=this.x+this.vx*dt/n,z=this.z+this.vz*dt/n;
 if(this.valid(x,z)){this.x=x;this.z=z}
 else if(this.valid(x,this.z)){this.x=x;this.vz=0}
 else if(this.valid(this.x,z)){this.z=z;this.vx=0}
 else this.vx=this.vz=0
 }
 if(this.final===1)this.y=this.city.end.y+clamp((this.city.end.z-this.z-2.2)/21.72)*3.96;
 let speed=Math.hypot(this.vx,this.vz);
 if(speed>.2)this.face+=direction(this.face,atan2(-this.vx,-this.vz))*(1-Math.exp(-dt*16));
 if(!this.anim&&!this.final){
 let i=this.p.findIndex(a=>eq(a.y,this.y)&&dist(this,a)<2.21);
 if(i>=0&&i!==this.at){
 this.at=i;this.save();this.dry=false;
 if(this.l.nodes[i].drive)sound.bell(493.88,0,.028)
 }
 }
 if(!Number.isFinite(this.x+this.y+this.z)||!this.valid(this.x,this.z)&&!this.final)this.restore(this.state,this.at)
 }
 update(t,dt,h,f,yaw){
 this.age+=dt;
 let {l,index:i}=this;
 this.roll=mix(this.fromRoll,l.invert?PI:0,smooth(this.age/4));
 let prev=this.door;
 if(this.anim)this.advance(dt);
 if(!this.exit&&!this.ending&&(!this.final||this.final===1))this.walk(dt,h,f,yaw);
 else this.vx=this.vz=0;
 let unlocked=!this.anim&&open(l,this.edges,this.at);
 this.door=clamp(this.door+dt*(unlocked?1.23:-1.6));
 if(this.door===1&&prev<1){sound.bell(523.25,0,.06);sound.bell(659.26,.37,.04)}
 if(!this.anim&&!this.exit&&!this.final){
 if(l.secret>=0&&dist(this,this.p[l.secret])<1.13&&this.at===l.secret&&!(this.data.found>>i&1)){
 this.data.found|=1<<i;this.save();this.say(l.record,6.2);sound.memory(l.region)
 }
 if(this.at===l.goal&&dist(this,this.p[l.goal])<1.23){
 if(this.door===1){
 this.route=[];sound.motion(l.final?6.7:2.04,true);this.save();
 if(l.final){this.final=.00001;this.say(text.pillars,3)}
 else this.exit=.0001
 }else if(l.water&&!unlocked&&!this.dry){this.dry=true;this.say(text.spring,4)}
 }
 }
 if(this.exit){
 this.exit=clamp(this.exit+dt/2.18);this.face+=direction(this.face,0)*min(1,dt*3);
 this.x=mix(this.x,this.city.end.x,min(1,dt*5));this.z=mix(this.z,this.city.end.z-1,min(1,dt*4))
 }
 if(this.final){
 let was=this.final;this.final=clamp(this.final+dt/7.45);
 if(was<1&&this.final===1){this.say(text.crown,4);sound.memory(4)}
 if(this.city.end.z-this.z>24.9&&!this.ending){this.ending=.001;sound.memory(3);sound.bell(146.83,.8,.15);this.data.won=true;this.save()}
 if(this.ending){this.ending+=dt;this.face+=direction(this.face,0)*min(1,dt*3)}
 }
 $('veil').style.opacity=this.exit?smooth((this.exit-.48)/.48):this.approach?1-smooth(this.age/1.27):0;
 let n=l.nodes[this.at],focus=dist(this,this.p[this.at])<2.2&&n.drive?this.at:-1;
 $('turns').hidden=!!(this.exit||this.final);
 $('mode').textContent=this.anim?text.turning:focus>=0?names[n.kind]:text.board;
 $('turns').classList.toggle('held',focus>=0);
 for(let [id,d] of [['left',-1],['right',1]])$(id).classList.toggle('stop',focus>=0&&!change(l,this.state,focus,d));
 $('chapter').style.opacity=this.age<7?1:.68;
 this.city.update({t,won:this.data.won,roll:this.roll,p:this.p,ph:this.ph,anim:this.anim,edges:this.edges,wet:this.wet,found:this.data.found>>i&1,door:this.door,focus,wind:this.wind,final:this.final,exit:this.exit,route:this.route});
 let speed=Math.hypot(this.vx,this.vz);
 sound.update(t,4+l.region,speed*dt,this.anim,this.roll);
 this.speed=speed/4.78;this.force=this.anim?sin(PI*this.anim.f):sin(this.final*PI)
 }


 // This diagram projects real detents and joins, including those hidden behind a tall drum.
 survey(w){
 let c=this.chart;
 if(w<.25||this.final||this.exit){c.hidden=true;return}
 c.hidden=false;c.style.opacity=smooth((w-.25)/.64);
 let ratio=min(2,devicePixelRatio);
 if(c.width!==Math.round(innerWidth*ratio)||c.height!==Math.round(innerHeight*ratio)){
 c.width=Math.round(innerWidth*ratio);c.height=Math.round(innerHeight*ratio)
 }
 let ctx=c.getContext('2d');if(!ctx.setTransform)return;
 ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,innerWidth,innerHeight);
 let project=p=>{let d=v(p.x,p.y+.18,p.z).applyAxisAngle(Z,this.roll).project(cam);return [(d.x+1)*innerWidth*.5,(1-d.y)*innerHeight*.5]};
 let ring=(a,r,col,line=1.2)=>{ctx.beginPath();ctx.arc(...a,r,0,2*PI);ctx.strokeStyle=col;ctx.lineWidth=line;ctx.stroke()};
 let light='#ffdc96',water='#9bfafd',d=this.l.nodes[this.at].drive;
 ctx.lineCap='round';ctx.lineJoin='round';
 ctx.shadowColor='#081823';ctx.shadowBlur=4;
 if(d)for(let [j] of d){
 let n=this.l.nodes[j];
 if(n.kind==='leaf')continue;
 ctx.lineWidth=1.4;ctx.strokeStyle='#ffdaa573';ctx.beginPath();
 let end=n.cycle||n.hi;
 for(let k=n.lo;k<=end*12;k++)ctx.lineTo(...project(pose(n,k/12)));
 ctx.stroke();
 for(let k=n.lo;k<=n.hi;k++)ring(project(pose(n,k)),3.1,light)
 }
 for(let [i,j] of this.edges){
 if(this.anim&&(this.anim.moving.has(i)||this.anim.moving.has(j)))continue;
 let a=project(this.p[i]),b=project(this.p[j]);ctx.strokeStyle=this.l.water&&this.wet.has(i)?water:'#fff2c3b3';
 ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke()
 }
 for(let i=0;i<this.p.length;i++){
 let a=project(this.p[i]),j=this.l.nodes[i];
 if(j.kind==='goal'||j.kind==='echo'||!i){
 if(j.kind==='echo'&&(this.data.found>>this.index&1))continue;
 ctx.save();ctx.translate(...a);if(i)ctx.rotate(PI/4);ctx.lineWidth=2;ctx.strokeStyle=!i&&this.l.water?water:light;
 ctx.strokeRect(-6,-6,12,12);ctx.restore()
 }
 if(j.ports){
 ctx.lineWidth=3;ctx.strokeStyle=this.l.water&&this.wet.has(i)?water:'#ffdaa5';
 for(let b of j.ports){
 let q=this.p[i],angle=b*H-q.a;
 let pt=project({x:q.x+2.44*sin(angle),y:q.y,z:q.z-2.44*cos(angle)});
 ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...pt);ctx.stroke()
 }
 }
 }
 let hero=project(this);ring(hero,8,'#ff7241',3);ring(hero,10.5,'#fff6d5',1.6)
 }
 camera(dt,wide,yaw,pitch,zoom){
 let {l,p,anim,roll,age}=this,d=l.region,portrait=cam.aspect<1;
 const draw=smooth(min(this.final*3,1))*smooth((1-this.final)*3),closing=smooth(this.ending/6);
 let pulse=anim?sin(PI*anim.f):0,travel=smooth(this.exit),rise=this.final,blend=1-Math.exp(-dt*7.4);
 let approach=(1-smooth(age/3.95)),inverting=sin(roll);
 let w=wide*(1-max(draw,travel,closing)),a=yaw*(1-max(draw,closing,travel))+.46*draw+.41*inverting+.5*closing;
 let target=v(this.x,this.y+1,this.z).addScaledVector(v(-sin(a),0,-cos(a)),2.5+draw*5.3+closing*.2+travel*1.8);
 let box=new T.Box3();
 for(let n of l.nodes){
 for(let i=n.lo;i<=n.hi;i++){
 let {x,y,z}=pose(n,i);box.expandByPoint(v(x,y,z))
 }}
 let mid=box.getCenter(v()),size=box.getSize(v());
 if(!anim&&w<.6){
 let next=this.edges.filter(e=>e.includes(this.at)).map(([a,b])=>p[this.at===a?b:a]).find(k=>k.z<=this.z+.1);
 if(next&&this.at===0){target.x+=clamp(next.x-this.x,-6,6)*.37;target.y+=clamp(next.y-this.y,-5,5)*.35}
 }
 let survey=max((size.x+9)/cam.aspect,size.z+10+size.y*.55)*.88;
 if(l.rose){a+=.44*w;survey=max(survey,(size.x+size.z*.44+9)/cam.aspect*.87)}
 target.lerp(mid,w);this.look.lerp(target,blend);
 let angle=mix(pitch, l.rose?.9:d===1?1.04:1.34,w);
 angle=mix(angle,.24,max(approach*.93,inverting*.84,draw,travel));
 angle=mix(angle,.049,closing);
 if(!w&&l.nodes[this.at].kind==='wheel')angle-=pulse*.19;
 let distance=mix(zoom*(portrait?1.22:1)+pulse*2.4+draw*4+inverting*5,survey,w);
 distance=mix(distance,10,max(travel,closing));
 let fov=53+16*w+draw*8+closing*8;
 if(abs(fov-cam.fov)>.002){cam.fov=fov;cam.updateProjectionMatrix()}
 let cp=v(sin(a)*cos(angle),sin(angle),cos(a)*cos(angle)).multiplyScalar(distance).add(this.look);
 for(let m of this.city.wheels){
 let t=(m.position.z-this.z)/(cp.z-this.z);
 m.visible=w<.82&&!(t>.02&&t<1.5)
 }
 let local=v(this.x,this.y+.82,this.z),seg=cp.clone().sub(local);
 for(let i=0;i<p.length;i++){
 let g=this.city.isles[i].g,u=p[i],dx=u.x-local.x,dz=u.z-local.z;
 let k=(dx*seg.x+dz*seg.z)/max(.001,seg.x*seg.x+seg.z*seg.z);
 let high=l.nodes[i].kind==='slide'?4:i===l.goal?6.2:1.2;
 g.visible=i===this.at||w>.77||!(k>.04&&k<1.15&&local.y+k*seg.y<u.y+high&&Math.hypot(dx-k*seg.x,dz-k*seg.z)<2.83)
 }
 cam.position.copy(cp).applyAxisAngle(Z,roll);cam.up.set(-sin(roll),cos(roll),0);
 cam.lookAt(this.look.clone().applyAxisAngle(Z,roll));cam.updateMatrixWorld();
 this.survey(w);
 let held=l.nodes[this.at],on=held.drive&&dist(this,p[this.at])<2.2;
 this.pins.forEach((el,i)=>{
 el.screen=null;el.hidden=true;
 if(!p[i]||!l.nodes[i].drive||this.final||this.exit||!this.city.isles[i].g.visible)return;
 let n=l.nodes[i],q=p[i],link=on&&held.drive.find(([u])=>i===u);
 let dot=v(q.x,q.y+(w>.5?.68:n.kind==='slide'?3.83:1.94),q.z).applyAxisAngle(Z,roll).project(cam);
 if(dot.z>1||dot.z< -1||abs(dot.x)>1||abs(dot.y)>1)return;
 let x=(dot.x+1)*innerWidth/2,y=(1-dot.y)*innerHeight/2;
 if(y<70&&w<.42)return;
 let current=i===this.at&&on;
 if(w>.06)y-=min(32,innerHeight*.04)*w;
 el.hidden=w<.3&&current;el.className='pin'+(link?' paired':'');
 el.textContent=ids[i]+(link&&!current?(link[1]<0?' −':' +'):'')+((w>.55||d===1)&&!n.cycle?'  ·  '+(this.state[i]-n.lo+1)+'/'+(n.hi-n.lo+1):'');
 if(el.hidden)el.screen=null;else{el.screen={x,y};el.style.left=x+'px';el.style.top=y+'px'}
 })
 }
}
