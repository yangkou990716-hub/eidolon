const legacy=location.hash==='#I'||location.hash==='#II'
if(legacy){
 const part=location.hash
 document.getElementById('third').hidden=true
 await import('./game.js')
 document.getElementById(part==='#I'?'begin':'part').click()
}else{
 document.body.classList.add('iii')
 if(location.hash==='#fog')await import('./fogPlay.js')
 else{
  const {ui}=await import('./interface.js')
  if(location.hash==='#fog-return'){
   history.replaceState(null,'','#III')
   ui.start()
  }
 }
}
