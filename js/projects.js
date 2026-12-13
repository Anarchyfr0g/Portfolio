/* ==========================================================================
   YOUR SITE'S CONTENT
   This is the only file you need to edit to change text, links and projects.
   See README.md ("Add a new project") for the step-by-step guide.

   Rules of thumb:
   - Text goes between "quotes". Keep the comma after each line.
   - File names are relative to the project's folder.
   - Lines that start with // are notes for you. The site ignores them.
   ========================================================================== */

export const site = {
  name: "Joshua Freeman",
  title: "3D Artist · Hard-surface, environments and game art",

  // The big line on the home page.
  headline: "Hard-surface and environment art for games",
  // The line under your name at the top left (with a green dot). Set badge to "" to hide it.
  // badgeShort is the shorter version shown on phones.
  badge: "Open to studio roles and freelance",
  badgeShort: "Open to work",
  // "What I make" on the About page. Add or remove as you like.
  focus: ["Hard-surface", "Environments", "Level design", "Game art", "Roblox", "Blender"],

  intro: "I model hard-surface assets in Blender, build environments and levels, and make game art for Roblox projects.",

  // Your ArtStation profile. Shown in the header and footer.
  artstation: "https://www.artstation.com/",

  // The big 3D model on the home page. Point it at any project's .glb file.
  heroModel: "projects/sentinel-helm/model.glb",
  // Which project the hero links to (the "id" of a project below).
  heroProject: "sentinel-helm",

  // A faint film grain over the whole site: "off", "fine", "film", "heavy" or "paper".
  grain: "film",
  // How pages change when you click around: "fade", "pixel", "glitch", "warp", "level" or "shutter".
  transition: "shutter",

  about: {
    bio: [
      "I'm Joshua Freeman, a 3D artist. I came to 3D through game development and art school, and I treat games as art: every prop and every space should feel made by hand and made on purpose.",
      "My focus is hard-surface modeling in Blender, environment and level design, and game-ready art for Roblox projects. I care about clean topology, readable silhouettes and assets that hold up in an engine, not only in a render.",
      "3D modeling is still my main craft. Right now I'm a beginner at drawing and studying it on the side: perspective, form and value studies that make my modeling stronger. You can follow my practice on the Sketchbook page.",
    ],
    skills: [
      "Hard-surface modeling",
      "Environment and level design",
      "Game-ready topology and UVs",
      "Roblox game art",
      "Blender",
      "Texturing and look development",
      "Drawing (beginner, currently studying)",
    ],
    // Contact details. Replace the placeholders, or delete a line you don't want shown.
    contact: [
      { label: "Email", value: "your.email@example.com", url: "mailto:your.email@example.com" },
      { label: "ArtStation", value: "artstation.com/your-name", url: "https://www.artstation.com/" },
      { label: "LinkedIn", value: "linkedin.com/in/your-name", url: "https://www.linkedin.com/" },
      { label: "Discord", value: "your-handle", url: "" },
    ],
    // A PDF of your resume, saved in the site's main folder. Leave "" to hide the button.
    resume: "",
    available: "Open to studio roles, tech art roles, freelance and commissions.",
  },
};

/* --------------------------------------------------------------------------
   PROJECTS
   Each { ... } block is one project. To add one, copy a whole block
   (from { to },) and paste it where you want it in the list.

   id        short name for the link, lowercase-with-dashes, must be unique
   section   "work" = main portfolio, "game" = Game Work (Roblox) page
   featured  true = shows in the grid on the home page
   folder    the project's folder inside "projects/", ending with /
   model     your .glb file in that folder
   cover     the thumbnail image for the grid (portrait 4:5 looks best)
   renders   finished images, shown large
   process   breakdown / WIP images. Use "file.jpg" or
             { file: "file.jpg", caption: "Blockout" }
   polycount leave "" to count triangles automatically from the model
   role      solo or team, and what you did, e.g. "Solo" or "Props and lighting, team of 4"
   engine    where it runs or was rendered, e.g. "Unreal Engine 5" or "Roblox Studio"
   time      how long it took, e.g. "3 weeks"
   texel     texel density, e.g. "10.24 px/cm"
   visits    Roblox only: visits or players, e.g. "120K visits"
             Any of these left as "" are hidden on the site.
   link      optional button, e.g. to your Roblox game. Leave url "" to hide
   -------------------------------------------------------------------------- */

export const projects = [
  {
    id: "sentinel-helm",
    title: "Sentinel Helm",
    section: "work",
    featured: true,
    category: "Hard-surface",
    year: "2026",
    folder: "projects/sentinel-helm/",
    model: "model.glb",
    cover: "cover.jpg",
    description:
      "Placeholder model: SciFi Helmet by Michael Pavlovich (CC0). Replace this with 2 or 3 sentences about your piece: what it is, what you were going for, and one thing you're proud of.",
    tools: ["Blender", "Substance Painter"],
    polycount: "",
    textures: "2K PBR set",
    role: "e.g. Solo",
    engine: "e.g. Unreal Engine 5",
    time: "e.g. 2 weeks",
    texel: "e.g. 10.24 px/cm",
    renders: ["render-1.jpg", "render-2.jpg"],
    process: [
      { file: "process-1.jpg", caption: "Wireframe" },
      { file: "process-2.jpg", caption: "Process" },
    ],
    link: { label: "", url: "" },
  },
  {
    id: "ruined-shrine",
    title: "Ruined Shrine",
    section: "work",
    featured: true,
    category: "Environment",
    year: "2026",
    folder: "projects/ruined-shrine/",
    model: "model.glb",
    cover: "cover.jpg",
    description:
      "Placeholder scene: a simple low-poly diorama made for this template (CC0). Replace this with a few sentences about your environment: the mood, the layout, and how a player moves through it.",
    tools: ["Blender"],
    polycount: "",
    textures: "Flat colour",
    role: "e.g. Solo",
    engine: "e.g. Unreal Engine 5",
    time: "e.g. 2 weeks",
    texel: "e.g. 10.24 px/cm",
    renders: ["render-1.jpg", "render-2.jpg"],
    process: [
      { file: "process-1.jpg", caption: "Wireframe" },
      { file: "process-2.jpg", caption: "Blockout" },
    ],
    link: { label: "", url: "" },
  },
  {
    id: "old-quarter-lantern",
    title: "Old Quarter Lantern",
    section: "work",
    featured: true,
    category: "Environment prop",
    year: "2026",
    folder: "projects/old-quarter-lantern/",
    model: "model.glb",
    cover: "cover.jpg",
    description:
      "Placeholder model: Lantern from the Khronos glTF sample models (CC0). Replace this with a short note about the prop and where it lives in your scene.",
    tools: ["Blender", "Substance Painter"],
    polycount: "",
    textures: "1K PBR set",
    role: "e.g. Solo",
    engine: "e.g. Unreal Engine 5",
    time: "e.g. 2 weeks",
    texel: "e.g. 10.24 px/cm",
    renders: ["render-1.jpg", "render-2.jpg"],
    process: [
      { file: "process-1.jpg", caption: "Wireframe" },
      { file: "process-2.jpg", caption: "Process" },
    ],
    link: { label: "", url: "" },
  },
  {
    id: "field-recorder",
    title: "Field Recorder",
    section: "work",
    featured: true,
    category: "Hard-surface",
    year: "2025",
    folder: "projects/field-recorder/",
    model: "model.glb",
    cover: "cover.jpg",
    description:
      "Placeholder model: Boom Box from the Khronos glTF sample models (CC0). Replace this with a few sentences about the piece.",
    tools: ["Blender"],
    polycount: "",
    textures: "1K PBR set",
    role: "e.g. Solo",
    engine: "e.g. Unreal Engine 5",
    time: "e.g. 2 weeks",
    texel: "e.g. 10.24 px/cm",
    renders: ["render-1.jpg", "render-2.jpg"],
    process: [
      { file: "process-1.jpg", caption: "Wireframe" },
      { file: "process-2.jpg", caption: "Process" },
    ],
    link: { label: "", url: "" },
  },
  {
    id: "wayfarer-canteen",
    title: "Wayfarer Canteen",
    section: "work",
    featured: false,
    category: "Prop",
    year: "2025",
    folder: "projects/wayfarer-canteen/",
    model: "model.glb",
    cover: "cover.jpg",
    description:
      "Placeholder model: Water Bottle from the Khronos glTF sample models (CC0). This one has featured: false, so it only shows in the full list below the featured grid.",
    tools: ["Blender"],
    polycount: "",
    textures: "1K PBR set",
    role: "e.g. Solo",
    engine: "e.g. Unreal Engine 5",
    time: "e.g. 2 weeks",
    texel: "e.g. 10.24 px/cm",
    renders: ["render-1.jpg", "render-2.jpg"],
    process: [{ file: "process-1.jpg", caption: "Wireframe" }],
    link: { label: "", url: "" },
  },

  // ---------------- Game Work (Roblox) ----------------
  {
    id: "floating-isle",
    title: "Floating Isle",
    section: "game",
    featured: true,
    category: "Roblox world piece",
    year: "2026",
    folder: "projects/floating-isle/",
    model: "model.glb",
    cover: "cover.jpg",
    description:
      "Placeholder scene made for this template (CC0). Replace this with what you made for the game, your role on the team, and how the art fits Roblox's limits.",
    tools: ["Blender", "Roblox Studio"],
    polycount: "",
    textures: "Vertex colour",
    role: "e.g. Solo",
    engine: "Roblox Studio",
    time: "e.g. 2 weeks",
    texel: "",
    visits: "e.g. 120K visits",
    renders: ["render-1.jpg", "render-2.jpg"],
    process: [
      { file: "process-1.jpg", caption: "Wireframe" },
      { file: "process-2.jpg", caption: "In Studio" },
    ],
    link: { label: "Play on Roblox", url: "" },
  },
  {
    id: "ember-outpost",
    title: "Ember Outpost",
    section: "game",
    featured: true,
    category: "Roblox map kit",
    year: "2026",
    folder: "projects/ember-outpost/",
    model: "model.glb",
    cover: "cover.jpg",
    description:
      "Placeholder scene made for this template (CC0). Replace this with a short note about the map, the kit pieces, and how players use the space.",
    tools: ["Blender", "Roblox Studio"],
    polycount: "",
    textures: "Flat colour",
    role: "e.g. Solo",
    engine: "Roblox Studio",
    time: "e.g. 2 weeks",
    texel: "",
    visits: "e.g. 120K visits",
    renders: ["render-1.jpg", "render-2.jpg"],
    process: [
      { file: "process-1.jpg", caption: "Wireframe" },
      { file: "process-2.jpg", caption: "Layout" },
    ],
    link: { label: "Play on Roblox", url: "" },
  },
];

/* --------------------------------------------------------------------------
   SKETCHBOOK
   Your drawings, shown on their own page (yoursite/#sketchbook).
   Put the image files in the "sketchbook/" folder and add one line each below.
   Only add pieces you're happy for a studio to see. Delete every line to hide
   the page and its menu link.

   file     the image in the sketchbook/ folder
   title    a few words
   note     optional, e.g. "Concept for Sentinel Helm" or "30-minute study"
   -------------------------------------------------------------------------- */

export const sketchbook = {
  intro: "Drawing practice and concept sketches. Perspective, form and shape studies that feed into my 3D work.",
  drawings: [
    { file: "perspective-boxes.jpg", title: "Perspective boxes", note: "Placeholder drawing", year: "2026" },
    { file: "helmet-thumbnails.jpg", title: "Helmet thumbnails", note: "Placeholder drawing", year: "2026" },
    { file: "cylinders.jpg", title: "Cylinders and ellipses", note: "Placeholder drawing", year: "2026" },
    { file: "value-spheres.jpg", title: "Value and form", note: "Placeholder drawing", year: "2026" },
    { file: "line-drills.jpg", title: "Line and ellipse drills", note: "Placeholder drawing", year: "2026" },
  ],
};
