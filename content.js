/* ============================================================
   EVERYTHING ON THE SITE LIVES IN THIS LIST. One { } block = one tile.

   id     short name for links, e.g. benhaimturner.com/#flywheel
   type   "project", "video", "post" or "other" (used by the filter buttons)
   size   "small" or "wide"
   title  name shown on the tile
   image  your picture, e.g. "images/flywheel.jpg" (put the file in the images folder). Leave "" for a plain tile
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
    body: [
      "I'm Ben, an engineering science student in Bergen County, New Jersey.",
      "I repair retro game hardware, design parts in CAD and 3D print them. This is where I keep the things I make."
    ] },

  { id: "ball-drop", type: "project", size: "wide", title: "Ball drop rig",
    image: "images/dropper.jpeg", alt: "A black 3D printed arm clamped to a metal rod, holding a steel ball under an electromagnet",
    body: ["A 3D printed arm that clamps to a lab rod and holds a steel ball with an electromagnet. Cut the current and the ball drops, with no hand in the way."] },

  /* When the Spec3D site is live, add   link: "https://its-address"   and this tile goes straight there. */
  { id: "spec3d", type: "project", size: "wide", title: "Spec3D", note: "Opening soon", image: "", alt: "",
    body: [
      "Spec3D is my custom 3D printing shop: miniatures, stage props, statuary and one-off parts, designed and made in Bergen County.",
      "The site is on its way. This tile will take you there when it opens."
    ] },

  { id: "video", type: "video", size: "wide", title: "Videos", note: "First one soon", image: "", alt: "",
    body: ["Build logs and repairs will go here. The first video is on its way."] },

  { id: "repair", type: "project", size: "small", title: "Board repair", image: "", alt: "",
    body: ["I bring retro game hardware back to life at board level: microsoldering, chip replacement and modern upgrades."] },

  { id: "flywheel", type: "project", size: "wide", title: "Regenerative braking flywheel", image: "", alt: "",
    body: ["A flywheel that slows itself down by generating electricity. I'm building it to measure magnetic field strength, braking torque, and the current and voltage it induces."] },

  { id: "pixel-art", type: "project", size: "small", title: "Pixel art", image: "", alt: "",
    body: ["I like working one pixel at a time, including art for Game Boy Advance shells."] },

  { id: "writing", type: "post", size: "wide", title: "Writing", note: "First post soon", image: "", alt: "",
    body: ["Notes on what I'm building and what I'm into. The first post is on its way."] },

  { id: "sawfish", type: "other", size: "small", title: "Sawfish", image: "", alt: "",
    body: ["The happy sawfish has been here since the first version of this site. He stays."] }
];
