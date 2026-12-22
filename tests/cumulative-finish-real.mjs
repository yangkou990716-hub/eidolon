import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {install,load,ready,$} from './runtime.mjs'
const [input,out]=process.argv.slice(2);const W=390,H=844,dt=1/60,raw=readFileSync(input,'utf8')
install(W,H)
const {ui}=await load('interface.js'),g=ui.g,{v}=await load('world.js'),{path}=await load('instrument.js')
await ready()
$('third').click();g.step(.10);ui.menu('transfer')
const list=n=>[n,...(n.children||[]).flatMap(list)],nodes=list($('menu'))
const pick=nodes.find(n=>n.type==='file'),go=nodes.find(n=>n.textContent==='讀入並取代進度')
pick.files=[new File([raw],'real-ordinary-final-fixture.json',{type:'application/json'})]
await pick.onchange();go.click();assert(!ui.paused)
assert(g.s.final&&!g.won)
const points=path(g.edges,g.at,'end');assert(points)
const Y=v(0,1,0),stick=$('stick'),events=[]
let feet=0,frames=0
function step(){
 g.step(dt);frames++
 if(!g.anim&&!g.ending){assert(g.locate(g.pos.clone())||g.won,g.at);feet++}
}
for(const id of points){
 if(g.ending)break
 const P=g.p[id],target=v(P.x,P.y,P.z)
 const ptr=()=>{const d=target.clone().sub(g.pos).applyQuaternion(g.frame().invert()).applyAxisAngle(Y,-g.cy);d.y=0;d.normalize();return {pointerId:1,clientX:54+d.x*38,clientY:H-64+d.z*38}}
 stick.onpointerdown(ptr())
 for(let n=0;n<2700&&g.pos.distanceTo(target)>.35&&!g.ending;n++){stick.onpointermove(ptr());step()}
 stick.onlostpointercapture()
 assert(g.at===id||g.ending);events.push({id,position:g.pos.toArray(),t:frames*dt})
}
const arrive=frames*dt,atGoal=g.at
for(let n=0;n<780&&!g.won;n++)step()
assert(g.won&&g.done&&g.at==='end')
const saved=JSON.parse(localStorage.getItem('eidolon.infinite.3'));assert(saved.won&&saved.at==='end')
const proof={atGoal,arrive,finished:frames*dt,feet,won:g.won,savedWon:saved.won,events}
writeFileSync(out,JSON.stringify(proof,null,2));console.log(JSON.stringify(proof))
