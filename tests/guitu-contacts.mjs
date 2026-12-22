import assert from 'node:assert/strict'
import {relayCommands,relayPorts,contacts} from '../src/guituTakes.js'
import {homeStart} from '../src/guitu.js'
function use(s,id,name){
 const out={}
 relayCommands(s,id,(label,d)=>out[label]={...s,...d},homeStart(s.home+1))
 assert(out[name],name+' @ '+id)
 return out[name]
}
function record(s,from,to){
 return use(use(s,from,s.tapes?'重錄腳步':'錄製殘影'),to,'收錄腳步')
}
const ports=s=>{
 const pairs=[]
 relayPorts(s,(a,b,on)=>{if(on)pairs.push(a+'-'+b)})
 return pairs
}
let s=record(homeStart(),'tab','out')
s=use(s,'out','回放殘影')
assert.equal(contacts(s).ghost,'out')
assert(!ports(s).includes('out-turn'))
s=record(s,'out','tab')
assert(ports(use(s,'tab','回放殘影')).includes('sideTab-turn'))
assert(!ports(use(s,'tab','回放殘影')).includes('out-turn'))
const other=use(record(homeStart(),'out','sideTab'),'sideTab','回放殘影')
assert(!ports(other).includes('sideTab-turn'))
assert(ports(other).includes('out-turn'))
s=record(homeStart(2),'part','inlet')
assert.equal(contacts(use(s,'part','回放殘影')).ghost,'inlet')
s=use(s,'part','轉動岔橋')
assert.equal(contacts(use(s,'part','回放殘影')).ghost,'sill')
assert(!ports(use(s,'sill','回放殘影')).includes('turn-sill'))
const swung=use(s,'turn','回放殘影')
assert(ports(swung).includes('turn-sill')&&!ports(swung).includes('turn-part'))
s=use(record(homeStart(3),'sill','beam'),'beam','回放殘影')
assert(!ports(s).includes('sill-beam'))
assert(ports(use(s,'beam','重錄腳步')).includes('sill-beam'))
s=use(record(homeStart(4),'catcher','low'),'low','回放殘影')
assert(!ports(s).includes('catcher-low'))
const back=use(s,'high','回放殘影')
assert.equal(back.tapes,s.tapes)
assert(ports(back).includes('catcher-low')&&!ports(back).includes('low-high'))
assert(ports(back).includes('high-heel'))
console.log('錯岸原地重錄、轉岔改向、影子佔路、同一錄製回擺通過')
