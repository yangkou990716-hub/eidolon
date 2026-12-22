const legacy=location.hash==='#I'||location.hash==='#II'
if(/^#inertia(-[1-8])?$/.test(location.hash)){
 await import('./inertiaPlay.js')
}else if(legacy){
 const part=location.hash
 document.getElementById('third').hidden=true
 await import('./game.js')
 document.getElementById(part==='#I'?'begin':'part').click()
}else{
 document.body.classList.add('iii')
 await import('./interface.js')
}
