# Birthday Memory Scrapbook

A small React site built with Vite and Tailwind CSS. It is a static site with no backend and is ready for Netlify.

## Run it locally

```sh
npm install
npm run dev
```

## Add the birthday crew’s portraits and notes

1. Make a head cutout for each person with the photo background removed, then save it as a transparent PNG or WebP in `public/stickers/`. The site adds a white sticker edge and shadow. `public/stickers/julian-cutout.png` is the cutout used for Julian’s sample entry; the original JPEG is kept alongside it.
2. Put each person’s regular popup photo in `public/images/` and their voice note or chosen music in `public/audio/`.
3. Edit `src/memories.js`: change each person’s `name`, `popupTitle`, `popupSignoff`, `sticker`, `stickerAlt`, `photo`, `photoAlt`, `wish`, and optional `audio`. `popupTitle` controls the popup heading, and `popupSignoff` controls its closing line. Empty or omitted title, signoff, wish, and audio values are hidden. For example, set `photo` to `/images/julian-birthday.jpg`. Leave `photo` empty to show the sticker in the popup until you add the regular photo.
4. Edit `src/heroStickers.js` to replace or reorder the 16 heads around the birthday title. It is separate from popup memories so you can manage those pictures independently.
5. The first sample entry in `src/memories.js` is Julian; the remaining entries stand for her friends. Add or remove entries to match the group, keeping each `id` unique. Every person gets an individual face sticker, note, separate popup photo, and optional audio.
6. Change the birthday heading in `src/App.jsx` and the browser tab title in `index.html` if you want to personalize them.

To add another memory, add another object to the `memories` list. Keep each `id` unique.

## Netlify

Netlify reads the build settings from `netlify.toml`: command `npm run build`, publish directory `dist`. Connect this project to Netlify and deploy it as a Vite site.
