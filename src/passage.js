import {drum,canTake,take,trace,release as dropCord,idle as emptyCord,applyCatch} from './return-drum.js'
import {bearingForces,trussFootControl,isTruss} from './truss-zone-rules.js'
import {isEchoWell} from './echo-well-rules.js'
import {markFold,tickPartner,cancelPartner} from './partner.js'
import {localPierApproach,ground,locate,tread} from './support.js'
import {preferences,intro,deltaOf,interpolate,tools,forecast} from './navigation.js'
import {knownSignals,respond,watchGesture} from './signals.js'
import {journeyJournal,readJourney} from './savegame.js'
import {lastAction,discovery,purpose} from './guide.js'
import {aimSight,sightCamera} from './sighting.js'
import {exposure} from './light.js'
import {T,cam,scene,v,PI,H,clamp,smooth,mix,render,ren,group,halo} from './world.js'
import {names,zones,initial,journeyStart,regions,flow,poses,bridges,area,options,milestone,mod} from './instrument.js'
import {build} from './cosmos.js'
import {traveler} from './pilgrim.js'
import * as sound from './echo.js'
const key=location.hash==='#duet'?'eidolon.duet.rehearsal':'eidolon.infinite.3',X=v(1,0,0),Y=v(0,1,0),Z=v(0,0,1)
const quat=(axis,a)=>new T.Quaternion().setFromAxisAngle(axis,a)
const pt=p=>v(p.x,p.y,p.z)
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const duration={switch:1.2,reflection:1.6,model:1.45,balance:4.35,'balance-pair':5.05,swing:5.04,vault:5.52,pour:2.39,screw:2.22,hinge:3.24,slide:1.89,leaf:1.73,wheel:2.13,house:3.16,orbit:2.62,lift:2.31,link:4.58,duet:5.2,'echo-low':1.65,'echo-high':1.65,'echo-lift':4.45,'echo-catch':2.35,'notch-slide':1.76,'notch-lock':1.47,'truss-shift':2.12,'truss-jaw':1.51,'truss-angle':1.54,'truss-lock':2.18,'truss-yoke':4.58,'truss-yoke-call':3.48,'truss-vantage':2.75,'truss-leaf-A-plus':1.84,'truss-leaf-A-minus':1.84,'truss-leaf-B-plus':1.84,'truss-leaf-B-minus':1.84,'truss-ray-height':1.54,'truss-ray-tilt':1.68,'truss-ray-couple':2.05,final:13}
const scale=[.145,.28,.11,.57,.48,.14,.39,.32]
export class Passage{
 constructor(notify=()=>{}){
  this.rehearsal=location.hash==='#duet'
  this.prefs=preferences();this.say=notify;this.city=build();this.pilot=traveler(true);this.saved=readJourney(key,()=>localStorage)
  this.time=0;this.live=false;this.stack=[];this.memories=[];this.journalMarks=[];this.phase=0;this.survey=false;this.wide=0;this.anim=null
  this.stick=[0,0];this.keys={};this.bearing=0;this.yaw=0;this.pitch=.52;this.zoom=17;this.cy=0;this.cp=.52;this.cz=17
  this.dusk=.11;this.foot=v();this.focus=v(0,0,15);this.route=[];this.speed=0
  this.resetTo({s:initial,at:'a',count:0})
 }
 snapshot(){return {s:this.s,at:this.at,count:this.count}}
 save(){
  if(!this.live||this.partner)return
  const d={...this.snapshot(),stack:this.stack.slice(-72),mem:this.memories,journalMarks:journeyJournal(this.journalMarks),signals:this.signals.slice(),marks:this.marks,won:this.won,visited:this.visited}
  try{localStorage.setItem(key,JSON.stringify(d));this.persisted=true}catch{this.persisted=false}
  this.savedAt=this.time
  this.saved=d
 }
 start(fresh=false,origin=journeyStart){
  this.partner=null
  const d=fresh?null:this.saved
  this.signals=knownSignals(d)
  this.live=true;this.won=!!d?.won;this.done=false;this.stack=d?.stack||[];this.marks=d?.marks||{};this.memories=d?.mem||[];this.journalMarks=journeyJournal(d?.journalMarks);this.visited=d?.visited||['a']
  this.resetTo(d||{s:origin,at:'a',count:0});this.visit(this.at)
  const prior=d&&lastAction(this)
  if(prior?.id==='c'&&this.at==='c')this.result={...forecast(prior.s,'c',prior.index),applied:true,started:this.time}
  this.lampStart=d?null:this.time;this.seamSeen=!!(d&&(d.count||d.s.roll||d.visited?.includes('w')))
  this.intro=d||this.prefs.reduce?0:1.85;this.save();this.say(d?'已回到上次停留的地方。':'',2.4,'ambient')
 }
 resetTo(d){
  this.returnCord=emptyCord()
  this.trussStandAge=0;this.trussAttempt=null
  this.returnBend=false;this.reply=null;this.result=null;this.crossing=null;this.sight=null;this.boarding=false
  this.offer=false;this.lastMove=this.time;this.cooldown=0;this.mistakes=0;this.trail=[];this.preview=null;this.inspect=null;this.observe=false
  this.pending=null;this.aimExit=null;this.watch=0;this.odometer=0;this.at=d.at;this.s=d.s;if(!this.s.final)this.won=false;this.count=d.count||0;this.anim=null;this.route=[];this.ending=0;this.done=false
  this.p=poses(this.s);this.edges=bridges(this.s);this.ground=ground(this.p,this.edges,this.city.nodes,this.s);this.pos=pt(this.p[this.at]);this.face=0;this.speed=0
  this.wide=0;this.survey=false;this.phase=this.s.final;this.focus.copy(this.pos);this.centre(true)
  if(this.at==='trussSight'){
   // A restored observer begins looking toward the same real far collar
   // on all three landings. No path hint, no change of face, and no camera
   // intervention after the player starts looking around.
   const look=pt(this.p.trussJaw).sub(this.pos)
   this.yaw=this.cy=Math.atan2(-look.x,-look.z)
   this.pitch=this.cp=.49;this.zoom=this.cz=cam.aspect<1?18.4:17
  }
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
 faceTo(id){
  let target=pt(this.p[id]).sub(this.pos).applyQuaternion(this.frame().invert())
  if(Math.hypot(target.x,target.z)<.03){this.centre();return}
  this.yaw=Math.atan2(-target.x,-target.z);this.pitch=.48;this.zoom=cam.aspect<1?19:17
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
  if(this.partner&&(this.partner.mode!=='record'||this.at!=='turn')){
   this.say('殘影正在掌管折橋。可先停止合作。',2);return false
  }
  let s=this.s,i=this.at,acts=options(s,i,access),a=acts[index]
  if(!a&&acts.length===1&&index===1&&!access)a=acts[0]
  if(!a){this.say('沿金線走到帶星紋的機關。',2.7);return false}
  if(!a.next){this.note('miss');this.say(a.blocked,3,'blocked')
   const check=a.kind==='truss-lock'?bearingForces(s):null
   const issue=i==='trussJaw'?check?.lowIssue:i==='trussAnchor'?check?.highIssue:null
   if(issue){
    this.trussAttempt={at:i,issue,started:this.time}
    if(issue==='loads'){sound.bell(118,0,.051);sound.bell(68.5,.135,.042)}
    else if(issue==='clearance'||issue==='gap')sound.bell(91,.236,.070)
    else {sound.bell(154,.18,.042);sound.bell(97,.34,.039)}
   }else sound.bell(82.41,0,.036)
   return false
  }
  this.trussAttempt=null
  let {next,kind}=a;this.preview=null;this.offer=false;this.inspect=null
  if(this.pos.distanceTo(pt(this.p[i]))>.026){
   let approach=[]
   if(i==='trussLoad'&&kind==='truss-shift'){
    // Read the two actual upright force meters. Keep shoulders clear on
    // the new guided route regardless of which side the player came from.
    // This conservative envelope applies only to auto-approach.
    const readers=this.city.trussModel.gauges.map(({parent})=>({x:parent.position.x,z:parent.position.z+.05,rr:.83**2,autoOnly:true}))
    const points=localPierApproach(this.ground,i,this.pos,readers)
    if(!points){this.say('貨架擋住直路。可沿承重庭外緣回到中央，再移貨架。',3,'blocked');return false}
    approach=points.map(pt)
   }
   this.route=[i];this.pending={i,index,access,held:this.input().normalize(),approach}
   this.say(approach.length?'沿承重庭盤緣繞過貨架。':'正在靠近'+names[i]+'，準備'+a.label+'。',1.6)
   return true
  }
  if(this.partner){markFold(this);return true}
  let time=kind==='hinge'&&i==='o'&&!this.count?6.3:duration[kind]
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
  this.returnBend=false;this.crossing=null
  this.stack.push(this.snapshot());if(this.stack.length>100)this.stack.shift()
  this.route=[];this.speed=0;this.say('',0)
  let delta=deltaOf(s,next)
  // A traveller can frame a landmark before folding the floor. In reduced
  // motion preserve that chosen, floor-relative bearing; gravity still rotates
  // the actual floor and the turn remains visible. Untouched opening guidance
  // and other instruments keep their usual framing.
  const pivot=i==='echoPivot',keepView=kind==='hinge'&&this.prefs.reduce&&this.manual
  if(!pivot&&!kind.startsWith('truss-ray-')&&!kind.startsWith('truss-leaf-')&&!['truss-yoke','truss-vantage'].includes(kind))this.manual=!!keepView
  this.result=null
  this.anim={access,index:acts.indexOf(a),label:a.label,age:0,duration:time,kind,dir:a.dir,delta,next,old:this.p,newp:poses(next),e0:this.edges,e1:bridges(next),ease:0,fraction:0,start:this.pos.clone(),sy:this.yaw,sp:this.pitch,sz:this.zoom}
  if(kind==='hinge'||kind==='final'||kind==='vault'){this.survey=false;if(!pivot&&!keepView)this.yaw=0}
  sound.motion(Math.min(time,7.5),time>3)
  sound.coupling(kind,this.pos.x/50,time)
  return true
 }
 advance(dt){
  let a=this.anim,s=this.s
  let u=a.fraction=clamp((a.age+=dt)/a.duration),final=a.kind==='final'
  let q=clamp((u-(a.duration===6.3?.23:.145))/(final?.636:.66))
  let f=a.ease=.49*smooth(q)+.51*q**3*(10-15*q+6*q*q)
  let p=interpolate(s,a,f,u)
  if(a.kind==='balance-pair'){
   if(f>=.27&&!a.firstPawl){a.firstPawl=true;sound.bell(293.66,.02,.067)}
   if(f>=.77&&!a.secondPawl){a.secondPawl=true;sound.bell(440,.03,.063)}
  }
  if(!this.seamSeen&&this.at==='o'&&a.kind==='hinge'&&!this.count&&u>=.67){
   a.mending=true;this.seamSeen=true;sound.seamSound()
  }
  if((a.kind==='echo-low'||a.kind==='echo-high')&&u>.28&&!a.pipePulse){a.pipePulse=true;sound.bell(a.kind==='echo-low'?196:587.33,.09,.062)}
  if(a.kind==='duet'&&u>=.32&&!a.chord){
   a.chord=true;sound.bell(329.63);sound.bell(493.88,.35)
  }
  if(final&&u>.56&&!a.chord){a.chord=true;sound.motion(5.18,true);sound.memory(2)}
  this.phase=p.final
  this.p=poses(p)
  let centre=pt(this.p[this.at])
  this.pos.copy(centre).addScaledVector(a.start.clone().sub(pt(a.old[this.at])),1-smooth(u/.1))
  if(u>=1){
   let birth=!a.kind.startsWith('truss-ray-')&&!a.kind.startsWith('truss-leaf-')&&a.e1.find(([i,j])=>(i===this.at||j===this.at)&&!a.e0.some(([l,m])=>i===l&&j===m))
   this.aimExit=birth&&(birth[0]===this.at?birth[1]:birth[0]);this.watch=this.aimExit?4.1:0
   this.anim=null;this.count++;this.s=a.next;this.p=a.newp;this.edges=a.e1;this.ground=ground(this.p,this.edges,this.city.nodes,this.s);this.pos.copy(pt(this.p[this.at]))
   this.note('turn:'+JSON.stringify(this.s))
   if(milestone(s)<milestone(this.s))this.progress()
   if(!this.manual&&this.aimExit&&this.prefs.mode!==2)this.faceTo(this.aimExit)
   const answer=this.replyToLamp()
   this.save();sound.bell([392,293.66,329.63,246.94,440,523.25,329.63,293.66][zones[this.at]],0,.054)
   const change=forecast(s,this.at,a.index,a.access)
   this.result={...change,applied:true,started:this.time}
   if(a.kind==='duet')sound.bell(659.25,.15)
   this.say(answer?(this.at==='j'?'螺旋塔已供水。':'')+answer:a.mending?change.note+'銅片上有他的藍布結。':change.note,6)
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
  if(this.s.mirror||this.s.small||this.partner?.mode==='ready'){this.route=[];this.speed=0;return}
  let dir=this.input(),speed=clamp(dir.length()),base=this.frame(),auto=this.route.length>0
  // Holding the same stick or key across a tap is one gesture. A fresh
  // push or a change of direction can still interrupt the approach.
  if(auto&&this.pending){
   if(speed<=.09)this.pending.held=null
   else if(this.pending.held?.dot(dir.clone().normalize())>.75)speed=0
   else this.say('已停止靠近，機關未啟動。',2)
  }
  let goal
  if(speed>.09){this.pending=null;this.route=[];auto=false;dir.normalize().applyAxisAngle(Y,this.cy).applyQuaternion(base)}
  else if(auto){
   const bend=this.pending?.approach?.[0]
   goal=bend??pt(this.p[this.route[0]]);dir.copy(goal).sub(this.pos)
   if(this.s.final||this.at==='echoFork'||this.at==='echoGauge')dir.y=0
   if(dir.length()<.012){
    if(bend){this.pending.approach.shift();return}
    this.pos.copy(goal);this.cross(this.route.shift());this.speed=0;return
   }
   speed=1;dir.normalize()
  }else speed=0
  if(auto&&this.route.length===1)speed=Math.min(1,Math.sqrt(1.13*this.pos.distanceTo(goal)))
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
  if(auto){let gap=goal.clone().sub(this.pos);if(this.s.final||this.at==='echoFork'||this.at==='echoGauge')gap.y=0;d=Math.min(d,gap.length())}
  let local=dir.clone().applyQuaternion(base.invert());this.face+=angle(this.face,Math.atan2(-local.x,-local.z))*(1-Math.exp(-dt*14))
  let r=this.locate(this.pos.clone().addScaledVector(dir,d))
  if(!r&&!auto)for(let [a,b] of this.edges){
   let j=a===this.at?b:b===this.at?a:null
   if(!j)continue
   let lane=pt(this.p[j]).sub(pt(this.p[this.at])).normalize(),w=lane.dot(dir)
   if(Math.abs(w)>.38){r=this.locate(this.pos.clone().addScaledVector(lane,d*w));if(r)break}
  }
  if(!r&&!auto&&this.at==='w'&&!this.s.final)r=this.corner(dir,d)
  if(r){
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
  }else if(auto){
   if(this.pending?.approach?.length){this.pending=null;this.speed=0;this.say('這一側被貨架攔住。請沿盤緣回到中央。',3,'blocked')}
   else this.say('請靠近機關中央。',2)
   this.route=[]
  }else this.speed=0
 }
 canReturnDrum(){return this.live&&!this.partner&&!this.sight&&!this.anim&&!this.pending&&!this.route.length&&(this.returnCord.armed||canTake(this.s,this.at))}
 toggleReturnDrum(){
  if(!this.canReturnDrum())return false
  if(this.returnCord.armed){this.returnCord=dropCord();this.say('回索鬆回石盤；原路仍可走。',3,'story');return true}
  this.returnCord=take(this.s,this.at)
  this.say('取住回索。沿鼓外繞到對面，退回就會鬆開；不必改原來的走道。',4,'story')
  return this.returnCord.armed
 }
 stepReturnDrum(){
  if(!this.returnCord.armed)return
  const c=this.p.echoFootSocket,d=this.pos.clone().sub(pt(c))
  this.returnCord=trace(this.returnCord,[d.x,d.z],{at:this.at,contact:!this.route.length&&!!this.locate(this.pos.clone()),h:d.y,speed:this.speed})
  if(this.returnCord.reason!=='caught')return
  const old=this.s,s=applyCatch(old,this.at,this.returnCord)
  if(!s||s.trussRelayService===old.trussRelayService){
   this.say('回索咬在原來那一頭；原棧沒有動。',3,'story');return
  }
  // The player is on the old echo hearing platform, not on the changing arm.
  const next=bridges(s)
  const keep=(x,y)=>next.some(([a,b])=>x===a&&y===b||x===b&&y===a)
  if(!keep('echoToe','echoFootSocket')||!keep('echoFootSocket','trussSill')){this.returnCord=dropCord();return}
  this.stack.push(this.snapshot())
  if(this.stack.length>100)this.stack.shift()
  this.s=s;this.count++;this.edges=next;this.p=poses(s);this.ground=ground(this.p,this.edges,this.city.nodes,s)
  this.save();sound.bell(s.trussRelayService?174.61:261.63,.02,.060)
  this.say(s.trussRelayService?'高槽扣住，回索讓給長臂；腳下原路未變。':'低槽扣住，短臂接地門；腳下原路未變。',5,'story')
 }
 trussStep(dt){
  if(this.at!=='trussLoad'||this.anim||this.pending||this.route.length||this.partner||this.speed>.25){
   this.trussStandAge=0;return
  }
  const contact=trussFootControl(this.s,this.pos.clone().sub(pt(this.p.trussLoad)))
  if(!contact){this.trussStandAge=0;return}
  if((this.trussStandAge+=dt)<.46)return
  this.trussStandAge=0
  const current=this.s,next={...current,trussStepBrace:contact.braced}
  if(next.trussKeel===1&&!bearingForces(next).flat)next.trussKeel=0
  this.stack.push(this.snapshot())
  if(this.stack.length>100)this.stack.shift()
  this.s=next;this.count++
  this.p=poses(next);this.edges=bridges(next);this.ground=ground(this.p,this.edges,this.city.nodes,next)
  this.progress();this.save()
  this.say(contact.braced?'你的重量扣下簧舌。梁底抬高約9公分；兩柱仍得自己托得住。':'洩盤讓簧舌退回。不再有身重加成。',4,'story')
  sound.bell(contact.braced?261.63:174.61,.035,.075)
 }
 step(dt){
  const from=this.time;this.time+=dt;let s=this.s
  if(this.live&&this.lampStart!=null&&!this.count&&this.at==='a'){
   for(const cue of [.46,1.38])if(from-this.lampStart<cue&&this.time-this.lampStart>=cue)sound.lampClick()
  }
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
    this.trussStep(dt);this.stepReturnDrum();s=this.s
    if(s.final&&this.pos.z< -31.15&&!this.route.length&&!this.won){this.ending=.01;this.route=[]}
   }
   if(this.ending){
    const prev=this.ending;this.ending+=dt;this.speed=0
    for(const cue of [.8,2.4,4.2,5.8])if(prev<cue&&this.ending>=cue)sound.lampClick(cue>3)
    if(prev<7.6&&this.ending>=7.6)sound.memory(4)
    if(this.ending>=10.7){this.done=true;this.won=true;this.ending=0;this.save()}
   }
   this.intro=Math.max(0,this.intro-dt)
   if(!this.sight)this.helpCheck()
   sound.update(this.time,this.s.final?3:this.s.link?2:[0,5,7,8,2,3,5,5][zones[this.at]],this.speed*dt*5,this.anim,this.p[this.at].r%4)
   sound.resonance(this.time,this.s.final?5:this.s.link?4:zones[this.at],this.s,!!this.anim)
   sound.river?.(Math.min(1,Math.hypot(this.pos.x+21,this.pos.z+97)/44),flow(this.s).power,dt)
  }
  let attempt=this.trussAttempt
  if(attempt&&(this.at!==attempt.at||this.time-attempt.started>1.36))attempt=this.trussAttempt=null
  this.p=this.city.apply(s,this.time,this.at,this.anim,this.phase,this.s,dt,attempt)

  let a=this.anim,wind=a?Math.sin(a.fraction*PI):0,q=this.frame(),up=Y.clone().applyQuaternion(q)
  let body=this.pilot.root
  let range=this.pos.distanceTo(pt(this.p[this.at]))
  let height=.121-.105*smooth((range-1.41)/1.28)
  if(['s','r','e','g','m','f','y','cup3','cup5'].includes(this.at))height+=.087
  if(this.s.final||isEchoWell(this.at)||isTruss(this.at))height=tread(this.ground[this.at],this.pos)??height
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
  // The keeper is on the landing's left. Turn only the actor's body
  // towards the person they are greeting; never rotate the input frame.
  const greet=this.ending?(this.prefs.reduce?1:smooth(this.ending/.64)):0
  body.position.copy(this.foot);body.quaternion.copy(q).multiply(quat(Y,this.face+angle(this.face,1.33)*greet))
  let look=this.destination?.clone().sub(this.pos).applyQuaternion(q.clone().invert())
  this.pilot.update(this.time,dt,this.speed,wind,this.odometer,look?clamp(angle(this.face,Math.atan2(-look.x,-look.z)),-1,1)*Math.min(1,this.watch):0,watchGesture(this).hand)
  let hand=null
  if(this.returnCord.armed&&this.at==='echoFootSocket'){
   const t=this.p.echoFootSocket,focus=v(t.x+drum.centre[0],t.y+this.returnCord.y,t.z+drum.centre[1])
   const arms=this.pilot.ropeHands,local=arms[0].parent.worldToLocal(focus),arm=arms[local.x>=0?1:0]
   arm.quaternion.setFromUnitVectors(v(0,-1,0),local.clone().sub(arm.position).normalize())
   hand=arm.localToWorld(v(0,-.424,0))
  }
  this.city.returnDrum.update(this.s,this.at,this.returnCord,hand)
  let zone=this.phase>.12?5:this.s.link&&(zones[this.at]===0||['n','l'].includes(this.at))?4:zones[this.at]
  if(this.baseFog!=null)cam.userData.light[6]=this.baseFog
  exposure(cam,zone,dt)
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
  this.city.trim(revealFocus||this.foot,this.at,this.wide,this.time,a?null:this.destination,!this.live||this.intro>0||a?.kind==='final'||!!revealFocus||this.ending>0,!!revealFocus)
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
  let aim=this.pos.clone().addScaledVector(up,.84).addScaledVector(v(-Math.sin(y),0,-Math.cos(y)).applyQuaternion(q),(P?2.62:1.81)+w*2+fly*8)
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
  if(this.ending&&this.live&&!this.manual){
   // Two people, rather than the distant post, carry the dawn line.
   // Hold their shared eyeline until BOTH have finished. Then reveal
   // the architecture. Reduced motion stays on the static two-shot.
   const t=this.ending
   const amount=this.prefs.reduce?1:smooth(t/.62)*(1-smooth((t-6.75)/2.8))
   const mid=pt(this.p.end).add(v(-1.08,1.03,.25).applyQuaternion(q))
   focus.lerp(mid,amount)
   eye.lerp(pt(this.p.end).add(v(-.74,1.88,P?7.45:5.9).applyQuaternion(q)),amount)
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
