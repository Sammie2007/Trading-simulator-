WILD MARKET: server version (saves on a server, sells the N10,000,000 top-up)

WHY A SERVER: progress and purchases are checked and stored by a small Netlify Function, tied to each player's Vatar id.
Dragging only index.html onto Netlify Drop will NOT run the function. Deploy this folder from GitHub instead:

1. Create a free GitHub account and a new repository (e.g. wild-market).
2. Upload ALL of these into it, keeping the folders:
   index.html, _headers, package.json, netlify.toml, and netlify/functions/api.mjs
3. On netlify.com choose Add new site > Import from Git, pick the repository, and deploy (no build command needed).
4. Netlify > Site settings > Environment variables: add VATAR_SECRET = your vtr_test_ secret from the Vatar dashboard.
   (After Vatar approves the game, change it to your vtr_live_ secret and redeploy.)
5. In the Vatar dashboard, add a product:  id  balance_10m   name  N10,000,000 play balance   price  N100   (consumable).
6. Put your Netlify address as the Game URL, open your sandbox, play, tap Shop > Buy and choose Pay (test).
   The checklist boxes for purchase and delivered tick by themselves.
7. Add your icon, screenshots and description, then submit.

Notes: the market now moves about 10x slower. The news desk, backup and reset buttons are gone.
