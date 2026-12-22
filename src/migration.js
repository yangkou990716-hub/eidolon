import {expansionFields,expansionSaveValid} from './expansion-save.js'
import {hubPins} from './instrument.js'
export function normalize(data){
 if(data)for(let d of [data,...data.stack||[],...Object.values(data.marks||{})]){
 if(d.s.study)for(const [key,value] of Object.entries(hubPins))d.s[key]??=d.s.link?1:value
 if(d.s.study)for(const [key,value] of Object.entries(expansionFields))if(!Object.hasOwn(d.s,key))d.s[key]=value
 if(!expansionSaveValid(d.s,d.at))throw Error('掛座未接到這一面')
 if(!('duet' in d.s))d.s.duet=0
 if(!('siphon' in d.s))d.s.siphon=+(d.at==='x'&&!d.s.gate&&d.s.tank===1)
 }
 return data
}
