// One continuous native-input route: fresh ordinary title button, joystick and
// documented keys. The itinerary uses the solver; pose reads only steer the
// joystick. Never write positions, routes, flags, saved games or animation age.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {install,ready,load,$,emit,compose} from './runtime.mjs'
const W=760,H=450,dt=1/24
install(W,H)
const {ui}=await load('interface.js'),{g}=ui,{ren,v}=await load('world.js'),{options,path,search,journeyStart}=await load('instrument.js'),{opening,sunrise}=await load('guide.js')
await ready()
const folder=process.env.WATCH_GALLERY
if(folder)fs.mkdirSync(folder,{recursive:true})
const before=!!process.env.SRC
const qa={host:'Native canvas, ordinary joystick / keyboard handlers, virtual time; NOT browser, iPhone, blind, or human.',before,events:[],screens:[],actions:[],steps:0}
let started=performance.now(),t=0,frames=0,metres=0
function tick(){
 const a=g.pos.clone();g.step(dt);frames++;t+=dt
 if(!g.anim&&g.speed>0)metres+=a.distanceTo(g.pos)
}
function wait(n){for(let j=0;j<Math.round(n/dt);j++)tick()}
function key(k){emit('keydown',k);emit('keyup',k)}
const snap=()=>{ui.refresh();ui.pins();return ui.paint().svg}
async function shot(n){
 if(!folder)return
 ren.setSize(W,H,false);g.city.detail(true,g.foot);g.photo(true)
 await (await compose(snap())).jpeg({quality:90}).toFile(folder+'/'+n+'.jpg');qa.screens.push(n)
}
const mark=(id)=>qa.events.push({id,sec:+t.toFixed(2),station:g.at,count:g.count})
const stick=$('stick'),pointer={pointerId:33},Y=v(0,1,0)
function steer(x,z){
 const b=stick.getBoundingClientRect()
 const e={...pointer,clientX:b.x+b.width/2+x*32,clientY:b.y+b.height/2+z*32}
 stick.onpointerdown(e)
}
function release(){stick.onlostpointercapture()}
function walk(id){
 for(const next of path(g.edges,g.at,id).slice(1)){
  let j=0
  while(++j<1600&&!g.ending){
   const p=g.p[next],d=v(p.x-g.pos.x,p.y-g.pos.y,p.z-g.pos.z)
   if(g.s.final)d.y=0
   if(d.length()<.24&&g.at===next)break
   const frame=g.frame().invert()
   d.applyQuaternion(frame).applyAxisAngle(Y,-g.cy)
   if(Math.hypot(d.x,d.z)<.1&&g.at===next)break
   const m=Math.max(.01,Math.hypot(d.x,d.z));steer(d.x/m,d.z/m);tick()
  }
  release();assert(j<1600,'stuck at '+g.at+' approaching '+next+' '+g.pos.toArray()+' '+JSON.stringify(g.p[next]))
 } 
}
$('third').click()
assert(g.at==='a'&&g.count===0&&!g.won)
const audio=await load('echo.js');if(!audio.muted)audio.mute()
assert(audio.muted);wait(.46);await shot('01-opening-call')
assert(snap().replace(/<[^>]+>/g,'').includes(opening));mark('opening-call')
wait(1.5)
for(const [id,k] of search(journeyStart,'a').list){
 walk(id)
 const current=options(g.s,id),act=current[k],last=g.count
 assert.equal(g.at,id);const button=current.length===1?'KeyE':['KeyQ','KeyE','KeyF','KeyV'][k]
 key(button)
 if(!g.anim&&!g.pending&&g.sight)throw Error('wrong sight '+id)
 let j=0,seen=false
 while(++j<1000&&(g.anim||g.pending)){
  tick()
  if(!last&&g.anim?.fraction>.77&&!seen){seen=true;mark('first-flip-seam');await shot('02-first-flip')}
 }
 assert.equal(g.count,last+1,'failed '+id+' '+act.label+' '+$('caption').textContent)
 if(!last){wait(.25);await shot('02b-first-settled');if(!before)assert(snap().replace(/<[^>]+>/g,'').includes('藍布結'))}
 qa.actions.push([+t.toFixed(2),id,act.label])
}
assert(g.s.final);mark('sunward-bridge')
walk('end')
assert(g.ending&&!g.won,'sun landing')
for(const [moment,label] of [[.8,'03-dawn-ask'],[2.4,'04-dawn-ask-again'],[4.2,'05-dawn-answer'],[5.8,'06-dawn-answer-again'],[7.8,'07-dawn-rest']]){
 while(g.ending<moment)tick()
 await shot(label);mark(label)
}
while(!g.won)tick()
ui.menu('win')
assert($('menu').textContent.includes(sunrise));mark('sunrise-text')
Object.assign(qa,{simulatedSec:+t.toFixed(2),computeWallSec:+((performance.now()-started)/1000).toFixed(3),walkAndTreadMetres:+metres.toFixed(2),visited:g.visited,mute:audio.muted,frames})
console.log(JSON.stringify(qa,null,2))
