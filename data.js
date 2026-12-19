// Business details and photos. Edit this file to update the site.
// To swap a photo, either overwrite the file in /images (same name) or change the path here.
window.SITE = {
  name: "The Studio Cinema",
  phone: "+919099848717",
  whatsapp: "919099848717", // the price sheet lists this number for calls and WhatsApp
  instagram: "https://www.instagram.com/the_studio_cinema/",
  tourReel: "https://www.instagram.com/the_studio_cinema/",
  maps: "https://www.google.com/maps/search/?api=1&query=The+Studio+Cinema+Highfield+Ascot+VIP+Road+Vesu+Surat",

  // The business's own Google listing (the short link from its Instagram bio).
  reviews: "https://g.co/kgs/PebFeG",

  // From the owner's price sheet. If you change prices, also update the fallback text in index.html and "hero_hint" in i18n.js.
  packages: [
    { id: "silver", name: "Silver", price: 999, hours: 1, guests: 6, features: ["backdrop", "balloons", "foil", "props", "lights", "msgbox", "entry", "better"] },
    { id: "gold", name: "Gold", price: 1499, hours: 2, guests: 8, features: ["backdrop", "balloons", "foil", "props", "lights", "msgbox", "entry", "better", "led"] }
  ],

  // sign = what the neon says (kept in English, like a real sign). color = glow colour.
  occasions: [
    { id: "moviedate", sign: "Movie Date", color: "#ff7eb0" },
    { id: "birthday", sign: "Happy Birthday", color: "#ffd37a" },
    { id: "anniversary", sign: "Happy Anniversary", color: "#ff5d6c" },
    { id: "proposal", sign: "Will You Marry Me?", color: "#ffa6c9" },
    { id: "bride", sign: "Bride To Be", color: "#c9a3ff" },
    { id: "bachelor", sign: "Bachelor Party", color: "#53e3c2" },
    { id: "kitty", sign: "Kitty Party", color: "#ffb23e" },
    { id: "other", sign: "Let’s Celebrate", color: "#ffe29a" }
  ],
  addons: ["rosepath", "smoke", "bouquet", "heart", "petals", "cake", "decor"],

  gallery: [
    { src: "images/room-wide.webp", key: "g_room" },
    { src: "images/sparkle-wall.webp", key: "g_sparkle" },
    { src: "images/love-pallet.webp", key: "g_love" },
    { src: "images/iloveyou-table.webp", key: "g_iloveyou" },
    { src: "images/crates-screen.webp", key: "g_crates" },
    { src: "images/fog-entry.webp", key: "g_fog" },
    { src: "images/candle-night.webp", key: "g_candle" }
  ]
};
