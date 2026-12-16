// Build an opt-in preview on the same Pages origin as the stable game.
// Keep every chapter's saves and settings separate, including hash changes.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const target=process.argv[2]
assert(target&&resolve(target)!==resolve('dist/index.html'),'Supply a separate preview output path')
const html=readFileSync('dist/index.html','utf8')
const source=html.split('const pack=')[1].split(';\nconst links=')[0]
const pack=JSON.parse(source)
for(const [id,body] of Object.entries(pack)){
 assert.equal(body,readFileSync('src/'+id,'utf8'),'Rebuild dist before preview')
 if(body.includes('localStorage')){
  pack[id]="const localStorage={getItem:k=>window.localStorage.getItem('preview5.'+k),setItem:(k,v)=>window.localStorage.setItem('preview5.'+k,v),removeItem:k=>window.localStorage.removeItem('preview5.'+k)}\n"+body
 }
}
const marker='<div class="subtitle">尋路之藝</div>'
assert(html.includes(marker))
const out=html.replace(source,()=>JSON.stringify(pack).replaceAll('<','\\u003c'))
 .replace(marker,'<div class="subtitle">雙弦橋 · 試玩版</div>')
 .replace('<title>EIDOLON III.2 — 尋路之藝</title>','<title>EIDOLON · 雙弦橋試玩版</title>')
writeFileSync(target,out)
