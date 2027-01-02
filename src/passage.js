import {isWedge} from './wedge-zone-rules.js'
import {markFold,tickPartner,cancelPartner} from './partner.js'
import {ground,locate,tread} from './support.js'
import {currentCourt} from './xuanshi.js'
import {preferences,intro,deltaOf,interpolate,tools,forecast} from './navigation.js'
import {knownSignals,respond} from './signals.js'
import {normalize} from './migration.js'
import {lastAction,discovery,purpose} from './guide.js'
import {aimSight,sightCamera} from './sighting.js'
import {exposure} from './light.js'
import {T,cam,scene,v,PI,H,clamp,smooth,mix,render,ren,group,halo} from './world.js'
import {names,zones,initial,journeyStart,regions,flow,poses,bridges,area,options,milestone,mod,path} from './instrument.js'
import {build} from './cosmos.js'
import {traveler} from './pilgrim.js'
import * as sound from './echo.js'
const key=location.hash==='#duet'?'eidolon.duet.rehearsal':'eidolon.infinite.3',X=v(1,0,0),Y=v(0,1,0),Z=v(0,0,1)
const quat=(axis,a)=>new T.Quaternion().setFromAxisAngle(axis,a)
const pt=p=>v(p.x,p.y,p.z)
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const duration={miss:1.8,switch:1.2,reflection:1.6,model:1.45,balance:4.35,swing:5.04,vault:5.52,pour:2.39,screw:2.22,hinge:3.24,slide:1.89,leaf:1.73,wheel:2.13,house:3.16,orbit:2.62,lift:2.31,link:4.58,duet:5.2,final:13}
const scale=[.145,.28,.11,.57,.48,.14,.36]
function read(){try{let data=JSON.parse(localStorage.getItem(key));normalize(data)
 if(names[data.at]&&Object.keys(initial).every(k=>Number.isInteger(data.s[k])))return data}catch{}}
export class Passage{
 constructor(notify=()=>{}){
  this.rehearsal=location.hash==='#duet'
  this.prefs=preferences();this.say=notify;this.city=build();this.pilot=traveler(true);this.saved=read()
  this.time=0;this.live=false;this.stack=[];this.memories=[];this.phase=0;this.survey=false;this.wide=0;this.anim=null
  this.stick=[0,0];this.keys={};this.bearing=0;this.yaw=0;this.pitch=.52;this.zoom=17;this.cy=0;this.cp=.52;this.cz=17
  this.dusk=.11;this.foot=v();this.focus=v(0,0,15);this.route=[];this.speed=0
  this.resetTo({s:initial,at:'a',count:0})
 }
 snapshot(){return {s:this.s,at:this.at,count:this.count}}
 save(){
  if(!this.live||this.partner)return
  const d={...this.snapshot(),stack:this.stack.slice(-72),mem:this.memories,signals:this.signals.slice(),marks:this.marks,won:this.won,visited:this.visited}
  try{localStorage.setItem(key,JSON.stringify(d));this.persisted=true}catch{this.persisted=false}
  this.savedAt=this.time
  this.saved=d
 }
 start(fresh=false,origin=journeyStart){
  this.partner=null
  const d=fresh?null:this.saved
  this.signals=knownSignals(d)
  this.live=true;this.won=!!d?.won;this.done=false;this.stack=d?.stack||[];this.marks=d?.marks||{};this.memories=d?.mem||[];this.visited=d?.visited||['a']
  this.resetTo(d||{s:origin,at:'a',count:0});this.visit(this.at)
  const prior=d&&lastAction(this)
  if(prior?.id==='c'&&this.at==='c')this.result={...forecast(prior.s,'c',prior.index),applied:true,started:this.time}
  this.intro=d||this.prefs.reduce?0:1.85;this.save();this.say(d?'已回到上次停留的地方。':'',2.4,'ambient')
 }
 resetTo(d){
  this.returnBend=false;this.mapTarget=null;this.reply=null;this.result=null;this.crossing=null;this.sight=null;this.boarding=false
  this.offer=false;this.lastMove=this.time;this.cooldown=0;this.mistakes=0;this.trail=[];this.preview=null;this.inspect=null;this.observe=false
  this.pending=null;this.aimExit=null;this.watch=0;this.odometer=0;this.at=d.at;this.s=d.s;if(!this.s.final)this.won=false;this.count=d.count||0;this.anim=null;this.route=[];this.ending=0;this.done=false
  this.p=poses(this.s);this.edges=bridges(this.s);this.ground=ground(this.p,this.edges,this.city.nodes,this.s);this.pos=pt(this.p[this.at]);this.face=0;this.speed=0
  this.wide=0;this.survey=false;this.phase=this.s.final;this.focus.copy(this.pos);this.centre(true)
  if(this.at==='bolt'&&this.s.shutter&&this.s.hook===2)this.faceRoom(1)
  if(this.at==='lip'&&this.s.court===3){this.faceTo('rest');this.cy=this.yaw;this.cp=this.pitch;this.cz=this.zoom}
 }
 ringPair(pitch){
  sound.bell(pitch,.42,.072)
  sound.bell(pitch*1.5,.93,.06)
 }
 replyToLamp(){
  const response=respond(this)
  if(!response)return
  this.ringPair(response.pitch)
  return response.text
 }
 visit(i){
  if(this.partner)return
  let z=zones[i]
  if(!this.marks[z])this.marks[z]=this.snapshot()
  this.note('walk:'+i)
  if(!this.visited.includes(i)){
   this.progress()
   this.visited.push(i)
   if(!intro(this)&&tools[i]&&this.prefs.mode!==2){
    this.say(purpose[i]?names[i]+' · '+purpose[i]:tools[i],4.6,'ambient')
   }
   if(['chime','z'].includes(i)&&!this.memories.includes(i)){
    this.memories.push(i);sound.memory(i==='chime'?0:3);this.say(i==='chime'?'雙星鐘樓  ·  旅人舉起手，天上的星也舉起了手。':'棲星庭  ·  原來每一盞星光，都有人在等。',8)
   }
  }
  if(this.s.link&&!this.s.duet&&this.prefs.mode!==2&&(i==='l'||i==='o')&&!this.s.sun)
   this.say(this.s.gear?'輪軸咬合。在初始鉸橋的倒面撥弦。':'輪軸分離。在初始鉸橋的左牆撥弦。',4.8)
  if(this.s.duet&&(i==='v'||i==='l')&&!this.memories.includes('duet')&&this.prefs.mode!==2){
   // Moving past the midpoint changes the station, but not our destination.
   const target=(this.crossing??i)==='v'?'離合臺':'下弦門'
   this.say('沿青色雙線走到'+target+'，聽兩岸的鐘聲合奏。',5)
  }
  if(i==='a'&&this.s.link){
   const answer=this.replyToLamp()
   if(answer)this.say(answer,5)
  }
  this.save()
 }
 // A station changes at the midpoint. A memory needs both actual landings.
 // Do not infer a crossing from saves, map selections, or the long way round.
 checkCrossing(){
  if(!this.s.duet||this.s.final||this.memories.includes('duet'))return
  const {v:a,l:b}=this.p,{x,z}=this.pos,dx=b.x-a.x,dz=b.z-a.z
  const length=Math.hypot(dx,dz)
  const u=((x-a.x)*dx+(z-a.z)*dz)/length
  const side=Math.abs((x-a.x)*dz-(z-a.z)*dx)/length
  const dock=Math.hypot(x-a.x,z-a.z)<2.6?'v':Math.hypot(x-b.x,z-b.z)<2.6?'l':null
  if(this.pending||!['v','l'].includes(this.at)||!dock&&(side>1.58||u<0||u>length)){
   this.crossing=null;return
  }
  if(!dock)return
  if(!this.crossing){this.crossing=dock;return}
  if(this.crossing===dock)return
  this.crossing=null;this.memories.push('duet')
  sound.memory(1);this.say('星光回憶 · 雙弦合鳴。從下弦門直通離合臺，省下近 36 公尺。',7)
  this.save()
 }
 progress(){this.offer=false;this.mistakes=0;this.lastMove=this.time;this.trail=[]}
 note(event){
  if(this.trail.at(-2)===event||event==='miss'||event==='map'&&this.trail.at(-1)==='map')this.mistakes++
  this.trail.push(event);this.trail=this.trail.slice(-6)
 }
 helpCheck(){
  let level=this.prefs.mode===0?2:this.prefs.assist
  if(this.partner||!level||this.prefs.mode===2||this.won||this.anim||this.route.length||this.ending||this.observe||this.preview||this.speed>.16||this.time<this.cooldown){this.offer=false;return}
  let elapsed=this.time-this.lastMove
  if(elapsed>(level===2?42:110)||this.mistakes>=(level===2?2:3)&&elapsed>9)this.offer=true
 }
 dismiss(){this.progress();this.cooldown=this.time+80}
 // 交叉繞索把配重和房間一起帶走，兩者始終相連，不能等新橋事件才轉向。
 faceRoom(t){
  const start=this.anim?.sy??0
  this.cy=this.yaw=start+angle(start,PI)*t
  this.cp=this.pitch=mix(this.anim?.sp??.51,.77,t)
 }
 faceTo(id){
  let target=pt(this.p[id]).sub(this.pos).applyQuaternion(this.frame().invert())
  if(Math.hypot(target.x,target.z)<.03){this.centre();return}
  this.yaw=Math.atan2(-target.x,-target.z);this.pitch=.48;this.zoom=cam.aspect<1?19:17
  if(this.at==='lip'&&id==='rest'){this.pitch=.61;this.zoom=17}
  if(this.at==='fork'&&id==='wing'){this.pitch=.61;this.zoom=17}
  this.survey=false;this.manual=false;this.watch=4;this.aimExit=id
 }
 centre(instant=false){
  this.manual=false;this.yaw=0;this.pitch=.51;this.zoom=16.8
  if(instant){this.cy=this.yaw;this.cp=this.pitch;this.cz=this.zoom}
 }
 undo(){
  if(this.partner)return cancelPartner(this)
  if(this.anim||this.ending)return
  let old=this.stack.pop()
  if(old){this.resetTo(old);this.save();sound.bell(261.63);this.say('已回到上一次操作前。',2)}else this.say('這裡是旅程的起點。',2)
 }
 rewind(){
  if(this.partner)cancelPartner(this)
  let z=zones[this.at],d=this.marks[z]
  if(!d)return
  this.stack.push(this.snapshot());this.resetTo(d);this.save();this.say('已還原初次抵達這一區時的整座星儀。',4)
 }
 click(x,y){
  let ray=new T.Raycaster()
  ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},cam)
  let best=Infinity,id
  let reach=area(this.edges,this.at)
  for(let j of reach){
   let p=this.p[j],center=pt(p),d=ray.ray.distanceToPoint(center)
   let pos=center.clone().project(cam),near=Math.hypot((pos.x+1)*innerWidth/2-x,(1-pos.y)*innerHeight/2-y)
   if(pos.z>1||pos.z< -1)continue
   let val=d<3.42||near<29?near:Infinity
   if(val<best){id=j;best=val}
  }
  if(!id)for(let [a,b] of this.edges)if(reach.has(a)){
   let mid=v(),dist=ray.ray.distanceSqToSegment(pt(this.p[a]),pt(this.p[b]),v(),mid)
   if(dist<3.61&&dist<best){let closer=mid.distanceTo(pt(this.p[a]))<mid.distanceTo(pt(this.p[b]))?a:b;id=a===this.at?b:b===this.at?a:closer;best=dist}
  }
  if(id){
   if(this.observe){this.inspect=id;this.say(names[id]+' · '+(tools[id]||'沿著金線行走。'),3)}
   else this.say(names[id]+' · '+(tools[id]||'沿著金線行走。'),3)
  }else this.note('miss')
 }
 command(index,access){
  if(!this.live||this.anim||this.ending||this.sight)return false
  if(this.s.small&&this.pos.distanceToSquared(pt(this.p[this.at]))>this.ground[this.at].rr)return false
  if(this.partner&&(this.partner.mode!=='record'||this.at!=='turn')){
   this.say('殘影正在掌管折橋。可先停止合作。',2);return false
  }
  let s=this.s,i=this.at,acts=options(s,i,access),a=acts[index]
  if(!a&&acts.length===1&&index===1&&!access)a=acts[0]
  if(!a){this.say('沿金線走到帶星紋的機關。',2.7);return false}
  if(!a.next){this.note('miss');this.say(a.blocked,3,'blocked');sound.bell(82.41,0,.036);return false}
  let {next,kind}=a;this.preview=null;this.offer=false;this.inspect=null
  if(this.pos.distanceTo(pt(this.p[i]))>.026){
   this.route=[i];this.pending={i,index,access,held:this.input().normalize()}
   this.say('正在靠近'+names[i]+'，準備'+a.label+'。',1.6)
   return true
  }
  if(this.partner){markFold(this);return true}
  let time=kind==='hinge'&&i==='o'&&!this.count?6.3:duration[kind]??(kind==='wedge-yoke'?3.8:1.4)
  if(i==='c'&&s.study&&next.claw&&!this.prefs.reduce)time=2.4
  if(i==='l'&&index===1)time=3.52
  // Shorten retries on this mechanism only. The first bridge, new
  // transformations and story beats always play in full.
  const repeat=this.stack.some((d,j)=>{
   if(d.at!==i)return false
   const previous=options(d.s,i)[index]
   if(previous?.label!==a.label||!previous.next)return false
   if(kind==='hinge'&&i==='o'&&d.s.roll!==s.roll)return false
   const after=this.stack[j+1]?.s??s
   return Object.keys(initial).every(k=>previous.next[k]===after[k])
  })
  if(repeat&&this.count&&!['n','l','u'].includes(i)&&['wheel','slide','leaf','pour','screw','hinge','house','lift'].includes(kind))
   time=Math.max(1.05,time*.59)
  if(kind==='hinge'&&currentCourt(s)?.id===i&&s.court===next.court&&
     this.stack.some(d=>d.at===i&&d.s.court===s.court))time=.92
  this.returnBend=false;this.crossing=null
  // 落空只回報本次落點，復原仍指向最近一次真正的機關變化。
  if(kind!=='miss'){
   this.stack.push(this.snapshot());if(this.stack.length>100)this.stack.shift()
  }
  this.route=[];this.speed=0;this.say('',0)
  let delta=deltaOf(s,next)
  this.manual=false
  this.result=null
  this.anim={access,index:acts.indexOf(a),label:a.label,age:0,duration:time,kind,delta,next,old:this.p,newp:poses(next),e0:this.edges,e1:bridges(next),ease:0,fraction:0,start:this.pos.clone(),sy:this.yaw,sp:this.pitch,sz:this.zoom}
  if(kind==='hinge'||kind==='final'||kind==='vault'){this.survey=false;this.yaw=0}
  sound.motion(Math.min(time,7.5),time>3)
  sound.coupling(kind,this.pos.x/50,time)
  return true
 }
 advance(dt){
  let a=this.anim,s=this.s
  let u=a.fraction=clamp((a.age+=dt)/a.duration),final=a.kind==='final'
  let q=clamp((u-(a.duration===6.3?.23:.145))/(final?.636:.66))
  let f=a.ease=.49*smooth(q)+.51*q**3*(10-15*q+6*q*q)
  if(a.kind==='swing'&&this.at==='bolt'&&!this.manual)
   this.faceRoom(this.prefs.reduce?+(u>.8):smooth((u-.45)/.43))
  let p=interpolate(s,a,f,u)
  if(a.kind==='duet'&&u>=.32&&!a.chord){
   a.chord=true;sound.bell(329.63);sound.bell(493.88,.35)
  }
  if(final&&u>.56&&!a.chord){a.chord=true;sound.motion(5.18,true);sound.memory(2)}
  this.phase=p.final
  this.p=poses(p)
  let centre=pt(this.p[this.at])
  this.pos.copy(centre).addScaledVector(a.start.clone().sub(pt(a.old[this.at])),1-smooth(u/.1))
  if(u>=1){
   if(a.kind==='miss'){
    this.anim=null
    this.note('miss')
    this.say(forecast(s,this.at,a.index).note,5)
    return this.s
   }
   let birth=a.e1.find(([i,j])=>(i===this.at||j===this.at)&&!a.e0.some(([l,m])=>i===l&&j===m))
   this.aimExit=birth&&(birth[0]===this.at?birth[1]:birth[0]);this.watch=this.aimExit?4.1:0
   this.anim=null;this.count++;this.s=a.next;this.p=a.newp;this.edges=a.e1;this.ground=ground(this.p,this.edges,this.city.nodes,this.s);this.pos.copy(pt(this.p[this.at]))
   this.note('turn:'+JSON.stringify(this.s))
   if(!this.s.small&&!this.manual&&this.aimExit&&this.prefs.mode!==2)this.faceTo(this.aimExit)
   if(milestone(s)<milestone(this.s)||s.court!==this.s.court)this.progress()
   const answer=this.replyToLamp()
   this.save();sound.bell([392,293.66,329.63,246.94,440,523.25,329.63][zones[this.at]],0,.054)
   const change=forecast(s,this.at,a.index,a.access)
   this.result={...change,applied:true,started:this.time}
   if(a.kind==='duet')sound.bell(659.25,.15)
   this.say(answer?(this.at==='j'?'螺旋塔已供水。':'')+answer:change.note,6,'result')
   return this.s
  }
  return p
 }
 // Rotate the control frame with the floor. Correct bearing at a docking seam
 // so walking off the orbit does not rotate the world around the player.
 frame(){
  let p=this.p[this.at],q=quat(Z,p.r*H)
  return this.at==='n'?q.premultiply(quat(Y,p.a*H)):q
 }
 cross(id){
  if(id===this.at)return
  let q=this.frame();this.at=id;this.inspect=null
  let change=Z.clone().applyQuaternion(q).applyQuaternion(this.frame().invert())
  let d=Math.atan2(change.x,change.z)
  this.cy+=d;this.yaw+=d;this.face+=d
  if(id==='b'&&this.s.link&&!this.manual)this.yaw=0
  // The first half of the gangway still belongs to the lesson. Do not
  // complete it, unlock the boat manual or save a landing in mid-air.
  this.boarding=id==='n'&&!this.visited.includes('n')&&!this.s.link
  const first=!this.visited.includes(id)
  if(!this.boarding)this.visit(id)
  if(intro(this)&&!this.route.length)this.say('',0)
  if(first&&!this.boarding&&['b','g','door','out'].includes(id))
   this.say(discovery(id),6,'story')
 }
 // Never query a departed floor while the traveller is pinned to a carriage.
 locate(q){
  if(!this.anim)return locate(this.ground,this.at,q)
 }
 input(){
  let k=this.keys,h=+(!!(k.KeyD||k.ArrowRight))-(!!(k.KeyA||k.ArrowLeft))+this.stick[0]
  let f=+(!!(k.KeyS||k.ArrowDown))-(!!(k.KeyW||k.ArrowUp))+this.stick[1]
  return v(h,0,f)
 }
 // At the round elbow, a full push into the rim can put the traveller
 // outside the narrower deck. Slide toward the mouth of the requested
 // exit, only while steering into it. Still test every step on the floor.
 corner(dir,d){
  const floor=this.ground.w,offset=this.pos.clone().sub(pt(floor.p))
  if(offset.lengthSq()>floor.rr+.0001)return
  for(const {a,b} of floor.lanes){
   const lane=pt(a.id==='w'?b:a).sub(pt(floor.p)).normalize()
   if(lane.dot(dir)<.84)continue
   const inward=lane.clone().multiplyScalar(lane.dot(offset)).sub(offset)
   if(inward.lengthSq()<d*d)continue
   // A post beside the mouth may need a purely lateral step first.
   inward.normalize()
   const slide=inward.clone().addScaledVector(lane,.5).normalize()
   return this.locate(this.pos.clone().addScaledVector(slide,d))||
    this.locate(this.pos.clone().addScaledVector(inward,d))
  }
 }
 walk(dt){
  if(this.s.mirror||this.s.small&&!this.ground.room.lanes.length||this.partner?.mode==='ready'){this.route=[];this.speed=0;return}
  let dir=this.input(),speed=clamp(dir.length()),base=this.frame(),auto=this.route.length>0
  // Holding the same stick or key across a tap is one gesture. A fresh
  // push or a change of direction can still interrupt the approach.
  if(auto&&this.pending){
   if(speed<=.09)this.pending.held=null
   else if(this.pending.held?.dot(dir.clone().normalize())>.75)speed=0
   else this.say('已停止靠近，機關未啟動。',2)
  }
  if(speed>.09){this.pending=null;this.route=[];auto=false;dir.normalize().applyAxisAngle(Y,this.s.small?0:this.cy).applyQuaternion(base)}
  else if(auto){
   let goal=pt(this.p[this.route[0]]);dir.copy(goal).sub(this.pos)
   if(this.s.final||isWedge(this.at)&&this.p[this.at].r===2)dir.y=0
   if(dir.length()<.012){this.pos.copy(goal);this.cross(this.route.shift());this.speed=0;return}
   speed=1;dir.normalize()
  }else speed=0
  if(auto&&this.route.length===1)speed=Math.min(1,Math.sqrt(1.13*this.pos.distanceTo(pt(this.p[this.route[0]]))))
  // In the first lesson the held left input means "keep following
  // this bend". Never queue a destination. Release or steer away to
  // stop the assist, including halfway along the returning span.
  const returning=!auto&&speed>.09&&this.s.claw&&this.s.roll===1&&intro(this)&&dir.y<-.92
  if(!returning)this.returnBend=false
  else if((this.at==='w'&&this.pos.y-this.p.w.y<1.15)||
          (this.at==='o'&&this.pos.z<-.1&&Math.abs(this.pos.y)<1.15))this.returnBend=true
  if(this.returnBend){
   const toBridge=pt(this.p.o).sub(this.pos)
   if(toBridge.z<=.05){this.speed=0;return}
   dir.set(0,toBridge.y,Math.min(1.3,toBridge.z)).normalize()
  }
  this.speed=mix(this.speed,speed,1-Math.exp(-dt*(speed>this.speed?9:16)))
  if(!speed)return
  let d=dt*(auto?5.1:4.56)*this.speed
  if(auto){let gap=pt(this.p[this.route[0]]).sub(this.pos);if(this.s.final||isWedge(this.at)&&this.p[this.at].r===2)gap.y=0;d=Math.min(d,gap.length())}
  let local=dir.clone().applyQuaternion(base.invert());this.face+=angle(this.face,Math.atan2(-local.x,-local.z))*(1-Math.exp(-dt*14))
  let r=this.locate(this.pos.clone().addScaledVector(dir,d))
  if(!r&&!auto)for(let [a,b] of this.edges){
   let j=a===this.at?b:b===this.at?a:null
   if(!j)continue
   let lane=pt(this.p[j]).sub(pt(this.p[this.at])).normalize(),w=lane.dot(dir)
   if(Math.abs(w)>.38){r=this.locate(this.pos.clone().addScaledVector(lane,d*w));if(r)break}
  }
  // 持續推向回程時，沿圓座邊緣滑回橋口，鬆手或反推就停止。
  if(!r&&!auto&&this.at==='bolt'&&this.s.shutter&&this.s.hook===2&&dir.z>.48){
   const aim=pt(this.p.room).sub(this.pos)
   aim.z=Math.min(aim.z,1)
   r=this.locate(this.pos.clone().addScaledVector(aim.normalize(),d))
  }
  if(!r&&!auto&&this.at==='w'&&!this.s.final)r=this.corner(dir,d)
  if(r){
   if(this.mapTarget&&r[2]){
    const next=path(this.edges,this.at,this.mapTarget)?.[1],{a,b}=r[2]
    if(next===(a.id===this.at?b.id:a.id))this.mapTarget=null
   }
   this.odometer+=this.pos.distanceTo(r[0]);this.pos.copy(r[0]);this.cross(r[1])
   if(this.boarding&&this.pos.distanceToSquared(pt(this.p.n))<=this.ground.n.rr){
    this.boarding=false;this.visit('n')
    // Only a first landing reaches here, never the midpoint or a reload.
    if(!this.signals.includes('pipe')){
     this.ringPair(392)
     this.say(discovery('n'),6,'story')
    }
   }
   if(!auto)this.checkCrossing()
   else this.crossing=null
  }else if(auto){this.route=[];this.say('請靠近機關中央。',2)}else this.speed=0
 }
 step(dt){
  this.time+=dt;let s=this.s
  if(this.live){
   if(this.anim)s=this.advance(dt)
   else if(this.sight)aimSight(this,dt)
   else if(!this.ending){
    const n=Math.max(1,Math.ceil(dt/.019))
    for(let j=0;j<n;j++){
     this.walk(dt/n)
     if(this.pending&&!this.route.length)break
    }
    if(this.pending&&!this.route.length){
     let {i,index,sight,access}=this.pending;this.pending=null
     if(i===this.at&&this.pos.distanceTo(pt(this.p[i]))<.026&&this.command(index,access)&&sight)
      this.anim.sight=sight
    }
    tickPartner(this,dt)
    if(s.final&&this.pos.z< -31.15&&!this.route.length&&!this.won){this.ending=.01;this.route=[];sound.memory(4)}
   }
   if(this.ending){
    this.ending+=dt;this.speed=0
    if(this.ending>=10.7){this.done=true;this.won=true;this.ending=0;this.save()}
   }
   this.intro=Math.max(0,this.intro-dt)
   if(!this.sight)this.helpCheck()
   sound.update(this.time,this.s.final?3:this.s.link?2:[0,5,7,8,2,3][zones[this.at]],this.speed*dt*5,this.anim,this.p[this.at].r%4)
   sound.resonance(this.time,this.s.final?5:this.s.link?4:zones[this.at],this.s,!!this.anim)
   sound.river?.(Math.min(1,Math.hypot(this.pos.x+21,this.pos.z+97)/44),flow(this.s).power,dt)
  }
  this.p=this.city.apply(s,this.time,this.at,this.anim,this.phase,this.s,dt)
  let a=this.anim,wind=a?Math.sin(a.fraction*PI):0,q=this.frame(),up=Y.clone().applyQuaternion(q)
  let body=this.pilot.root
  let range=this.pos.distanceTo(pt(this.p[this.at]))
  let height=.121-.105*smooth((range-1.41)/1.28)
  if(['s','r','e','g','m','f','y','cup3','cup5'].includes(this.at))height+=.087
  if(this.s.final||isWedge(this.at))height=tread(this.ground[this.at],this.pos)??height
  this.foot.copy(this.pos).addScaledVector(up,height)
  this.watch=Math.max(0,this.watch-dt)
  let dest=this.route.find(i=>i!==this.at)||this.watch>0&&this.aimExit
  const returning=this.s.claw&&this.s.roll===1&&intro(this)
  if(returning&&!dest&&this.at==='w')dest='o'
  // Do not lead the camera back toward the only connected exit as soon
  // as the logical station switches at the middle of the return span.
  if(!dest&&!(returning&&this.at==='o')){
   let best=-1
   let forward=v(-Math.sin(this.cy),0,-Math.cos(this.cy)).applyQuaternion(q)
   for(let [i,j] of this.edges){
    let k=i===this.at?j:j===this.at?i:''
    if(k){let score=pt(this.p[k]).sub(this.pos).normalize().dot(forward);if(score>best){best=score;dest=k}}
   }
  }
  this.destination=dest?pt(this.p[dest]):null
  body.position.copy(this.foot);body.quaternion.copy(q).multiply(quat(Y,this.face))
  let look=this.destination?.clone().sub(this.pos).applyQuaternion(q.clone().invert())
  this.pilot.update(this.time,dt,this.speed,wind,this.odometer,look?clamp(angle(this.face,Math.atan2(-look.x,-look.z)),-1,1)*Math.min(1,this.watch):0)
  let zone=this.phase>.12?5:this.s.link&&(zones[this.at]===0||['n','l'].includes(this.at))?4:zones[this.at]
  if(this.baseFog!=null)cam.userData.light[6]=this.baseFog
  exposure(cam,zone,dt,this.at)
  this.dusk=mix(this.dusk,this.live?scale[zone]+.14*(1-up.y):.16,1-Math.exp(-dt*1.2))
  this.city.guide(this,dt)
  const sight=this.sight||this.pending?.sight||a?.sight
  if(sight){
   sightCamera(sight,cam)
   this.city.trim(pt(this.p.m),this.at,0,this.time,null,true)
   return
  }
  const revealFocus=this.camera(dt,q,up)
  this.city.workshop.partner(this)
  this.city.workshop.focus(this,cam,s,up)
  this.city.trim(s.small?body.position:revealFocus||this.foot,this.at,this.wide,this.time,a||s.small?null:this.destination,!!s.small||!this.live||this.intro>0||a?.kind==='final'||!!revealFocus||this.ending>0,!!revealFocus)
  // At the upper notch, clear the sightline to the engraving rather than the return pier.
  if(!a&&this.s.court===4&&this.s.tilt===2&&['fork','wing'].includes(this.at)&&range<3)
   cam.userData.corridor.target.copy(pt(this.p[this.at])).add(v(-2,-3,-5))
 }
 camera(dt,q,up){
  let t=this.time,P=cam.aspect<1,a=this.anim
  let blend=1-Math.exp(-dt*6)
  this.cy+=angle(this.cy,this.yaw)*blend;this.cp=mix(this.cp,this.pitch,blend);this.cz=mix(this.cz,this.zoom,blend)
  this.wide=mix(this.wide,this.survey?1:0,1-Math.exp(-dt*4.6))
  let w=this.wide,u=a?.fraction??0,fold=a?.kind==='hinge'?Math.sin(PI*u):0
  let fly=a?.kind==='final'?Math.sin(PI*u)**2:0,ending=smooth((this.ending-.1)/7.7)
  let swing=a&&['vault','balance','swing','link'].includes(a.kind)?Math.sin(PI*u)**2:0
  let framed=a&&!this.manual&&!this.prefs.reduce&&this.live
  if(this.prefs.reduce){fold*=.2;fly*=.12;swing*=.12}
  let reveal=framed&&this.at==='o'&&a.kind==='hinge'&&a.next.roll===2&&a.next.claw&&!a.next.final?Math.sin(Math.PI*u)**2:0
  const latch=framed&&this.at==='c'&&this.s.study&&a.next.claw
  let chain=framed&&this.at==='c'&&!latch?Math.sin(Math.PI*u)**2:0
  let y=this.cy+fly*.57+ending*.32+swing*(a?.kind==='balance'?.86:.24),h=mix(this.cp+(P?.075:0),1.31,w)-fold*.224+fly*.08+swing*.09
  let d=mix(this.cz*(P?1.08:.94),P?37:38,w)+fold*5.2+fly*34+ending*18+swing*9.7
  d+=chain*(P?11:8)+reveal*(P?9:14)
  y+=chain*.27+reveal*.23
  const gate=this.at==='wedgeSill'&&!this.manual&&!this.survey&&this.speed<.15&&this.pos.distanceToSquared(pt(this.p.wedgeSill))<=this.ground.wedgeSill.rr
   ?this.city.wedgeGate.root.getWorldPosition(v()):null
  if(gate){
   const direction=gate.clone().sub(this.pos).applyQuaternion(q.clone().invert())
   this.yaw=Math.atan2(-direction.x,-direction.z)+.46
   const turn=angle(this.cy,this.yaw)*blend
   this.cy+=turn
   y+=turn
   d=Math.max(d,P?17:14)
  }
  let aim=this.pos.clone().addScaledVector(up,.84).addScaledVector(v(-Math.sin(y),0,-Math.cos(y)).applyQuaternion(q),(P?2.62:1.81)+w*2+fly*8)
  if(gate)aim.lerp(gate,.34)
  if(chain)aim.lerp(pt(this.p.w),chain*.32)
  if(reveal)aim.lerp(pt(this.p.b),reveal*.26)
  if(a?.kind==='final')aim.addScaledVector(up,.8*fly)
  if(a?.kind==='balance')aim.addScaledVector(v(4.25,.72,-2.8),swing)
  if(this.destination&&!a&&!this.manual){
   let ahead=this.destination.clone().sub(this.pos)
   let len=ahead.length()
   if(len>.01)aim.addScaledVector(ahead,Math.min(.19,(P?1.38:2.18)/len)*(1-w)*Math.max(this.speed,Math.min(1,this.watch)))
  }
  this.focus.lerp(aim,1-Math.exp(-dt*10))
  if(a)this.focus.copy(aim)
  let focus=this.focus.clone()
  let eye=v(Math.sin(y)*Math.cos(h),Math.sin(h),Math.cos(y)*Math.cos(h)).multiplyScalar(d).applyQuaternion(q).add(focus)
  // Keep the hood and the hem in the frame at minimum zoom. A fast
  // reversal can leave the smoothed look-ahead behind the traveller.
  if(!a&&this.live&&!this.intro&&!ending){
   const subject=this.foot.clone().addScaledVector(up,.93)
   const gap=eye.distanceTo(subject)
   if(gap<5.4)eye.addScaledVector(eye.clone().sub(focus).normalize(),5.4-gap)
   const offset=subject.clone().sub(focus)
   const view=focus.clone().sub(eye).normalize()
   const depth=offset.dot(view)+eye.distanceTo(focus)
   offset.addScaledVector(view,-offset.dot(view))
   const radius=Math.max(.1,depth*.31-1.05)
   if(offset.length()>radius)focus.addScaledVector(offset,1-radius/offset.length())
  }
  let revealFocus,pan=0
  if(latch){
   // Follow the return cable, hold on the real pressure plate, then
   // blend into the ordinary view before steering resumes.
   const {rack,socket}=this.city.workshop
   const amount=smooth(u/.48)*smooth((1-u)/.3)
   const close=smooth((u-.22)/.28)
   const subject=rack.position.clone().lerp(socket,.14)
   focus.lerp(subject,amount)
   const closeEye=subject.clone().add(v(-1.85,1.24,P?8.7:6.5))
   eye.lerp(v(-11,6,5).lerp(closeEye,close),amount)
   revealFocus=this.foot.clone().lerp(subject.clone().addScaledVector(up,-.93),amount)
  }
  if(framed&&a.kind==='duet'){
   // Pan to the two distant docks only. The local gravity and player stay put.
   pan=smooth(u/.29)*smooth((1-u)/.22)
   const wall=this.s.roll===1
   const view=wall===P?v(-19,-17,-65):v(-30,-16,-65)
   const first=pt(this.p.v).add(v(0,-.5,0)),last=pt(this.p.l).add(v(0,-.5,0))
   const d=first.distanceTo(view),e=last.distanceTo(view)
   // Aim between the projected endpoints and keep the near dock visible.
   focus.lerp(first.clone().lerp(last,d/(d+e)),pan)
   eye.lerp(view,pan)
   revealFocus=this.foot.clone().lerp(first,pan)
  }
  let intro=this.live?smooth(this.intro/1.85):1
  if(intro>0){
   eye.lerp(v(P?1.42:5.6,4.5+.43*Math.sin(t*.19),P?31.28:26.7),intro)
   focus.lerp(v(P?-.5:-6.7,P?3.2:1.45,-3.93),intro)
  }
  let fov=mix(48+w*11+fly*10+(P?12:0),P?68:52,pan)
  if(Math.abs(cam.fov-fov)>.01){cam.fov=fov;cam.updateProjectionMatrix()}
  cam.position.copy(eye);cam.up.copy(up);cam.lookAt(focus);cam.updateMatrixWorld()
  return revealFocus
 }
 photo(refresh=true){render(this.foot,this.time,this.dusk,this.phase*.71,refresh)}
}
