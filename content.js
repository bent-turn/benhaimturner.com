/* ============================================================
   THE GALLERY. One { } block = one square.

   id      short name for links, e.g. benhaimturner.com/#project-1
   type    "project", "video", "post" or "other" (used by the filter buttons)
   title   its name
   image   the cover picture, e.g. "images/photo.jpg" (put the file in the images folder).
           Leave "" for a plain square with its title on it
   alt     a few words saying what the cover shows

   Optional:
   note    one short line under the title
   date    "2026-12"
   media   more to flip through once it's open, in order. Each is one of:
             "images/another.jpg"
             { image: "images/another.jpg", alt: "what it shows" }
             { video: "a YouTube link" }
             { model: "models/part.glb", alt: "what it is", image: "images/part.jpg" }
           With no cover picture, the first video's thumbnail is used
   body    list of paragraphs. A picture between them: { image: "images/x.jpg", alt: "..." }
   link    a web address; the square goes straight there instead of opening
   color   "blue" for a blue square (best on just one)

   NEW PIECE: copy a block, change the id, and put it where you want it in the order.
   ============================================================ */
const TILES = [
  { id: "about", type: "other", color: "blue", title: "About me", image: "", alt: "",
    body: ["Placeholder text."] },

  { id: "project-1", type: "project", title: "Project 1", image: "images/dropper.jpeg", alt: "Placeholder description",
    note: "Placeholder line", date: "", media: [],
    body: ["Placeholder text."] },

  /* When the Spec3D site is live, add   link: "https://its-address"   and this tile goes straight there. */
  { id: "spec3d", type: "project", title: "Spec3D", image: "", alt: "",
    body: ["Placeholder text."] },

  { id: "video", type: "video", title: "Videos", image: "", alt: "",
    body: ["Placeholder text."] },

  { id: "project-2", type: "project", title: "Project 2", image: "", alt: "",
    body: ["Placeholder text."] },

  { id: "project-3", type: "project", title: "Project 3", image: "", alt: "",
    body: ["Placeholder text."] },

  { id: "project-4", type: "project", title: "Project 4", image: "", alt: "",
    body: ["Placeholder text."] },

  { id: "writing", type: "post", title: "Writing", image: "", alt: "",
    body: ["Placeholder text."] },

  { id: "other-1", type: "other", title: "Title", image: "", alt: "",
    body: ["Placeholder text."] }
];

/* ============================================================
   THE SPACE ABOVE THE TILES (shown under "All").
   Each frame has a size, "small" or "wide", and a list of items. More than one item gets arrows.
     A picture:   { image: "images/headshot.jpg", alt: "what it shows" }
     A 3D model:  { model: "models/part.glb", alt: "what it is" }     (visitors can spin it)
   With no items it is just empty space. To remove the space, make it:  const SHOWCASE = [];
   ============================================================ */
const SHOWCASE = [
  { size: "small", items: [] },
  { size: "wide", items: [] }
];
