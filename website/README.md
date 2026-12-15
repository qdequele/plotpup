# PlotPup website

Static HTML, CSS and JavaScript. Serve this directory as the site root with
`python3 -m http.server 8217 --bind 127.0.0.1 --directory website` from the repository root.
Open http://127.0.0.1:8217/ to test the demo, /support and /privacy.

The demo reads a small sample catalogue from catalog.js. Poster and episode images load
from TMDB. Inter and the animated Pup illustration are hosted locally. Demo state is temporary.

The site uses the existing Vercel clean URLs. Before public launch, verify the support mailbox and link the
App Store listing. Keep src/constants/site.ts and store.config.json aligned with the live host.
