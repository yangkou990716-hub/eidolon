import assert from 'node:assert/strict'
import {bindHeldObservationPin} from '../src/touchInput.js'
let held=true,secondary=0,native=0,prevent=0
const rect={left:100,top:80,right:200,bottom:122}
const b={onclick(){native++},setPointerCapture(){},getBoundingClientRect(){return rect}}
bindHeldObservationPin(b,()=>held,()=>secondary++)
let clock=100;function e(m={}){return {pointerType:'touch',isPrimary:false,button:0,pointerId:3,clientX:153,clientY:96,timeStamp:clock+=18,preventDefault(){prevent++},...m}}
const down=(m)=>b.onpointerdown(e(m)),up=(m)=>b.onpointerup(e(m)),click=(k)=>b.onclick(e({detail:k}))
down();up();assert.equal(secondary,1);click(1);assert.equal(native,0);assert.equal(prevent,1)
down();b.onpointermove(e({clientX:174}));up();click(1);assert.equal(secondary,1);assert.equal(native,0)
down();b.onpointercancel(e());up();assert.equal(secondary,1)
down();held=false;up();click(1);assert.equal(secondary,1);assert.equal(native,0)
held=true;down({isPrimary:true});up({isPrimary:true});click(1);assert.equal(native,1)
down({isPrimary:true,pointerType:'mouse'});up({isPrimary:true,pointerType:'mouse'});click(1);assert.equal(native,2)
down();up();click(0);assert.equal(secondary,2);assert.equal(native,3)
down();up({clientX:208});click(1);assert.equal(secondary,2);assert.equal(native,3)
console.log('secondary-held pin, compatibility click, swipe, cancel, release of first, fresh primary, desktop, keyboard: passed')
