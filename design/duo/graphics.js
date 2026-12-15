const paths = {
 Shows:'M4 6h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 2-2M8 2l4 4 4-4M7 16h10',
 Movies:'M3 9h18v10q0 2-2 2H5q-2 0-2-2ZM3 9L2 5l18-3 1 4ZM7 4l4 4m3-5 4 4',
 Discover:'M20 11a9 9 0 1 1-18 0 9 9 0 1 1 18 0M18 18l4 4',
 Profile:'M17 7a5 5 0 1 1-10 0 5 5 0 1 1 10 0M3 21a9 7 0 0 1 18 0Z',
 check:'M4 12l5 5L20 6',back:'M15 5l-7 7 7 7',more:'M9 5l7 7-7 7',plus:'M4 12h16M12 4v16',
 heart:'M12 21C-8 9 7-2 12 7c5-9 20 2 0 14Z', star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
 paw:'M5 8a1.5 2 0 1 1-3 0 1.5 2 0 1 1 3 0M11 5a1.5 2 0 1 1-3 0 1.5 2 0 1 1 3 0M17 5a1.5 2 0 1 1-3 0 1.5 2 0 1 1 3 0M22 8a1.5 2 0 1 1-3 0 1.5 2 0 1 1 3 0M5 17Q12 4 19 17Q20 22 12 20Q4 22 5 17Z'
}
const icon = name => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`

// Original mascot. Each moving part has its own pivot.
const puppy = `<svg viewBox="0 0 154 126" class="puppy" aria-hidden="true" fill="#fff5df" stroke="#382022" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round">
 <g class="head">
 <path class="ear left" fill="#71382a" d="M56 35C39 7 13 23 5 56Q0 88 34 78Z"/>
 <path class="ear right" fill="#71382a" d="M97 31C112 7 139 24 147 61Q151 89 117 79Z"/>
 <path d="M27 67Q31 20 73 21Q123 16 127 72C141 114 99 114 78 114Q9 118 27 67Z"/>
 <path d="M83 23Q118 24 124 64Q122 83 105 81Q83 81 87 57Q90 38 83 23" fill="#d97839" stroke="none"/>
 <path d="M63 24q-6-11 0-11l10 7Q76 4 82 9l2 12" fill="#fff5df"/>
 <g class="eyes" fill="#382022"><ellipse cx="54" cy="61" rx="4" ry="6"/><ellipse cx="99" cy="61" rx="4" ry="6"/></g>
 <path stroke="#ff9d87" stroke-width="6" d="M39 76l7 1m61-1 7-1"/>
 <path class="tongue" fill="#ff7971" d="M67 83Q70 107 80 101Q87 98 86 83Z"/>
 <path fill="#382022" d="M66 70Q76 66 86 70Q88 74 76 81Q64 75 66 70Z"/>
 <path d="M58 81Q64 92 76 81Q88 92 94 81"/>
 </g>
 <g class="paws"><path d="M21 117Q17 98 35 98Q55 98 53 117Q36 124 21 117ZM101 117Q97 98 115 98Q135 98 133 117Q116 124 101 117Z"/>
 <path d="M31 118v-6m10 6v-6m70 6v-6m10 6v-6"/></g>
</svg>`
function deck(percent){
 return `<div class="deck"><div class="mechanism"><i></i><div class="window" style="--pos:${percent}%"><b></b></div><i></i></div><div class="rainbow"></div></div>`
}
function celebrate(phone){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const tape=phone.classList.contains('tape')
 if(tape){
   phone.querySelectorAll('.mechanism i').forEach(el=>el.animate([{rotate:'0deg'},{rotate:'1080deg'}],{duration:1080,easing:'cubic-bezier(.19,.8,.42,1)'}))
   phone.querySelector('.crt img')?.animate([{translate:'0 -100%',filter:'grayscale(1)'},{translate:'0 8%',offset:.55},{translate:'0 0',filter:'none'}],{duration:470})
   const line=document.createElement('div')
   line.className='scan'
   phone.append(line)
   line.animate([{top:'10%'},{top:'86%'}],{duration:570,easing:'ease-out'}).onfinish=()=>line.remove()
 }else{
   const pup=phone.querySelector('.puppy')
   pup?.animate([{translate:'0 0'},{translate:'0 7px',scale:'1.06 .86',offset:.18},{translate:'0 -17px',rotate:'-11deg',offset:.5},{translate:'0 3px',rotate:'4deg',offset:.78},{translate:'0 0'}],{duration:780})
   phone.querySelectorAll('.ear').forEach((el,i)=>el.animate([{rotate:'0deg'},{rotate:(i?'-':'')+'48deg'},{rotate:'0deg'}],{duration:630,delay:140}))
   for(let j=0;j<20;j++){
     const bit=document.createElement('i')
     bit.className='confetti'
     bit.style.background=['#ff663b','#e6a3fe','#ffd554','#65987b'][j%4]
     phone.append(bit)
     const x=Math.sin(2.4*j)*175
     bit.animate([{translate:'0 0'},{translate:x+'px -'+(115+j%7*32)+'px',rotate:'180deg',offset:.45},{translate:x*1.35+'px 125px',rotate:'460deg',opacity:0}],{duration:850+j*18,delay:j*5,fill:'both'}).onfinish=()=>bit.remove()
   }
 }
}
