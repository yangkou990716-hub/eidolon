// Replay measured camera matrices and foot positions against the unchanged
// hinge model. This is a deterministic same-frame UI test, distinct from
// the independent live browser runs that supplied its camera poses.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import {install,load,ready,resize,compose} from './runtime.mjs'
install();const {ui}=await load('interface.js'),{g}=ui,{T,cam,ren,v}=await load('world.js'),{journeyStart,names}=await load('instrument.js')
if(!names.echoPivot){console.log('No physical notch landmark in this build; not tested.');process.exit(0)}
const source=JSON.parse(readFileSync(process.env.POSES||new URL('./fixtures/notch-hud-poses.json',import.meta.url))),old=process.env.EXPECT_OLD==='1',out=process.env.SHOTS,rows=[]
await ready();ui.start(true);if(out)mkdirSync(out,{recursive:true})
for(const f of source){
 const [w,h]=f.viewport;resize(w,h);ren.setPixelRatio(1);ren.setSize(w,h,false)
 g.resetTo({at:f.at,s:{...journeyStart,roll:2,water:2,echoPitch:2,echoLatch:1,echoFace:f.face},count:15});g.pos.fromArray(f.pos);g.intro=0;g.time=22;g.survey=false;g.prefs.mode=1;g.prefs.guide=true;g.prefs.track=true;g.prefs.reduce=true;g.manual=true;g.observe=f.observation;g.stick=[0,0];g.keys={};g.route=[];g.step(.025)
 cam.matrix.fromArray(f.camera.matrixWorld);cam.matrix.decompose(cam.position,cam.quaternion,cam.scale);cam.updateMatrixWorld(true);cam.projectionMatrix.fromArray(f.camera.projection);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
 const frozen=JSON.stringify([cam.matrixWorld.elements,cam.projectionMatrix.elements,g.s,g.pos.toArray(),g.route]);g.photo(true);ui.refresh();ui.pins();const {svg,boxes}=ui.paint()
 const get=id=>boxes.find(a=>a[0]===id)?.slice(1);const book=get('guidebook'),journal=get('track'),r=[journal,book].filter(Boolean)
 const at=f.at==='echoPivot';const k=g.city.notchModel.index,project=q=>{const p=k.localToWorld(v(...q)).project(cam);return [(1+p.x)*w/2,(1-p.y)*h/2]}
 const middle=project([0,0,0]);assert(Math.hypot(middle[0]-f.screen[0],middle[1]-f.screen[1])<.05,'not the same camera')
 const truth=[]
 for(let j=0;j<20;j++){const t=j*Math.PI/10;truth.push(project([.5*Math.cos(t),.49+.5*Math.sin(t),.15]))}
 for(const [dx,dy] of [[0,.36],[.36,0],[0,-.36],[-.36,0]])truth.push(project([-.03+dx,-.583+dy,.18]))
 const mask=truth.filter(([x,y])=>r.some(([a,b,w,h])=>x>=a&&x<=a+w&&y>=b&&y<=b+h)).length
 const moved=svg.includes('data-journal-dock="clear-witness"')
 if(!old&&at)assert.equal(mask,0,'visible geometry still obscured: '+f.label)
 if(!at&&!old)assert.equal(moved,false,'HUD moved away from observation landmark')
 assert(journal[2]>=300&&journal[3]>=44);assert.equal(JSON.stringify([cam.matrixWorld.elements,cam.projectionMatrix.elements,g.s,g.pos.toArray(),g.route]),frozen,'HUD changed camera, pose or progression')
 if(out)await(await compose(svg,w,h)).png().toFile(out+'/'+f.label+'.png')
 const piece=svg.match(/<g [^>]*data-focus="[^"]+"[^>]*>(.*?)<\/g>/s)?.[1]||'';const fonts=[...piece.matchAll(/font-size="([^"]+)"[^>]*>([^<]+)<\/text>/g)].map(r=>[r[2],r[1]])
 rows.push({fonts,otherControls:boxes.filter(b=>['map','pause','undo','observe','overview'].includes(b[0])),label:f.label,at:f.at,observation:f.observation,screen:middle,journal,book,moved,outlineSamplesOccluded:mask,unchangedCamera:true,unchangedPlayer:true})
}
console.log(JSON.stringify({method:'actual live Chromium camera matrices replayed in production CPU renderer; identical camera, pose, game state and 24 projected circle/diamond samples, only HUD changed',rows},null,2))
