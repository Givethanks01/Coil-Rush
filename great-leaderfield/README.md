# Great Leaderfield Schools website

`index.html` is the whole site in one file (script, font and photos inlined), so it can be opened directly or uploaded to any web host.

To change it, edit `src/` and rebuild:

    npm install
    npm run build

- `src/index.html` – words, phone numbers, address
- `src/style.css` – layout and colours
- `src/world.js` – the 3D islands (three.js)
- `src/main.js` – scrolling, class picker, registration form (opens the visitor's email app; nothing is stored)
- `src/emblem.svg` – the school crest, redrawn from the letterhead

Photos of pupils are deliberately not in this public repository. With `pupil.jpg`, `castle.jpg` and `friends.jpg` in `src/img/`, build the version that shows them with `node build.mjs --pupils with-pupils.html`.
