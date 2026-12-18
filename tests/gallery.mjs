import {install,load,ready,emit,$,resize,compose,sharp} from './runtime.mjs'
import {search,initial,options,poses,area,bridges,names} from '../src/instrument.js'
import {forecast,hints} from '../src/navigation.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const dir=process.env.OUTPUT||'../qa'
const old=!!process.env.SRC,walkOnly=process.argv.includes('--walk-only')
if(!walkOnly)for(const d of ['before','after','pairs','shots'])fs.mkdirSync(dir+'/'+d,{recursive:true})
install()
const {ui}=await load('interface.js'),{cam,ren,v}=await load('world.js')
const {g}=ui
await ready();ui.start(true)
let states=[{s:initial,at:'a',count:0,visited:['a']}],lens=[]
for(let [i,k] of search(initial,'a').list){
 let state=states.at(-1)
 let {path}=await load('instrument.js')
 let walk=path(bridges(state.s),state.at,i)
 states.push({s:options(state.s,i)[k].next,at:i,count:state.count+1,visited:[...new Set([...state.visited,...walk])]})
}
const scenes=[
 ['01-court',0,'a',390,844,0,.51],['02-bridge',0,'o',430,932,.35,.61],['03-roll',0,'o',844,390,0,.51,'turn'],
 ['04-wall',1,'o',390,844,0,.5],['05-side',1,'w',430,932,-1.57,.51,'observe'],['06-hook',1,'c',844,390,1.4,.66],
 ['07-pull',2,'c',390,844,1.57,.53,'observe'],['08-hinge',2,'o',1366,768,.31,.57,'preview'],['09-inverted',3,'b',390,844,-.48,.56],
 ['10-orbit',3,'n',1366,768,.17,.56,'observe'],['11-garden',15,'g',430,932,-1,.65,'observe'],['12-house',24,'room',844,390,-.21,.5,'observe'],
 ['13-wheel',6,'u',390,844,1.55,.83],['14-home',31,'hub',1366,768,-.68,.76,'observe'],['15-dawn',39,'o',1920,1080,0,.49],
 ['16-receding',0,'a',844,390,.25,.49,'walk'],['17-arch',0,'o',1366,768,-1.32,.36],['18-orient',1,'o',1366,768,.15,.52,'observe'],
 ['19-vault',5,'n',844,390,-.21,.55,'preview'],['20-mobile',3,'n',390,844,.61,.59]
]
function place(n,id,w,h,yaw=0,pitch=.51){
 resize(w,h)
 ren.setPixelRatio(1);ren.setSize(w,h,false)
 let state=states[n]
 g.resetTo({...state,at:id})
 g.visited=[...new Set([...state.visited,id])]
 g.stack=states.slice(0,n);g.yaw=g.cy=yaw;g.pitch=g.cp=pitch;g.zoom=g.cz=16.8;g.intro=0;g.time=9;g.savedAt=0
 g.observe=false;g.manual=true;g.focus.copy(g.pos)
 ui.say('',0)
 for(let i=0;i<48;i++)g.step(1/12)
}
async function shoot(index,scene){
 const [title,n,id,w,h,yaw,pitch,action]=scene
 place(n,id,w,h,yaw,pitch)
 if(action==='turn'){g.command(1);for(let j=0;j<80;j++)g.step(1/24)}
 if(action==='walk'){
  // Compensate for the shot's camera yaw so both builds walk along the inlay.
  const start=g.pos.clone()
  g.stick=[Math.sin(yaw),-Math.cos(yaw)]
  for(let j=0;j<29;j++)g.step(1/24)
  g.stick=[0,0]
  assert.equal(g.route.length,0)
  assert.equal(g.at,'a')
  assert(Math.abs(g.pos.x-start.x)<.001&&Math.abs(g.pos.y-start.y)<.001)
  assert(start.z-g.pos.z>4.9&&start.z-g.pos.z<5.2)
  assert(Math.abs(g.cy-yaw)<.001&&Math.abs(g.cp-pitch)<.001)
 }
 if(!old&&action==='preview')g.preview=forecast(g.s,id,id==='n'?3:1)
 if(!old&&action==='observe'){ui.observe(true);ui.say('',0)}
 if(old)lens.push({title,eye:cam.position.toArray(),rotation:cam.quaternion.toArray(),up:cam.up.toArray(),fov:cam.fov,aspect:cam.aspect,standing:g.pos.toArray()})
 else if(!walkOnly){
  let l=lens[index]
  assert.equal(l.title,title)
  assert(g.pos.distanceTo(v(...l.standing))<.001)
  cam.position.fromArray(l.eye);cam.quaternion.fromArray(l.rotation);cam.up.fromArray(l.up);cam.fov=l.fov;cam.aspect=l.aspect;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 g.city.detail(false,g.foot);g.photo(true)
 ui.refresh();ui.pins()
 const {svg}=ui.paint(),file=title+'.jpg'
 assert(svg.includes('<svg')&&!svg.includes('NaN'))
 const shot=await (await compose(svg,w,h,g.observe)).jpeg({quality:94}).toBuffer()
 assert(shot.length>1000)
 if(walkOnly){console.log(title,'walk and render passed');return}
 fs.writeFileSync(dir+(old?'/before/':'/after/')+file,shot)
 if(!old){
  fs.writeFileSync(dir+'/shots/'+file,shot)
  let other=dir+'/before/'+file
  await sharp({create:{width:2*w+4,height:h,channels:3,background:'#17252a'}}).composite([{input:other,left:0,top:0},{input:shot,left:w+4,top:0}]).jpeg({quality:94}).toFile(dir+'/pairs/'+file)
 }
 console.log(title,w,h)
}
if(process.argv.includes('--return-only'))await returnGallery()
else if(walkOnly){
 await shoot(0,scenes.find(s=>s[7]==='walk'))
 await returnGallery()
}else{
 await gallery()
 if(!old)await returnGallery()
}

async function gallery(){
if(!old)lens=JSON.parse(fs.readFileSync(dir+'/pairs/lens.json'))
for(let i=0;i<scenes.length;i++)await shoot(i,scenes[i])
if(old)fs.writeFileSync(dir+'/pairs/lens.json',JSON.stringify(lens,null,2))
if(!old){
 for(let [name,n,id,k,sel,w,h,floor,preview] of [
  ['21-local',0,'a',0,null,390,844],['22-walking',0,'a',0,'o',430,932],
  ['23-region',2,'c',1,null,1366,768],['24-world',31,'hub',2,null,1920,1080],
  ['25-drive',2,'c',3,'o',390,844],['26-floors',23,'x',1,'k',1366,768,true],
  ['27-gap',2,'c',0,'b',390,844],['28-model',0,'o',0,null,430,932,false,1],['29-river',24,'room',3,'e',844,390],
  ['30-engine',5,'n',0,null,1366,768,false,3],['31-advanced',31,'hub',1,'l',390,844]
 ]){
  place(n,id,w,h);ui.openMap(k,sel,preview!=null?forecast(g.s,id,preview):null)
  if(floor)ui.sheet.floor=1
  ui.redraw()
  let svg=$('paper').innerHTML;assert(!svg.includes('NaN'))
  await sharp(Buffer.from(svg)).jpeg({quality:95}).toFile(dir+'/shots/'+name+'.jpg')
  ui.closeMap()
 }
}

if(!old){
 place(2,'c',430,932,1.24,.46)
 g.city.detail(false,g.foot);g.photo(true)
 for(let j=0;j<4;j++){
  ui.menu('guide')
  let click=label=>{
   let b=$('menu').children.find(x=>x.textContent===label)
   assert(b,label); b.click()
  }
  if(j)click(['','想了解關係','指出方向','只看下一步'][j])
  click('帶著提示走')
  ui.refresh();ui.pins()
  let {svg}=ui.paint()
  assert(svg.includes('羅盤 '+(j+1)+' / 4'))
  await (await compose(svg,430,932)).jpeg({quality:94}).toFile(dir+'/shots/'+(32+j)+'-compass.jpg')
 }
}
}

// Reproduce the hook and the forward edge of the hinge after holding S.
// Baseline: SRC=/path/to/236f7c1/src node tests/gallery.mjs --return-only
// Current:  node tests/gallery.mjs --return-only (same OUTPUT directory).
async function returnGallery(){
 const {journeyStart}=await load('instrument.js')
 const step=seconds=>{for(let j=0;j<Math.round(seconds*30);j++)g.step(1/30)}
 async function capture(name,w,h,check){
  g.photo(true);ui.refresh();ui.pins()
  const {svg}=ui.paint()
  assert(svg.includes('<svg')&&!svg.includes('NaN'))
  if(!old)check(svg)
  const shot=await (await compose(svg,w,h)).jpeg({quality:90}).toBuffer()
  assert(shot.length>1000)
  if(!walkOnly)fs.writeFileSync(dir+'/'+(old?'before':'after')+'/'+name+'.jpg',shot)
  console.log(name,'render passed')
 }
 for(const [w,h] of [[1366,768],[844,390],[390,844]]){
  resize(w,h);ren.setPixelRatio(1);ren.setSize(w,h,false)
  g.visited=['a','o','w','c'];g.stack=[];g.time=9
  g.resetTo({s:{...journeyStart,roll:1},at:'c',count:1})
  g.intro=0;g.prefs.reduce=false;ui.say('',0);step(3)
  const start=cam.position.clone(),offset=start.clone().sub(g.pos)
  assert(g.command(0))
  step(g.anim.duration*.58)
  await capture('hook-'+w,w,h,svg=>{
   const {relay,pulse,socket}=g.city.workshop
   assert(relay.visible&&pulse.visible&&pulse.position.distanceTo(socket)<.02)
   assert(cam.position.distanceTo(start)>8)
   assert.match(svg,/data-socket="diamond"/)
  })
  step(3);ui.refresh();ui.pins()
  if(!old){
   assert(cam.position.clone().sub(g.pos).distanceTo(offset)<.05)
   assert(!ui.paint().svg.includes('stroke-dasharray="1 8"'))
  }
  // Place both builds at the same supported point. Steering is independently
  // tested from a fresh start, without placement, in corner.mjs.
  g.resetTo({s:{...journeyStart,roll:1,claw:1},at:'o',count:2})
  g.intro=0;g.pos.set(0,0,2.9);g.focus.copy(g.pos)
  g.yaw=g.cy=0;g.manual=false;ui.say('',0);step(2)
  assert(g.locate(g.pos.clone()))
  const pose=[...g.pos.toArray(),...cam.position.toArray(),...cam.quaternion.toArray()]
  const lensPath=dir+'/pairs/return-'+w+'.json'
  if(!walkOnly){
   if(old)fs.writeFileSync(lensPath,JSON.stringify(pose))
   else if(fs.existsSync(lensPath)){
    const before=JSON.parse(fs.readFileSync(lensPath))
    assert(pose.every((n,i)=>Math.abs(n-before[i])<.001),'Return cameras must match')
   }
  }
  await capture('return-'+w,w,h,svg=>assert.match(svg,/切換導軌/))
 }
}
