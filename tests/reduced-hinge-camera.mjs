// Unit/scene checks (not real touch): a folded room still changes floor and
// passage; the selected local camera bearing is protected only in reduced motion.
import assert from 'node:assert/strict'
import {install,load,ready} from './runtime.mjs'
install(844,390)
const {ui}=await load('interface.js');await ready()
const g=ui.g
for(const [reduce,manual,wanted] of [[true,true,true],[true,false,false],[false,true,false],[false,false,false]]){
 ui.start(true);g.resetTo({s:{...g.s,roll:0},at:'o',count:0});g.intro=0;g.prefs.reduce=reduce;g.manual=manual;g.yaw=-.87;g.pitch=.445;g.cy=-.87;g.cp=.445
 assert(g.command(1));assert.equal(g.manual,wanted);assert.equal(g.yaw,wanted?-.87:0)
 for(let i=0;i<720&&(g.anim||g.pending);i++)g.step(1/60)
 assert.equal(g.s.roll,1);assert.equal(g.count,1);assert.equal(g.manual,wanted)
 if(wanted){assert.equal(g.yaw,-.87);assert.equal(g.pitch,.445)}
 assert(g.edges.some(([a,b])=>(a==='o'&&b==='w')||(a==='w'&&b==='o')))
}
console.log('4 local-camera combinations: only deliberate reduced-motion framing survives a real hinge turn; corridor still opens')
