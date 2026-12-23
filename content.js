/* ============================================================
   EVERYTHING ON THE SITE LIVES IN THIS LIST. One { } block = one tile.

   id     short name for links, e.g. benhaimturner.com/#project-1
   type   "project", "video", "post" or "other" (used by the filter buttons)
   size   "small" or "wide"
   title  name shown on the tile
   image  your picture, e.g. "images/photo.jpg" (put the file in the images folder). Leave "" for a plain tile
   alt    a few words saying what the picture shows

   Optional:
   color  "blue" for a blue tile (best on just one)
   note   small line under the title
   date   "2026-12-22"
   video  a YouTube link; it plays inside the opened tile
   link   a web address; the tile goes straight there instead of opening
   body   list of paragraphs. A picture between them: { image: "images/x.jpg", alt: "..." }

   NEW BLOG POST: copy a block, set type: "post", add a date, write the body.
   ============================================================ */
const TILES = [
  { id: "about", type: "other", size: "small", color: "blue", title: "About me", image: "", alt: "",
    body: ["Placeholder text."] },

  { id: "project-1", type: "project", size: "wide", title: "Project 1", image: "images/dropper.jpeg", alt: "Placeholder description",
    body: ["Placeholder text."] },

  /* When the Spec3D site is live, add   link: "https://its-address"   and this tile goes straight there. */
  { id: "spec3d", type: "project", size: "wide", title: "Spec3D", image: "", alt: "",
    body: ["Placeholder text."] },

  { id: "video", type: "video", size: "wide", title: "Videos", image: "", alt: "",
    body: ["Placeholder text."] },

  { id: "project-2", type: "project", size: "small", title: "Project 2", image: "", alt: "",
    body: ["Placeholder text."] },

  { id: "project-3", type: "project", size: "wide", title: "Project 3", image: "", alt: "",
    body: ["Placeholder text."] },

  { id: "project-4", type: "project", size: "small", title: "Project 4", image: "", alt: "",
    body: ["Placeholder text."] },

  { id: "writing", type: "post", size: "wide", title: "Writing", image: "", alt: "",
    body: ["Placeholder text."] },

  { id: "other-1", type: "other", size: "small", title: "Title", image: "", alt: "",
    body: ["Placeholder text."] }
];

/* ============================================================
   THE SPACE ABOVE THE TILES (shown under "All").
   Each frame has a size, "small" or "wide", and a list of items. More than one item gets arrows.
     A picture:   { image: "images/headshot.jpg", alt: "what it shows" }
     A 3D model:  { model: "models/part.glb", alt: "what it is" }     (visitors can spin it)
   Leave items empty for a blank frame. To remove the space, make it:  const SHOWCASE = [];
   ============================================================ */
const SHOWCASE = [
  { size: "small", label: "Headshot", items: [] },
  { size: "wide", label: "CAD designs", items: [] }
];
