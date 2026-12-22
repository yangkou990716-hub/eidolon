// Instrument the normal operation, not the renderer clock: deliver an up stamped after
// the threshold before the delayed timer has had a chance to run. It must show the
// same preview as a sustained hold and leave the actual bridge and save untouched.
import assert from 'node:assert/strict'
import {install,load,ready,$} from './runtime.mjs'
install(844,390)
const {ui}=await load('interface.js'),g=ui.g;await ready();ui.start(true)
g.resetTo({s:{...g.s,roll:0},at:'o',count:0});g.intro=0;g.prefs.mode=1;g.prefs.preview=true;g.step(.05);ui.refresh()
const b=$('dock').children.find(x=>x['aria-label']?.includes('翻轉'));assert(b)
const before=JSON.stringify(g.snapshot()),touch=(t)=>({pointerId:12,pointerType:'touch',isPrimary:false,timeStamp:t,clientX:50,clientY:330})
$('stick').onpointerdown({pointerId:11,clientX:54,clientY:326})
b.onpointerdown(touch(100));b.onpointerup(touch(590));assert(ui.sheet?.preview?.next);assert.equal(JSON.stringify(g.snapshot()),before);assert(!g.anim)
b.onclick({detail:1});assert.equal(JSON.stringify(g.snapshot()),before);ui.closeMap();$('stick').onlostpointercapture();console.log('844×390: delayed touch preview appears, no bridge command from long hold or click echo')
