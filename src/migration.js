import {normalizeWedge} from './wedgeSave.js'
import {restoreCourt} from './xuanshi.js'
import {hubPins} from './instrument.js'
export function normalize(data){
 if(data)for(let d of [data,...data.stack||[],...Object.values(data.marks||{})]){
 restoreCourt(d)
 normalizeWedge(d)
 if(d.s.study)for(const [key,value] of Object.entries(hubPins))d.s[key]??=d.s.link?1:value
 if(!('duet' in d.s))d.s.duet=0
 if(!('siphon' in d.s))d.s.siphon=+(d.at==='x'&&!d.s.gate&&d.s.tank===1)
 }
 return data
}
