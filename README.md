# Joshua Freeman · 3D Art Portfolio

A static portfolio site (HTML, CSS and JavaScript, no backend) with an interactive 3D viewer built on three.js. It runs on GitHub Pages for free.

Everything you'll normally change lives in **one file: `js/projects.js`**. Your models and images go in **`projects/<project-name>/`**.

```
index.html            the page shell (header, footer)
css/style.css         the look (colours, fonts, layout)
js/projects.js        YOUR CONTENT: name, links, bio, contact, every project
js/app.js             page logic (you shouldn't need to touch it)
js/viewer.js          the 3D viewer (you shouldn't need to touch it)
projects/             one folder per project: model.glb + images
vendor/three/         three.js library (MIT licence)
fonts/                Inter (SIL Open Font Licence)
CREDITS.md            where the placeholder models came from
```

---

## Add a new project (about 10 minutes)

### 1. Export the model from Blender

1. Select the objects you want in the model.
2. **File → Export → glTF 2.0 (.glb/.gltf)**.
3. In the export panel on the right:
   - **Format:** `glTF Binary (.glb)`
   - **Include → Limit to:** tick **Selected Objects**
   - **Transform:** leave **+Y Up** ticked
   - **Mesh:** tick **Apply Modifiers**
   - **Material → Images:** choose **WebP** (or JPEG) to keep the file small
   - Optional: **Compression** (Draco) makes heavy meshes much smaller. The site can read it.
4. Name the file `model.glb` and save.

Tips for a fast site: keep each `.glb` under about **10 MB** (under 5 MB is better on phones), and use 2K textures at most. Apply your scale (Ctrl+A → Scale) before exporting so the model sits right in the viewer.

> The wireframe button shows triangles, because `.glb` files store triangles. If you want studios to see your quad flow, add a wireframe render from Blender to the "process" images too.
>
> Under the 3D viewer there's a **View** row: Lit, Clay, Base color, Normal, Roughness, Metal, AO and a UV checker, shown on the model itself. Only the maps your `.glb` actually has get a button. A `.glb` doesn't store height maps, so a height map baked into your normal map shows under Normal.
>
> The **Breakdown** section on each project page is made for you: the site draws the model's UV layout and shows every texture map inside the `.glb` (base color, normal, roughness and metal, AO, emissive) with its resolution. You don't add any files for it. It only shows maps that are packed into the `.glb`, so export with textures included.

### 2. Make the project folder

Inside `projects/`, make a new folder with a short lowercase name, using dashes instead of spaces. Example: `projects/plasma-rifle/`

Put these in it:

| File | What it is | Size that looks best |
|---|---|---|
| `model.glb` | your model | under 10 MB |
| `cover.jpg` | picture on the home page cards (cropped to fit, so keep the model near the middle) | portrait, 1200 × 1500 |
| `render-1.jpg`, `render-2.jpg`, … | finished renders | 1920 × 1080 or bigger |
| `process-1.jpg`, … | blockout, Blender wireframe (quads), in-engine shots | any |

JPG, PNG and WebP all work. You can use any file names, as long as they match what you type in step 3.

### 3. Add one entry to `js/projects.js`

Open `js/projects.js`. Scroll to `export const projects = [`. Copy one whole block, from its `{` down to its `},`, and paste it where you want the project to appear in the list (higher = earlier on the page). Then change the values:

```js
  {
    id: "plasma-rifle",                 // short name, used in the link: yoursite/#plasma-rifle
    title: "Plasma Rifle",
    section: "work",                    // "work" = main 3D piece, "game" = game work (Roblox); both show on the Work page, game work after the rest
    featured: true,                     // true = shows as a card on the home page (the first one is the big card)
    category: "Hard-surface",
    year: "2027",
    folder: "projects/plasma-rifle/",   // the folder from step 2, ending with /
    model: "model.glb",
    cover: "cover.jpg",
    description: "Two or three sentences: what it is, what you were going for, one thing you're proud of.",
    tools: ["Blender", "Substance Painter"],
    polycount: "",                      // leave "" and the site counts triangles from the model
    textures: "2K PBR set",
    role: "Solo",                       // or e.g. "Props and lighting, team of 4"
    engine: "Unreal Engine 5",          // where it runs or was rendered
    time: "3 weeks",
    texel: "10.24 px/cm",               // texel density
    visits: "",                         // Roblox only, e.g. "120K visits"
    renders: ["render-1.jpg", "render-2.jpg"],
    process: [
      { file: "process-1.jpg", caption: "Blockout" },
      { file: "process-2.jpg", caption: "Wireframe" },
    ],
    link: { label: "", url: "" },       // e.g. { label: "Play on Roblox", url: "https://www.roblox.com/games/..." }
  },
```

Any of `textures`, `role`, `engine`, `time`, `texel` and `visits` that you leave as `""` are hidden. The placeholder projects say "e.g." in these, so replace or blank them.

Things that break the page if you get them wrong:

- Keep the **quotes** around text and the **comma** at the end of each line.
- Each `id` must be **different** from every other project.
- Don't use `work`, `games`, `about` or `contact` as an `id` (those are page names).
- File names must match exactly, including capitals: `Render-1.JPG` is not `render-1.jpg`.

To **remove** a project, delete its whole block and its folder. To **hide** one from the home grid but keep its page, set `featured: false`.

### 4. Change the big model on the home page

At the top of `js/projects.js`:

```js
  heroModel: "projects/plasma-rifle/model.glb",
  heroProject: "plasma-rifle",
```

`heroModel` is the file to show. `heroProject` is the `id` of the project the caption links to. The hero is shown smaller than the project viewer and spins on its own, so pick a piece with a strong silhouette.

### 5. Your name, links, bio and contact

Also at the top of `js/projects.js`:

- `name`: shown top left and in the footer
- `headline`: the big line on the home page; `intro` is the paragraph under it
- `badge`: the line with a green dot under your name at the top left (set it to `""` to hide it); `badgeShort` is the shorter version shown on phones
- `focus`: the "What I make" list on the About page
- `title`: used for search engines and browser tabs
- `artstation`: your ArtStation link (used in the header, footer and home page)
- `about.bio`: each `"..."` is one paragraph
- `about.skills`: the "Focus" list
- `about.contact`: replace the placeholder email and links; delete a line to hide it. A line with `url: ""` shows as plain text.
- `about.resume`: put your resume PDF in the site's main folder and type its name here, e.g. `"Joshua-Freeman-Resume.pdf"`. A "Download resume" button then shows on the About page.

### 6. Publish the change

**Easiest, on github.com (no tools to install):**

1. Open your repository on github.com.
2. To upload a project folder: go into `projects/`, click **Add file → Upload files**, and drag your whole new folder (e.g. `plasma-rifle`) onto the page. Click **Commit changes**.
3. To edit `js/projects.js`: open the file, click the **pencil** icon, paste your entry, then click **Commit changes**.
4. Wait about a minute. GitHub Pages rebuilds the site by itself. Refresh your site (on a phone, you may need to close and reopen the tab).

**With GitHub Desktop (if you prefer working in folders on your computer):** drop the files into the repo folder, write a short summary, click **Commit to main**, then **Push origin**.

If something looks broken after a change, the most common cause is a missing comma or quote in `js/projects.js`. GitHub keeps every version, so you can always open the file's **History** and go back.

---

## Add a drawing to the Sketchbook

1. Save the drawing as a JPG or PNG in the `sketchbook/` folder, e.g. `sketchbook/mech-concept.jpg`. Around 1600 px on the long side is plenty.
2. At the bottom of `js/projects.js`, under `sketchbook`, copy one line and change it:

```js
    { file: "mech-concept.jpg", title: "Mech concept", note: "Concept for Sentinel Helm", year: "2027" },
```

The first line in the list shows first. The five drawings there now are placeholders, so delete their lines and files once you have your own. Deleting every line hides the Sketchbook page and its menu link.

Only add drawings you'd be happy for a studio to see. A sketch you made before modeling a project also works well in that project's `process` images.

## Look at the site on your own computer (optional)

The site uses JavaScript modules, which browsers won't run straight from a double-clicked file. To preview locally, open a terminal in this folder and run:

```
python -m http.server 8000
```

then open `http://localhost:8000` in your browser. (Or just push to GitHub and check the live site.)

---

## Motion

Headlines slide in word by word, the hero glows drift, project cards open up one after another as you scroll to them and tilt toward the mouse, hovering a card lights it purple and sweeps a bar along its bottom, models turn in as they load, and a thin line under the header shows how far down the page you are. The home page model turns and moves closer as you scroll past it, and pages fade into each other when you click between them. All of it switches off for anyone whose device asks for reduced motion.

## Home page cards

The featured projects are laid out as a mix of big and small cards: the first one is the big card, and the rest fill rows of two or three so every row is full. Each card shows its number, its type and its title over the picture. To change which project is the big card, move its block to the top of `js/projects.js`. The home page shows the featured projects; the Work page shows all of them.

## Opening intro

The first time someone opens the home page in a visit, it plays as a 3D modelling viewport in the style of Blender that builds the home page itself: a plane is added, the panel is inset and extruded, the menu, title lines and buttons are duplicated in, and a sphere stands in for the main model, with the shortcut keys popping up as each step happens. Then the view snaps to top orthographic, switches to material preview and renders, and the real page appears exactly where the blocks were. The blocks are measured from the page as it loads, so they line up on any screen size and follow your own text when you change it. Clicking or pressing any key skips it. If a device can't show 3D, it goes straight to the site. It plays once per visit and never for visitors whose device asks for reduced motion. The intro's code is in `js/intro.js`. To replay it while you test, add `introReplay: true` to `site` and a button shows in the bottom corner; take that line out before you publish.

## Grain

A faint film grain sits over the whole site. Change `grain` in `js/projects.js` to `"fine"`, `"film"`, `"heavy"`, `"paper"` or `"off"`. To try them side by side, add `grainPicker: true` under it and a small switcher shows in the bottom corner; take that line out again before you publish.

## Page transitions

Change `transition` in `js/projects.js` to pick how pages change when you click around:

- `"fade"`: the page fades and lifts into place.
- `"pixel"`: the screen breaks into squares that pop in and away.
- `"glitch"`: the page tears into slices with a colour split.
- `"warp"`: a jump to lightspeed into the next page.
- `"level"`: a game loading screen with the page name, a loading bar and a tip.
- `"shutter"`: slanted panels slide across like a game menu.

To try them side by side, add `transitionPicker: true` under it and a switcher shows in the bottom corner; take that line out before you publish. All of them switch off for visitors whose device asks for reduced motion.

Two pages have their own entrance after the shutter. Opening the Work page builds it in a quick Blender-style viewport (`js/build.js`): grey planes are added for the heading, text and cards, then Material Preview turns the cards into their pictures and the real page fades in on top.

Opening the Sketchbook has its own entrance too: the page is sketched in pencil (title, text lines, a frame and quick shading for each drawing), then the real page fades in where the lines were. It lives in `js/draw.js` and measures the real page, so new drawings are picked up by themselves. Clicking skips either one, and both are off for reduced motion.

## Parallax

The home page layers drift at different speeds as you scroll, and project images slide inside their frames. It's all switched off for visitors whose device asks for reduced motion. To tune it, change the `data-px` (scroll) and `data-mouse` (mouse) numbers on the hero in `js/app.js`: bigger moves more, `0` turns it off.

## How it stays fast

- three.js and each model load only when a 3D viewer is about to scroll into view. Grid pages load images only.
- Images below the fold load lazily.
- The viewer stops drawing when it's off screen, when the tab is hidden, and when nothing is moving.
- On phones the viewer renders at a lower resolution, and the home-page model doesn't capture your finger, so the page still scrolls.

## Credits

The placeholder models and their licences are listed in `CREDITS.md`. Replace them with your own work before sharing the site with studios.
