// Visible copy, including control names, branding and errors, must be free of Latin script.
// Node 24 ships Acorn. Use its bundled parser in a child; never evaluate game source.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'

const require = createRequire(import.meta.url)
let parse
try { ({parse} = require('internal/deps/acorn/acorn/dist/acorn')) }
catch (err) {
  if (process.execArgv.includes('--expose-internals')) throw new Error('需要含內建 Acorn 的 Node 24', {cause:err})
  const child = spawnSync(process.execPath, ['--expose-internals', ...process.argv.slice(1)], {stdio:'inherit'})
  if (child.error) throw child.error
  process.exit(child.status ?? 1)
}
const base = new URL('../src/', import.meta.url)
const read = file => readFileSync(new URL(file, base), 'utf8')
const rows = new Map(), latin = /\p{Script=Latin}/u, han = /\p{Script=Han}/u
function add(file, line, kind, value) {
  const s = value.replace(/\s+/gu,' ').trim()
  if (!latin.test(s)) return
  const key = [file,line,kind,s].join('\t')
  rows.set(key, {file,line,kind,text:s})
}
function html(file, source, line=1) {
  const token = /<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>|<(?:[^>"']|"[^"]*"|'[^']*')+>|[^<]+/gi
  const decode = s => s.replace(/&(#x[\da-f]+|#\d+|nbsp|amp|quot|apos|lt|gt);/gi,(_,k)=>
    k[0]==='#'?String.fromCodePoint(k[1]?.toLowerCase()==='x'?parseInt(k.slice(2),16):Number(k.slice(1))):
    ({nbsp:' ',amp:'&',quot:'"',apos:"'",lt:'<',gt:'>'})[k.toLowerCase()])
  for (const m of source.matchAll(token)) {
    const s=m[0], at=i=>line+(s.slice(0,i).match(/\n/g)||[]).length
    if (/^<(?:!--|script\b|style\b)/i.test(s)) {} // not player text
    else if (s[0]==='<') {
      for (const a of s.matchAll(/\s(aria-label|title|alt|placeholder)\s*=\s*(["'])(.*?)\2/gis))
        add(file,at(a.index),'標籤 '+a[1],decode(a[3]))
    } else if (!s.includes('{{')) add(file,at(s.search(/\S|$/)),'畫面',decode(s))
    line+=(s.match(/\n/g)||[]).length
  }
}
const visibleArg = {say:[0],cmd:[0,3],panel:[1],print:[0,1],result:[0,1],extra:[0,1,2],caption:[0],eyebrow:[0],title:[0],para:[0],button:[0],opt:[0],go:[0],
  label:[1],el:[1],txt:[2],card:[2],createTextNode:[0],fillText:[0],strokeText:[0],alert:[0],confirm:[0],prompt:[0]}
const readers = new Map(), deferred = []
function js(file, source, first=1) {
  const ast=parse(source,{ecmaVersion:'latest',sourceType:'module',locations:true})
  const nodes=[], defs=new Map(), imports=new Map()
  function visit(n) {
    if (!n?.type) return
    nodes.push(n)
    if(n.type==='ImportDeclaration') for(const p of n.specifiers) if(p.imported)
      imports.set(p.local.name,[n.source.value.replace(/^\.\//,''),p.imported.name])
    if(n.type==='VariableDeclarator' && n.id.type==='Identifier')
      defs.set(n.id.name,defs.has(n.id.name)?null:n.init)
    for(const c of Object.values(n)) if(Array.isArray(c)) c.forEach(visit); else if(c?.type) visit(c)
  }
  visit(ast)
  const picked=new Set()
  function emit(n,kind) {
    const s=n.type==='TemplateElement'?n.value.cooked:n.value
    if(typeof s!=='string'||!latin.test(s)) return
    picked.add(n)
    const ln=first+n.loc.start.line-1
    if (/<\/?[a-z][\w-]*[\s>]/i.test(s)) html(file,s,ln)
    else add(file,ln,kind,s)
  }
  // Follow values, not conditions, CSS classes, event names or control-flow keys.
  function value(n, seen=new Set()) {
    if(!n||seen.has(n)) return
    seen.add(n)
    const take=c=>value(c,seen)
    switch(n.type) {
      case 'Literal': case 'TemplateElement': emit(n,'介面'); break
      case 'TemplateLiteral': n.quasis.forEach(take); n.expressions.forEach(take); break
      case 'Identifier': {
        const imported=imports.get(n.name)
        if(imported) deferred.push(()=>readers.get(imported[0])?.(imported[1],seen))
        else take(defs.get(n.name))
        break
      }
      case 'ArrayExpression': n.elements.forEach(take); break
      case 'ObjectExpression': n.properties.forEach(p=>take(p.value)); break
      case 'MemberExpression': {
        if(n.computed) take(n.object)
        else if(n.object.type==='Identifier') {
          const obj=defs.get(n.object.name)
          if(obj?.type==='ObjectExpression') take(obj.properties.find(p=>p.key?.name===n.property.name)?.value)
        }
        break
      }
      case 'BinaryExpression': if(n.operator==='+'){take(n.left);take(n.right)} break
      case 'ConditionalExpression': take(n.consequent);take(n.alternate);break
      case 'LogicalExpression': if(n.operator!=='&&')take(n.left);take(n.right);break
      case 'ArrowFunctionExpression': if(n.body.type!=='BlockStatement')take(n.body); break
      case 'CallExpression': if(n.callee.property?.name==='join'){take(n.callee.object);take(n.arguments[0])} break
    }
  }
  readers.set(file,(key,seen)=>value(defs.get(key),seen))
  for (const n of nodes) {
    const key=n.key?.name||n.key?.value
    if(n.type==='Property' && /^(?:title|label|hint|caption|message|note|description|placeholder|blocked)$/.test(key)) value(n.value)
    if(n.type==='AssignmentExpression' && /^(?:textContent|innerText|innerHTML|ariaLabel|title|placeholder|alt)$/.test(n.left.property?.name)) value(n.right)
    if(n.type==='ThrowStatement') value(n.argument)
    if(n.type!=='CallExpression'&&n.type!=='NewExpression') continue
    const name=n.callee.name||n.callee.property?.name
    if(/^(?:Type|Range|Syntax|Reference|URI|Eval)?Error$/.test(name))value(n.arguments[0])
    if(name==='error'&&n.callee.object?.name==='console')value(n.arguments[0])
    if(n.callee.object?.name==='readout'&&name==='push'){
      const arg=n.arguments[0]
      if(arg?.type==='ObjectExpression')value(arg.properties.find(p=>p.key?.name==='key')?.value)
    }
    const bookArg=file==='handbook.js' && n.callee.type==='Identifier' ? {add:[1],btn:[0],chip:[0],sub:[0],fact:[0,1]}[name] : null
    for(const i of bookArg|| (Object.hasOwn(visibleArg,name)?visibleArg[name]:[])) value(n.arguments[i])
    if(name==='setAttribute' && /^(?:aria-label|title|alt|placeholder)$/.test(n.arguments[0]?.value)) value(n.arguments[1])
  }
  for (const n of nodes) {
    if(picked.has(n)||!['TemplateElement','Literal'].includes(n.type)) continue
    const s=n.type==='TemplateElement'?n.value.cooked:n.value
    if(typeof s!=='string'||!latin.test(s)||/^data:/.test(s))continue
    // Include copy tables and mixed-language snippets even without a local sink.
    if(han.test(s)||file==='legacyText.js'||/(?:\b[A-Z] ){3}/.test(s)) emit(n,'文案候選')
  }
}
if(process.argv.includes('--self-test')){
  html('sample.html','<!-- Ignore -->\n<button title="Tab">Go</button><script>var x="Ignore"</script>')
  js('sample.js',"import {titles} from './deck.js'; title(titles[0]); const words=['Hello','World']; label('h2',words[0]); say(ready?'OK':'Retry');\nbutton('復原 Z',()=>log('NotVisible')); pane.innerHTML='<b>Resume</b>'+'</svg>'; console.log('Hidden');")
  js('errors.js',"throw Error('Failed'); throw new TypeError('Wrong'); cmd('Spin',{},'switch','Blocked'); readout.push({key:'Y'});")
  js('deck.js',"export const titles=['The Hanging River']")
  for(const follow of deferred) follow()
  assert.deepEqual([...new Set([...rows.values()].map(r=>r.text))].sort(),['Failed','Wrong','Spin','Blocked','Y','Go','Hello','OK','Resume','Retry','Tab','The Hanging River','World','復原 Z'].sort())
  assert.equal([...rows.values()].find(r=>r.text==='Tab').line,2)
  console.log('文字掃描自測通過'); process.exit(0)
}
const page=read('page.html')
html('page.html',page)
for(const m of page.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
  const start=m.index+m[0].indexOf('>')+1
  js('page.html',m[1].replaceAll('{{scripts}}','{}'),1+(page.slice(0,start).match(/\n/g)||[]).length)
}
for(const m of read('style.css').matchAll(/(?:^|[;{])\s*content\s*:\s*(["'])(.*?)\1/gms))
  add('style.css',1+(m.input.slice(0,m.index).match(/\n/g)||[]).length,'樣式文字',m[2])
for(const path of JSON.parse(read('modules.json'))) {
  const file=path.replace(/^\.\//,'')
  if(!/^three\.(core|module)\.min\.js$/.test(file)) js(file,read(path))
}
for(const follow of deferred) follow()
const result=[...rows.values()].sort((a,b)=>a.file.localeCompare(b.file,'en')||a.line-b.line)
if(process.argv.includes('--json')) console.log(JSON.stringify(result,null,2))
else {
  for(const r of result) console.log('src/'+r.file+':'+r.line+'\t'+r.kind+'\t'+r.text)
  console.log('共 '+result.length+' 筆。另需查看動態文字與圖片。')
}
if(result.length) process.exitCode=1
