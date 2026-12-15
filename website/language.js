(() => {
  const available = ['en','fr','es','de','it']
  const explicit = location.pathname.split('/')[1]
  const lang = document.documentElement.lang
  const requested = new URLSearchParams(location.search).get('lang')
  const remember = value => {
    try { localStorage.setItem('plotpup-language', value) } catch { /* Storage is optional. */ }
  }
  if (requested === lang) {
    remember(lang)
  } else if (lang === 'en' && !available.includes(explicit)) {
    let saved
    try { saved = localStorage.getItem('plotpup-language') } catch { /* Use browser settings. */ }
    const preferred = [saved, ...(navigator.languages || [navigator.language])]
      .filter(Boolean).map(tag => tag.toLowerCase().split('-')[0]).find(code => available.includes(code))
    if (preferred && preferred !== 'en') {
      location.replace('/'+preferred+location.pathname+location.search+location.hash)
      return
    }
  }
  document.addEventListener('DOMContentLoaded', () => {
    const menu = document.querySelector('.languages')
    menu.querySelectorAll('a').forEach(link => {
      link.hash = location.hash
      link.addEventListener('click', () => remember(link.hreflang))
    })
    document.addEventListener('click', event => {
      if (!menu.contains(event.target)) menu.open = false
    })
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu.open) {
        menu.open = false
        menu.querySelector('summary').focus()
      }
    })
  })
})()
