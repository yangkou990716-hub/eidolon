import {install,load,ready,compose,$,tick,resize} from './runtime.mjs'
import fs from 'node:fs'
fs.mkdirSync('../qa',{recursive:true})
install()
await load('interface.js');await ready()
$('third').click();let t=performance.now()
for(let j=0;j<=12;j++)tick(t+=200)
await (await compose()).png().toFile('../qa/first.png')
console.log($('glass').innerHTML.length,$('view').width)
