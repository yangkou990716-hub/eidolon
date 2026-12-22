// Registered feature schemas keep portable and local journey validation identical.
import {echoWellFields,echoWellLimits,echoWellSaveValid} from './echo-well-rules.js'

import {trussFields,trussLimits,trussSaveValid} from './truss-zone-rules.js'

const packs=[
 {fields:echoWellFields,limits:echoWellLimits,valid:echoWellSaveValid},
 {fields:trussFields,limits:trussLimits,valid:trussSaveValid}
]
const fields={},limits={}
for(const pack of packs)for(const [key,defaultValue] of Object.entries(pack.fields)){
 const max=pack.limits[key]
 if(Object.hasOwn(fields,key)||!Number.isSafeInteger(defaultValue)||!Number.isSafeInteger(max)||
    defaultValue<0||defaultValue>max)throw Error('Invalid expansion field: '+key)
 fields[key]=defaultValue
 limits[key]=max
}
export const expansionFields=Object.freeze(fields),expansionLimits=Object.freeze(limits)
export function expansionSaveValid(s,at){
 if(s.study)for(const [key,max] of Object.entries(expansionLimits)){
  const v=Object.hasOwn(s,key)?s[key]:expansionFields[key]
  if(!Number.isInteger(v)||v<0||v>max)return false
 }
 return packs.every(p=>p.valid(s,at))
}
