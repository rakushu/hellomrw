# hellomrw.com on Netlify

Static site (no build step) plus two small functions for the Instagram Journal.

```
netlify.toml                         publish "public", functions in netlify/functions
package.json                         one dependency: @netlify/blobs (token storage)
public/                              the website
  index.html, css/site.css, js/site.js, js/anime.umd.min.js
  img/  (WebP; *-960.webp = phone sizes)   media/ (hero.mp4 goes here)
  _headers  _redirects  favicon.svg
netlify/functions/instagram.mjs          GET /api/instagram → 6 latest posts (cached 1 h on the CDN)
netlify/functions/instagram-refresh.mjs  daily job; renews the token weekly, stores it in Netlify Blobs
```

## Deploy
1. Push this folder to a GitHub repository.
2. Netlify → Add new project → Import from Git → pick the repo.
   netlify.toml already sets everything: leave build command empty.
3. Domain management → add hellomrw.com and www.hellomrw.com.
   Keep book.hellomrw.com pointing at your booking system.

Drag-and-drop deploys publish the static site only (no functions); use Git or `npx netlify deploy`.

## Instagram Journal
1. @_misterw_ must be a Professional (Business or Creator) account.
2. Meta for Developers → your app → Instagram → API setup with Instagram business login →
   add @_misterw_ and generate a token (long-lived, 60 days, permission instagram_business_basic).
3. Test it:
   curl "https://graph.instagram.com/me/media?fields=id,caption,media_url,permalink&limit=6&access_token=YOUR_TOKEN"
4. Netlify → Site configuration → Environment variables → add IG_TOKEN (mark it secret).
5. Trigger a new deploy, then open https://hellomrw.com/api/instagram.

From then on the daily job renews the token weekly and saves it in Netlify Blobs
(store "instagram", key "token"); nothing else to maintain.

If you ever paste a brand-new IG_TOKEN, also delete the "token" entry in
Netlify → Blobs → instagram, so the functions stop using the old stored one.

Local testing: copy .env.example to .env, run `npx netlify dev`, open
http://localhost:8888/api/instagram (the CDN cache is not emulated locally).

## Everyday edits
- Text: index.html (English text; Spanish in data-es attributes).
- Locations: js/site.js → ZONE_NOTES (descriptions) and TOP / REST (cards).
- Header video: add public/media/hero.mp4, then set HERO mode to 'video' in js/site.js.
- Colours and fonts: :root at the top of css/site.css.
