// Exercise both late-game solutions in the same world as the full campaign.
import {install,load,ready,follow,emit,$,compose,sharp} from './runtime.mjs'
import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
import {options,search,path} from '../src/instrument.js'
import {has,forecast,localModel,plan} from '../src/navigation.js'
import {normalize} from '../src/migration.js'
install(960,540,'#duet')
const main='eidolon.infinite.3',trial='eidolon.duet.rehearsal'
localStorage.setItem(main,'normal journey')
const {ui}=await load('interface.js'),{ren,v,cam}=await load('world.js'),{g}=ui
await ready()
const capture=process.env.DUET_GALLERY
if(capture){mkdirSync(capture,{recursive:true});ren.setPixelRatio(1);ren.setSize(960,540,false)}
const save=()=>JSON.parse(localStorage.getItem(trial))
const fresh=structuredClone(g.saved)
const dt=1/30
function walk(target){
 follow(g,target,plan)
 for(let f=0;g.route.length;f++){assert(f<2800,'unreachable '+target);g.step(dt)}
 assert.equal(g.at,target)
}
function turn(i){
 assert(g.command(i))
 for(let f=0;g.pending||g.anim;f++){assert(f<600);g.step(dt)}
}
async function shot(name){
 if(!capture)return
 g.city.detail(true,g.foot);g.photo(true);ui.refresh();ui.pins()
 await (await compose(ui.paint().svg)).jpeg({quality:90}).toFile(capture+'/'+name+'.jpg')
}
assert.equal(fresh.at,'l')
assert.equal(fresh.s.link,1)
assert.equal(fresh.s.gear,0)
const old=structuredClone(fresh)
delete old.s.duet
const migrated=normalize({...old,marks:{0:structuredClone(old)},stack:[structuredClone(old)]})
for(const d of [migrated,...migrated.stack,...Object.values(migrated.marks)])assert.equal(d.s.duet,0)
const deck=()=>g.city.links.get('v-l-duet')
for(const gear of [0,1]){
 g.saved=structuredClone(fresh);ui.start();g.step(dt)
 assert(!deck()?.visible)
 if(gear)turn(0)
 walk('o')
 // The two input faces have different clutch requirements.
 if(gear)turn(0)
 const before=save()
 assert(options(g.s,'o')[2].blocked)
 assert(!g.command(2));assert.deepEqual(save(),before)
 turn(gear?1:0)
 assert.equal(g.s.roll,gear?2:1)
 assert.equal(g.s.gear,gear)
 const anchor=g.pos.clone(),prior=save(),preview=forecast(g.s,'o',2)
 assert.equal(preview.kind,'duet')
 assert(has(preview.added,'v','l'))
 assert(!has(g.edges,'v','l'))
 assert.equal(path(g.edges,'v','l').length,4)
 ui.openMap(0,null,preview)
 if(capture&&gear)await sharp(Buffer.from($('paper').innerHTML)).jpeg({quality:90}).toFile(capture+'/preview.jpg')
 ui.closeMap()
 assert.deepEqual(save(),prior)
 assert(!g.route.length)
 emit('keydown','KeyF');emit('keyup','KeyF')
 assert.equal(g.anim.kind,'duet')
 let growth=0,frame=0
 while(g.anim){
  assert(frame++<200)
  g.step(dt)
  assert(g.pos.equals(anchor))
  assert(cam.up.dot(v(0,1,0).applyQuaternion(g.frame()))>.999)
  if(g.anim){
   assert(!has(g.edges,'v','l'))
   if(deck()?.visible){
    const len=deck().children[0].scale.z
    assert(len>=growth);growth=len
   }
   if(frame===112)await shot('turn-'+gear)
  }
 }
 assert(growth>.99)
 assert.deepEqual(g.edges,preview.edges)
 assert.deepEqual(g.s,preview.next)
 assert(has(localModel(g,2).links,'v','l'))
 assert(has(localModel({...g,at:'v'},0).links,'v','l'))
 assert.equal(save().s.duet,1)
 g.saved=save();ui.start();g.step(dt)
 assert(deck().visible)
 g.undo();g.step(dt)
 assert(!deck().visible&&!g.s.duet&&!has(g.edges,'v','l'))
 turn(2)
 g.rewind();g.step(dt)
 assert(!g.s.duet&&!deck().visible)
 g.undo();g.step(dt)
 assert(g.s.duet&&deck().visible)
 if(!gear)turn(1)
 walk('v')
 assert.deepEqual(path(g.edges,'v','l'),['v','l'])
 // No harness path here. Walk the entire new diagonal with normal input.
 g.manual=true;g.cy=g.yaw=0;g.pitch=g.cp=.55;g.keys={}
 for(const k of ['KeyW','KeyD'])emit('keydown',k)
 for(let f=0;f<220;f++){
  g.step(dt)
  assert(Math.abs(g.pos.y)<.00001)
  assert(!g.route.length&&g.locate(g.pos.clone()))
  if(f===135)assert(!g.memories.includes('duet'))
  if(f===90&&gear)await shot('crossing')
 }
 for(const k of ['KeyW','KeyD'])emit('keyup',k)
 assert.equal(g.at,'l')
 assert(g.pos.distanceTo(v(-24,0,-50))<1.4)
 assert.deepEqual(save().mem,['duet'])
 await shot('reward-'+gear)
 const solution=search(g.s,g.at).list
 assert(solution)
 for(const [id,k] of solution){walk(id);turn(k)}
 walk('end')
 assert(g.s.final&&g.s.duet)
 console.log('Duet solution',gear?'inverted':'wall','crossed by keyboard, reached the sun with',solution.length,'remaining commands')
}
ui.start(true);g.step(dt)
assert.equal(g.at,'l')
assert.deepEqual(g.s,fresh.s)
assert.match($('caption').textContent,/初始鉸橋/)
assert(!deck().visible)
assert.equal(localStorage.getItem(main),'normal journey')
