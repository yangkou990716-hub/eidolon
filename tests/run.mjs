// 一行一個 Node 指令，省略開頭的 node。支援 --test 和檔名後的參數。
import {readFileSync,statSync} from 'node:fs'
import {spawnSync} from 'node:child_process'

const lines = readFileSync(new URL('./list.txt',import.meta.url),'utf8').split(/\r?\n/)
const commands = []
for (const [i,line] of lines.entries()) {
  if (!line.trim() || line.trimStart().startsWith('#')) continue
  const args = line.trim().split(/\s+/)
  const file = args[0] === '--test' ? args[1] : args[0]
  if (!/^tests\/[\w-]+\.mjs$/.test(file) || !statSync(file,{throwIfNoEntry:false})?.isFile())
    throw Error('找不到測試，請檢查 tests/list.txt 第 '+(i+1)+' 行')
  commands.push(args)
}
if (!commands.length) throw Error('測試清單不可空白')
if (process.argv.includes('--check')) {
  console.log('已確認 '+commands.length+' 支測試檔案')
} else {
  for (const args of commands) {
    console.log('\n▶ node '+args.join(' '))
    const child = spawnSync(process.execPath,args,{stdio:'inherit'})
    if (child.error) throw child.error
    if (child.status !== 0) process.exit(child.status ?? 1)
  }
}
