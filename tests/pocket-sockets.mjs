// Actual Chapter III handlers, synthetic camera/visit state, software rendering.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {install,load,ready,resize,$,sharp,emit} from './runtime.mjs'
install()
const {ui}=await load('interface.js'),{localSockets,chartClick}=await load('chart.js'),{initial,names,poses}=await load('instrument.js'),{g}=ui
await ready();ui.start(true)
const out=process.env.SHOTS;if(out)mkdirSync(out,{recursive:true})
const snap=()=>JSON.stringify([g.snapshot(),g.pos,g.route,g.stack])
let seq=[],picked
for(const [w,h] of [[390,844],[844,390],[320,568],[1366,768]]){
 resize(w,h);g.resetTo({at:'w',s:{...initial,roll:1},count:1});g.prefs.track=false;g.prefs.mode=2;g.prefs.reduce=true;g.visited=['a','o','w']
 ui.openMap(0);const prev=snap(),orientation=()=>[ui.sheet.yaw,ui.sheet.pitch,ui.sheet.dx,ui.sheet.dy,ui.sheet.zoom]
 const before=orientation(),pin=ui.sheet
 const hit=(id)=>{const b=pin.buttons.find(([k])=>k===id);assert(b,id);const [,x,y,W,H]=b;assert(W>=44&&H>=44&&x>=0&&y>=0&&x+W<=w&&y+H<=h,id+' in bounds');const cx=x+W/2,cy=y+H/2;assert.equal(chartClick(g,pin,cx,cy),id);const pane=$('mapPane');for(const n of ['down','up'])pane['onpointer'+n]({pointerType:'touch',pointerId:19,clientX:cx,clientY:cy,target:pane})}
 hit('nearby');assert($('paper').innerHTML.includes('data-survey-leaf="nearby"'));assert(!$('paper').innerHTML.includes('翻橋')&&!$('paper').innerHTML.includes('掛鉤'))
 for(const [i,a] of pin.buttons.entries()){assert(a[3]>=44&&a[4]>=44);for(const b of pin.buttons.slice(i+1))assert(a[1]+a[3]<=b[1]||b[1]+b[3]<=a[1]||a[2]+a[4]<=b[2]||b[2]+b[4]<=a[2])}
 if(out)await sharp(Buffer.from($('paper').innerHTML)).png().toFile(out+'/'+w+'x'+h+'-nearby.png')
 let pane=$('mapPane');pane.onpointerdown({pointerId:22,clientX:80,clientY:130});pane.onpointermove({pointerId:22,clientX:155,clientY:160});pane.onpointerup({pointerId:22,clientX:155,clientY:160});assert.deepEqual(orientation(),before);assert.equal(pin.nearby,true)
 hit('near-back');assert.deepEqual(orientation(),before);hit('nearby');emit('keydown','ArrowRight');assert.deepEqual(orientation(),before);emit('keydown','Escape');assert.equal(pin.nearby,false);hit('nearby');hit('near:c');assert.equal(pin.selected,'c');assert.equal(pin.nearby,false);assert($('paper').innerHTML.includes('data-route-to="c"'))
 assert.equal(prev,snap());seq.push([w,h,pin.selected]);ui.closeMap()
}
// Scale the data model, not fabricated playable content. Only direct local connectors survive.
const physical=Object.fromEntries(Array.from({length:111},(_,i)=>['n'+i,{x:i,y:(i%8)*2,z:2*i}]));const visible=new Set(Object.keys(physical));let live=Array.from({length:100},(_,i)=>['n'+i,'n'+(i+1),'span']);let broken=[['n0','n2','aqua'],['n0','n1','span']]
let sparse=localSockets('n0',physical,live,broken,visible,new Set(['n0']));assert.deepEqual(sparse.map(v=>[v.id,v.open,v.known]),[['n1',true,true],['n2',false,false]])
console.log(JSON.stringify({method:'Production pointer handlers; synthetic 111-item stress fixture is not new playable rooms.',actualChapterCases:seq,stressVisible:sparse.length}))
