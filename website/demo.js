const copy = {
  Shows: {"en": "Shows", "fr": "Séries", "es": "Series", "de": "Serien", "it": "Serie"},
  Movies: {"en": "Movies", "fr": "Films", "es": "Películas", "de": "Filme", "it": "Film"},
  Discover: {"en": "Discover", "fr": "Explorer", "es": "Explorar", "de": "Entdecken", "it": "Esplora"},
  Profile: {"en": "Profile", "fr": "Profil", "es": "Perfil", "de": "Profil", "it": "Profilo"},
  caught: {"en": "All caught up!", "fr": "Tout est à jour !", "es": "¡Todo al día!", "de": "Alles gesehen!", "it": "Sei in pari!"},
  restart: {"en": "Start again", "fr": "Recommencer", "es": "Volver a empezar", "de": "Neu starten", "it": "Ricomincia"},
  hey: {"en": "Hey, Alex!", "fr": "Salut Alex !", "es": "¡Hola, Alex!", "de": "Hallo Alex!", "it": "Ciao Alex!"},
  more: {"en": "Ready for one more?", "fr": "Encore un épisode ?", "es": "¿Otro episodio?", "de": "Noch eine Folge?", "it": "Un altro episodio?"},
  pet: {"en": "Pet Pup", "fr": "Caresser Pup", "es": "Acariciar a Pup", "de": "Pup streicheln", "it": "Accarezza Pup"},
  watched: {"en": "Mark as watched", "fr": "Marquer comme vu", "es": "Marcar como visto", "de": "Als gesehen markieren", "it": "Segna come visto"},
  couch: {"en": "On your couch", "fr": "Tes autres séries", "es": "Tus otras series", "de": "Weitere Serien", "it": "Le altre serie"},
  list: {"en": "My watchlist", "fr": "Ma liste", "es": "Mi lista", "de": "Meine Merkliste", "it": "La mia lista"},
  pick: {"en": "Let Pup pick tonight", "fr": "Laisser Pup choisir", "es": "Que elija Pup", "de": "Pup entscheiden lassen", "it": "Lascia scegliere a Pup"},
  again: {"en": "Pick another movie", "fr": "Choisir un autre film", "es": "Elegir otra película", "de": "Anderen Film wählen", "it": "Scegli un altro film"},
  choice: {"en": "Pup’s pick", "fr": "Le choix de Pup", "es": "La elección de Pup", "de": "Pups Wahl", "it": "La scelta di Pup"},
  search: {"en": "Search shows and movies", "fr": "Chercher un film ou une série", "es": "Buscar series y películas", "de": "Serien und Filme suchen", "it": "Cerca serie e film"},
  searchLabel: {"en": "Search demo titles", "fr": "Chercher dans la démo", "es": "Buscar en la demo", "de": "Demo durchsuchen", "it": "Cerca nella demo"},
  episodes: {"en": "Episodes", "fr": "Épisodes", "es": "Episodios", "de": "Folgen", "it": "Episodi"},
  duration: {"en": "Watched", "fr": "Visionnage", "es": "Tiempo", "de": "Sehzeit", "it": "Visione"},
  series: {"en": "Favourite shows", "fr": "Séries préférées", "es": "Series favoritas", "de": "Lieblingsserien", "it": "Serie preferite"},
  films: {"en": "Favourite movies", "fr": "Films préférés", "es": "Películas favoritas", "de": "Lieblingsfilme", "it": "Film preferiti"},
  pats: {"en": "♥ Thanks for the pats!", "fr": "♥ Merci pour les câlins !", "es": "♥ ¡Gracias por los mimos!", "de": "♥ Danke fürs Streicheln!", "it": "♥ Grazie per le coccole!"},
  empty: {"en": "No matches in this demo.", "fr": "Aucun résultat dans cette démo.", "es": "Sin resultados en esta demo.", "de": "Keine Treffer in dieser Demo.", "it": "Nessun risultato in questa demo."},
  hint: {"en": "Tap “Mark as watched” to try it", "fr": "Appuie sur « Marquer comme vu »", "es": "Pulsa «Marcar como visto»", "de": "Tippe auf „Als gesehen markieren“", "it": "Tocca “Segna come visto”"}
}
const t = key => copy[key][document.documentElement.lang] ?? copy[key].en
const icons = {
  Shows:'M4 6h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 2-2M8 2l4 4 4-4M7 16h10',
  Movies:'M3 9h18v10q0 2-2 2H5q-2 0-2-2ZM3 9L2 5l18-3 1 4ZM7 4l4 4m3-5 4 4',
  Discover:'M20 11a9 9 0 1 1-18 0 9 9 0 1 1 18 0M18 18l4 4',
  Profile:'M17 7a5 5 0 1 1-10 0 5 5 0 1 1 10 0M3 21a9 7 0 0 1 18 0Z',
}
function icon(name){
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[name]}"/></svg>`
}
const $ = selector => document.querySelector(selector)
const screenBody = $('#screen')
const phone = $('.phone')
const pad = n => String(n).padStart(2,'0')
const poster = item => `<img alt="${item.title}" src="https://image.tmdb.org/t/p/w185${item.poster}">`
const code = t => 'S'+pad(t.season)+' E'+pad(t.start+t.pos+1)
const grid = list => '<div class="grid">'+list.map(poster).join('')+'</div>'
let tab = 'Shows', current = 0, count = 0, minutes = 0, pick = -1, timer
shows.forEach(t=>t.pos=0)

function tracking(){
  const show = shows[current]
  const queue = shows.filter(t=>t.pos<t.episodes.length)
  if(!queue.length)return `<img class="avatar" src="/pup.png" alt=""><h3>${t('caught')}</h3><button class="action" data-reset>${t('restart')}</button>`
  const [name,time,path] = show.episodes[show.pos]
  return `<div class="hello"><div><h3>${t('hey')}</h3>${t('more')}</div><button aria-label="${t('pet')}" data-pet><img src="/pup.png" alt=""></button></div>
    <div class="episode">
      <div class="still"><img src="https://image.tmdb.org/t/p/w780${path}" alt=""><b>${code(show)}</b></div>
      <h3>${show.title}</h3><div class="caption">${name} · ${time} min</div>
      <button class="action" data-watch>✓ &nbsp; ${t('watched')}</button>
    </div>
    ${queue.length>1?`<h4>${t('couch')}</h4>`:''}
    ${queue.filter(t=>t!==show).map(t=>`<button class="row" data-show="${shows.indexOf(t)}">${poster(t)}<span><b>${t.title}</b>${code(t)} · ${t.episodes[t.pos][1]} min<progress value="${t.start+t.pos}" max="${t.total}"></progress></span>›</button>`).join('')}`
}
function render(){
  const tabs = Object.keys(icons)
  $('.tabs').innerHTML=tabs.map(x=>`<button data-tab="${x}" aria-pressed="${tab===x}">${icon(x)}${t(x)}</button>`).join('')
  let view
  if(tab==='Shows')view=tracking()
  if(tab==='Movies')view=`<h3>${t('list')}</h3><button class="action" data-pick>`+(pick<0?t('pick'):t('again'))+'</button>'+
    (pick<0?'':`<div class="choice">${poster(movies[pick])}<div><small>${t('choice')}</small><h4>${movies[pick].title}</h4>${movies[pick].minutes} min</div></div>`)+grid(movies)
  if(tab==='Discover')view=`<h3>${t('Discover')}</h3><input type="search" placeholder="${t('search')}" aria-label="${t('searchLabel')}"><div id="results">`+grid([...shows,...movies])+'</div>'
  if(tab==='Profile')view=`<div class="profile"><img class="avatar" src="/pup.png" alt=""><h3>Alex</h3>@alex</div><div class="stats"><div><h3>${23+count}</h3>${t('episodes')}</div><div><h3>4</h3>${t('Movies')}</div><div><h3>${27+Math.floor(minutes/60)}h</h3>${t('duration')}</div></div><h4>${t('series')}</h4>${grid(shows.slice(0,3))}<h4>${t('films')}</h4>${grid(movies.slice(1,4))}`
  screenBody.innerHTML='<div class="brand"><span class="mark"></span>PlotPup</div>'+view
  screenBody.scrollTop=0
}
function notice(text){
  clearTimeout(timer)
  $('.notice').textContent=text
  timer=setTimeout(()=>$('.notice').textContent='',1700)
}
function jump(){
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    $('[data-pet]')?.animate([{translate:'0 0'},{translate:'0 -14px',rotate:'-11deg'},{translate:'0 0'}],{duration:500})
}
function openDemo(name){
  tab=name
  render()
  phone.scrollIntoView({block:'center'})
  const control=screenBody.querySelector('.action,input') || $('.tabs [aria-pressed=true]')
  control.focus({preventScroll:true})
}
phone.addEventListener('click',event=>{
  const button=event.target.closest('button')
  if(!button)return
  const d=button.dataset
  if('pet' in d){jump();notice(t('pats'));return}
  if('tab' in d)tab=d.tab
  if('show' in d)current=Number(d.show)
  if('watch' in d){
    const show=shows[current]
    minutes+=show.episodes[show.pos++][1]
    count++
    if(show.pos===show.episodes.length)current=shows.findIndex(t=>t.pos<t.episodes.length)
  }
  if('pick' in d)pick=(pick+1+Math.floor(Math.random()*(movies.length-(pick<0?0:1))))%movies.length
  if('reset' in d){shows.forEach(t=>t.pos=0);current=count=minutes=0}
  render()
  if('watch' in d)jump()
  if(event.detail===0){
    const target='tab' in d ? $('.tabs [aria-pressed=true]') : screenBody.querySelector('.action')
    target?.focus({preventScroll:true})
  }
})
screenBody.addEventListener('input',e=>{
  const results=[...shows,...movies].filter(t=>t.title.toLowerCase().includes(e.target.value.trim().toLowerCase()))
  $('#results').innerHTML=results.length?grid(results):t('empty')
})
document.querySelectorAll('[data-icon]').forEach(x=>x.innerHTML=icon(x.dataset.icon))
document.querySelectorAll('[data-feature]').forEach(x=>x.onclick=()=>openDemo(x.dataset.feature))
$('#try').onclick=e=>{e.preventDefault();openDemo('Shows');notice(t('hint'))}
$('.release').onclick=()=>$('#release').open=true
if(location.hash==='#release')$('#release').open=true
render()
