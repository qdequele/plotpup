const phones=[...document.querySelectorAll('section')]
const ids=catalog.map((_,i)=>i), tv=ids.filter(i=>catalog[i].episodes), films=ids.filter(i=>!catalog[i].episodes)
const tabs=['Shows','Movies','Discover','Profile']
const pad=n=>String(n).padStart(2,'0')
const duration=n=>n>=60?Math.floor(n/60)+'h '+n%60+'m':n+' min'
const button=(act,content,cls='',label='')=>`<button data-act="${act}" class="${cls}" ${label?'aria-label="'+label+'"':''}>${content}</button>`
const image=(i,kind='poster',path=null)=>`<img class="${kind}" src="https://image.tmdb.org/t/p/${kind==='poster'?'w342':'w780'}${path||catalog[i][kind]}" alt="${catalog[i].title}" decoding="async">`
const title=(text,link='')=>`<div class="line heading"><h3>${text}</h3>${link}</div>`
const pills=(list,key)=>`<div class="pills">${list.map((x,j)=>button(key+':'+j,x,state[key]===j?'on':'')).join('')}</div>`
let state, undo, timer, pageMessage=''
function reset(){
 state={tab:0,shows:0,movies:0,detail:null,query:'',following:[0,1,2,3,5,6],watch:[9,10,11,12,13,14],seen:[15,16,17,18],loved:[0,1,5,10,15,16],rating:{15:5,16:4,17:5},progress:tv.map((i)=>catalog[i].episodes.map((_,j)=>j<[3,6,2,3,0,4,5,0,0][i]))}
 render()
}
const next=i=>state.progress[i].indexOf(false)
const count=i=>state.progress[i].filter(Boolean).length
const percent=i=>Math.round(count(i)/state.progress[i].length*100)
const code=(i,e=next(i))=>'S'+pad(catalog[i].s)+' E'+pad(e+1)
const bar=i=>`<div class="progress"><b style="width:${percent(i)}%"></b></div>`
const poster=(i,caption=true)=>button('open:'+i,`<div class="sleeve">${image(i)}${state.rating[i]?'<em>★ '+state.rating[i]+'</em>':''}</div>${caption?'<strong>'+catalog[i].title+'</strong>':''}${catalog[i].episodes&&state.following.includes(i)?bar(i):''}`,'tile',catalog[i].title)
const grid=list=>list.length?'<div class="grid">'+list.map(i=>poster(i)).join('')+'</div>':'<p class="empty">Nothing here yet.</p>'
const rail=list=>'<div class="rail">'+list.map(i=>poster(i,false)).join('')+'</div>'
function row(i,tape){
 const t=catalog[i],e=next(i)
 return `<div class="row">${button('open:'+i,image(i)+'<div><h4>'+t.title+'</h4><small>'+code(i)+' · '+t.episodes[e][1]+' min</small>'+bar(i)+'</div>','rowlink')}${button('episode:'+i+':'+e,icon('check'),'tick','Mark '+t.title+' watched')}</div>`
}
function shows(tape){
 const menu=pills(['Watch next','Upcoming','My shows'],'shows')
 if(state.shows===2)return menu+grid(state.following)
 if(state.shows===1)return menu+['Today','Tomorrow','Friday','Sunday'].map((day,j)=>{
  const i=[1,2,3,5][j]
  return title(day)+button('open:'+i,image(i)+'<div><h4>'+catalog[i].title+'</h4><small>'+code(i,catalog[i].episodes.length)+' · '+[8,9,7,9][j]+' PM</small></div>'+icon('more'),'rowlink schedule')
 }).join('')+'<p class="empty">Sample release calendar</p>'
 const [i,...rest]=state.following.filter(j=>next(j)!==-1)
 if(i===undefined)return menu+title('All caught up!')+button('tab:2','Find a show','primary')
 const t=catalog[i],e=next(i),[episode,minutes,still]=t.episodes[e]
 const frame=button('open:'+i,image(i,'art',still||t.art)+'<small>'+(tape?'▶ PLAY  /  ':'')+code(i)+'</small>','crt',t.title)
 const details=button('open:'+i,'<h2>'+t.title+'</h2><p>'+episode+' · '+minutes+' min</p>','description')
 const mark=button('episode:'+i+':'+e,tape?'<i></i> REC &nbsp; / &nbsp; LOG EPISODE':icon('check')+' Mark as watched','primary')
 const feature=tape?`<div class="vhs">${frame}${details}${deck(percent(i))}</div>${mark}`:
 `<div class="greeting"><h2>Hey, Quentin!</h2><p>Ready for one more?</p>${button('pet',puppy,'pet','Pet the puppy')}</div><div class="feature">${frame}${details}${mark}</div>`
 return menu+feature+title(tape?'On the shelf':'On your couch','<small>'+rest.length+' shows</small>')+rest.map(j=>row(j,tape)).join('')
}
function movies(tape){
 const list=state.movies?state.seen:state.watch
 const total=list.reduce((sum,i)=>sum+catalog[i].minutes,0)
 const pick=state.movies||!list.length?'':button('pick',tape?'<i></i> SHUFFLE TAPES':icon('paw')+' Let Pup pick tonight','primary pick')
 return pills(['Watchlist','Watched'],'movies')+grid(list)+(list.length?title(list.length+' films','<small>'+duration(total)+'</small>'):'')+pick
}
let shuffleTimer
function shuffle(){
 const size=state.watch.length
 const chosen=Math.floor(Math.random()*size)
 const finish=()=>act('open:'+state.watch[chosen],phones[0])
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return finish()
 let step=0
 const roll=()=>{
  const current=(chosen+step)%size
  phones.forEach(p=>{
   p.querySelectorAll('.tile').forEach((tile,j)=>tile.classList.toggle('winner',current===j))
  })
  if(step++<size*2)shuffleTimer=setTimeout(roll,50+95*Math.pow(step/(2*size),4))
  else shuffleTimer=setTimeout(finish,420)
 }
 roll()
}
function discover(tape){
 return `<label class="search">${icon('Discover')}<input type="search" placeholder="Search movies & shows" aria-label="Search movies and shows"></label><div class="results">${searchResults(tape)}</div>`
}
function searchResults(tape){
 if(state.query)return grid(ids.filter(i=>catalog[i].title.toLowerCase().includes(state.query.toLowerCase().trim())))
 return title(tape?'Staff picks':'Pup’s pick')+button('open:19',image(19,'art')+'<h2>Perfect Days</h2>','spot')+title('Trending shows')+rail([2,4,8,7,0,5,3,6,1])+title('Movie night')+rail([11,12,13,9,14,10,20,19,16,17,15,18])
}
function profile(tape){
 const watched=state.progress.flatMap((list,i)=>list.map((x,j)=>x?catalog[i].episodes[j][1]:0)).filter(Boolean)
 const total=watched.reduce((a,b)=>a+b,0)+state.seen.reduce((a,i)=>a+catalog[i].minutes,0)
 const stats=`<div class="stats"><div><h2>${watched.length}</h2>Episodes</div><div><h2>${state.seen.length}</h2>Movies</div><div><h2>${state.loved.length}</h2>Favourites</div></div>`
 return `<div class="profile">${tape?'<small>PERSONAL VIDEO ARCHIVE · 001</small>':button('pet',puppy,'pet','Pet the puppy')}<h2>Quentin</h2><p>@quentin</p>${tape?deck(54):''}</div>${stats}<div class="time"><small>Total watch time</small><h2>${duration(total)}</h2></div>${title('Favourite shows')}${rail(state.loved.filter(i=>tv.includes(i)))}${title('Favourite movies')}${rail(state.loved.filter(i=>films.includes(i)))}`
}
function detail(i,tape){
 const t=catalog[i], show=!!t.episodes, seen=state.seen.includes(i), following=state.following.includes(i),saved=state.watch.includes(i)
 const fav=button('love:'+i,icon('heart'),'fav '+(state.loved.includes(i)?'liked':''),'Toggle favourite')
 const heading=`<div class="backdrop">${image(i,'art')}${button('back',icon('back'),'back','Back')}${fav}</div>
 <div class="summary">${image(i)}<div><h2>${t.title}</h2><p>${t.year} · ${show?'Season '+t.s:duration(t.minutes)}</p><p>${t.genre}</p></div></div>`
 const stars=`<div class="rating"><small>Your rating</small><div>${[1,2,3,4,5].map(n=>button('rate:'+i+':'+n,icon('star'),(state.rating[i]||0)>=n?'lit':'',n+' stars')).join('')}</div></div>`
 if(!show)return heading+button('movie:'+i,icon('check')+(seen?' Watched · Undo':tape?' REC / LOG MOVIE':' Mark as watched'),'primary')+(seen?stars:button('save:'+i,icon(saved?'check':'plus')+(saved?' In watchlist':' Add to watchlist'),'secondary'))+title('More to explore')+rail(films.filter(j=>j!==i).slice(0,6))
 return heading+button('follow:'+i,icon(following?'check':'plus')+(following?' Following':' Follow series'),'secondary')+stars+title('Season '+t.s,'<small>'+count(i)+' / '+t.episodes.length+' seen</small>')+bar(i)+t.episodes.map(([name,time,path],e)=>button('episode:'+i+':'+e,image(i,'art',path||t.art)+'<div><small>EP '+pad(e+1)+' · '+time+' min</small><h4>'+name+'</h4></div><span class="tick '+(state.progress[i][e]?'done':'')+'">'+icon('check')+'</span>','episode')).join('')
}
function screen(tape){
 const brand=tape?'<span class="stripes"></span>TapeBop':icon('paw')+'PlotPup'
 const nav=tabs.map((x,i)=>button('tab:'+i,icon(x)+x,state.tab===i?'active':'')).join('')
 const top='<div class="brand">'+brand+'<small>'+(state.tab?tabs[state.tab]:tape?'VHS · SP':'')+'</small></div>'
 const content=state.detail!==null?detail(state.detail,tape):top+[
  ()=>shows(tape),()=>movies(tape),()=>discover(tape),()=>profile(tape)
 ][state.tab]()
 return '<div class="scroll"><article>'+content+'</article></div><nav>'+nav+'</nav>'
}
let offset=0
function render(keep=false,motion=''){
 clearTimeout(timer)
 clearTimeout(shuffleTimer)
 if(!keep&&motion!=='open')offset=0
 phones.forEach((phone,i)=>{
  const y=keep?phone.querySelector('.scroll').scrollTop:0
  phone.innerHTML=screen(i===1)
  const scroll=phone.querySelector('.scroll')
  scroll.scrollTop=y
  const input=phone.querySelector('input')
  if(input)input.value=state.query
  if(pageMessage){
   const toast=document.createElement('div')
   toast.className='toast'
   toast.setAttribute('role','status')
   toast.textContent=pageMessage
   toast.insertAdjacentHTML('beforeend',button('undo','Undo'))
   phone.append(toast)
  }
  if(motion==='celebrate')celebrate(phone)
  else if(motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const slide=motion==='open'?'45px 0':motion==='back'?'-30px 0':'0 16px'
   scroll.querySelector('article').animate([{opacity:0,translate:slide},{opacity:1,translate:'0 0'}],{duration:320,easing:'cubic-bezier(.16,1,.3,1)'})
  }
 })
 if(pageMessage)timer=setTimeout(()=>{pageMessage='';document.querySelectorAll('.toast').forEach(x=>x.remove())},4100)
}
const toggle=(array,i)=>array.includes(i)?array.splice(array.indexOf(i),1):array.unshift(i)
function act(action,phone){
 const [kind,a,b]=action.split(':'),i=Number(a),e=Number(b)
 if(kind==='pick'){clearTimeout(shuffleTimer);shuffle();return}
 if(kind==='pet'){celebrate(phone);return}
 pageMessage=''
 if(kind==='undo'){state=undo;render(true);return}
 if(kind==='open'){
  offset=phone.querySelector('.scroll').scrollTop
  state.detail=i
  render(false,'open');return
 }
 if(kind==='back'){
  state.detail=null
  const restore=offset
  render(false,'back')
  phones.forEach(p=>p.querySelector('.scroll').scrollTop=restore)
  return
 }
 if(['tab','shows','movies'].includes(kind)){
  state.detail=null
  state[kind]=i
  if(kind==='tab')state.query=''
  render(false,'switch');return
 }
 undo=structuredClone(state)
 let happy=false
 if(kind==='episode'){
  const list=state.progress[i]
  list[e]=!list[e]
  happy=list[e]
  if(happy&&!state.following.includes(i))state.following.push(i)
  pageMessage=code(i,e)+(happy?' watched':' unmarked')
 }
 if(kind==='movie'){
  toggle(state.seen,i)
  happy=state.seen.includes(i)
  if(happy)state.watch=state.watch.filter(x=>x!==i)
  else{state.watch.unshift(i);delete state.rating[i]}
  pageMessage=happy?'Movie logged':'Back in watchlist'
 }
 if(kind==='save')toggle(state.watch,i)
 if(kind==='follow')toggle(state.following,i)
 if(kind==='love')toggle(state.loved,i)
 if(kind==='rate')state.rating[i]=state.rating[i]===e?0:e
 render(true,happy?'celebrate':'')
 if(['love','rate'].includes(kind)&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  phones.forEach(p=>p.querySelector('[data-act="'+action+'"]').animate([{scale:1},{scale:1.45,rotate:'-12deg'},{scale:1}],{duration:370}))
 }
}
phones.forEach(phone=>{
 phone.addEventListener('click',event=>{
  const action=event.target.closest('button')?.dataset.act
  if(action)act(action,phone)
 })
 phone.addEventListener('input',event=>{
  state.query=event.target.value
  phones.forEach((p,i)=>{
   p.querySelector('input').value=state.query
   p.querySelector('.results').innerHTML=searchResults(i===1)
  })
 })
})
function layout(){
 const mode=location.hash.slice(1)
 const chosen=['pup','tape'].includes(mode)?mode:innerWidth>=810?'both':'pup'
 document.body.dataset.mode=chosen
 document.querySelectorAll('[data-mode]').forEach(x=>{if(x.tagName==='BUTTON')x.setAttribute('aria-pressed',x.dataset.mode===chosen)})
 const zoom=Math.min(1,(innerWidth-16)/386,Math.max(.74,(innerHeight-90)/797))
 document.documentElement.style.setProperty('--zoom',zoom)
}
document.querySelectorAll('#modes button').forEach(x=>x.onclick=()=>{location.hash=x.dataset.mode})
document.getElementById('reset').onclick=()=>{pageMessage='';reset()}
window.onresize=window.onhashchange=layout
layout()
reset()
