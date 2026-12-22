// Closing the map at pointer-up must not re-target the matching touch click to Pause.
// Browser coverage: actual two-thumb long preview -> close -> short flip -> regular
// map -> close -> orbit; unlike the unit harness, Chromium also synthesizes clicks.
import assert from 'node:assert/strict'
import {install,load,ready,$} from './runtime.mjs'
install(844,390)
const {ui}=await load('interface.js')
await ready();ui.start(true);ui.openMap()
const pane=$('mapPane')
let swallowed=0
const end=cancelable=>pane.ontouchend({cancelable,preventDefault(){swallowed++}})
end(true);assert.equal(swallowed,0)
ui.closeMap();end(false);assert.equal(swallowed,0);end(true);assert.equal(swallowed,1)
assert.equal($('menu').hidden,true)
console.log('Only the sheet-owned compatibility click on closing touchend is consumed.')
