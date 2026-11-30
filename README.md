# Birthday Memory Scrapbook

A small React site built with Vite and Tailwind CSS. It is a static site with no backend and is ready for Netlify.

## Run it locally

```sh
npm install
npm run dev
```

## Add your own memories

1. Put each photo in `public/images/` (JPG, PNG, or WebP work well). Sticker-style portraits can be transparent PNG or WebP; regular photos are cropped to fit.
2. Put voice notes or music in `public/audio/`.
3. Edit `src/memories.js`: replace each `image`, `alt`, `title`, and `wish`. Set `audio` to a path such as `/audio/coffee-date.m4a`. Leave it as an empty string to keep the audio button disabled.
4. Change the page heading in `src/App.jsx` and the browser tab title in `index.html`.

To add another memory, add another object to the `memories` list. Keep each `id` unique.

## Netlify

Netlify reads the build settings from `netlify.toml`: command `npm run build`, publish directory `dist`. Connect this project to Netlify and deploy it as a Vite site.
