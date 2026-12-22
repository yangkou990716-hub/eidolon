import assert from 'node:assert/strict'
import {bindSecondaryButton} from '../src/touchInput.js'
let count=0,t=0,ok=true,context=1,prevent=0,captures=[]
const b={onclick(){count++},setPointerCapture(k){captures.push(k)},getBoundingClientRect:()=>({left:60,right:160,top:50,bottom:95})}
bindSecondaryButton(b,()=>ok,()=>context)
const event=(opt={})=>({pointerType:'touch',isPrimary:false,pointerId:22,button:0,clientX:89,clientY:69,timeStamp:++t,detail:1,preventDefault(){prevent++},...opt})
let n=()=>b.onpointerdown(event()),up=()=>b.onpointerup(event()),ghost=()=>b.onclick(event())
n();up();ghost();assert.equal(count,1)
n();b.onpointermove(event({clientX:89,clientY:40}));b.onpointermove(event());up();ghost();assert.equal(count,1)
n();b.onpointercancel(event());up();ghost();assert.equal(count,1)
n();context++;up();ghost();assert.equal(count,1)
n();ok=false;up();ghost();assert.equal(count,1)
n();ok=true;up();ghost();assert.equal(count,1)
b.onpointerdown(event({isPrimary:true,pointerId:2}));b.onpointerup(event({isPrimary:true,pointerId:2}));b.onclick(event({detail:1,isPrimary:false}));assert.equal(count,2)
b.onclick(event({detail:0}));assert.equal(count,3)
assert(captures.every(x=>x===22));assert(prevent>=7)
console.log('secondary once, compatibility suppression, move/cancel/context or moving stick reject, primary and accessibility click preserved')
