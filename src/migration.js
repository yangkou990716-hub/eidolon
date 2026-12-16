export function normalize(data){
 if(data)for(let d of [data,...data.stack||[],...Object.values(data.marks||{})]){
 if(!('duet' in d.s))d.s.duet=0
 if(!('siphon' in d.s))d.s.siphon=+(d.at==='x'&&!d.s.gate&&d.s.tank===1)
 }
 return data
}
