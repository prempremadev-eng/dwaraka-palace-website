const night = [
  ["01-mainentrance", "Main Entrance", "Floral arch welcoming every guest"],
  ["02-carparking", "Car Parking", "Palm-lined, well-lit parking"],
  ["03-ontheway-night", "The Pathway", "A glowing walk to the wedding arch"],
  ["04-mandapamoverview", "Venue Overview", "Mandapam, red carpet and refreshment lounge"],
  ["05-mandapan-start-night", "Approach to the Mandapam", "Red carpet with decorated elephants"],
  ["06-mandapam-opposite-night", "Mandapam – Front View", "Draped façade with heart backdrop"],
  ["07-mandapanside-2", "Side Lawn", "Stalls, lawn stage and the sea beyond"],
  ["08-mandapambside", "Treats Corner", "Ice-cream and popcorn stalls"],
  ["09-seeview", "Seaside Arch", "Lantern pathway by the beach"],
  ["10-seeview-3", "Seaside Canopy Seat", "Flower canopy photo booth"],
  ["11-seeview-4", "Flower Ring Arch", "Seaside couple seating"],
  ["12-thank-you-exit", "Thank You", "Exit gate, lit with stars"],
];
const day = [
  ["day/01-main-entrance", "Main Entrance", "Floral welcome arch in daylight"],
  ["day/02-car-parking", "Car Parking", "Palm-lined parking area"],
  ["day/03-pathway", "The Pathway", "Walkway to the wedding arch"],
  ["day/04-mandapam-approach", "Approach to the Mandapam", "Guests arriving on the red carpet"],
  ["day/05-red-carpet", "Red Carpet", "Decorated elephants beside the mandapam"],
  ["day/06-mandapam-front", "Mandapam – Front View", "Draped façade with flower arch"],
  ["day/07-side-lawn", "Side Lawn", "Stalls and lawn stage by the sea"],
  ["day/08-seaside-canopy", "Seaside Canopy Seat", "Flower canopy beside the beach"],
];
const real = [
  ["original/real-06", "Entrance Drive", "Palm-lined drive into the venue"],
  ["original/real-01", "Main Driveway", "View towards the parking area"],
  ["original/real-02", "Entrance Gate Area", "Front gate and porch"],
  ["original/real-04", "Courtyard", "Open paved courtyard"],
  ["original/real-03", "Mandapam Hall", "Front view of the hall"],
  ["original/real-05", "Mandapam Hall", "Wide front view"],
  ["original/real-07", "Hall & Building", "Walkway beside the main building"],
  ["original/real-08", "Hall – Side View", "Paved forecourt and lawn"],
  ["original/real-09", "Hall – Other Side", "Between the hall and the building"],
  ["original/real-10", "Seaside Side", "Hall with the sea behind"],
  ["original/real-11", "Hall & Garden", "Landscaped beds along the hall"],
  ["original/real-12", "Back Lawn", "Lawn towards the main building"],
  ["original/real-15", "Garden Path", "Path through the lawn to the beach"],
  ["original/real-13", "Seaside Lawn", "Open lawn by the beach wall"],
  ["original/real-14", "Seaside Lawn", "Paved platform on the lawn"],
];
const stage = [
  ["stage/01-blue-and-gold-symmetrical-wedding-hall", "Royal Blue & Gold", "Floral ring arch with a royal-blue aisle"],
  ["stage/02-elegant-gold-and-cream-wedding-hall", "Gold & Cream", "Soft ivory stage with a flower ring"],
  ["stage/03-futuristic-purple-gold-wedding-auditorium", "Purple Neon Glow", "Modern lit stage with LED ceiling"],
  ["stage/04-lavish-purple-and-gold-wedding-stage", "Purple & Gold Grandeur", "Green backdrop and red-carpet aisle"],
  ["stage/05-luxurious-blue-and-gold-wedding-hall", "Blue Moon Stage", "Crescent backdrop with banquet seating"],
  ["stage/06-luxurious-indian-wedding-mandap-aisle", "Floral Mandap Aisle", "Rose canopy and lantern-lined aisle"],
  ["stage/07-luxurious-symmetrical-wedding-mandap-stage", "Emerald Mandap", "Green floral wall with purple drapes"],
  ["stage/08-opulent-indian-wedding-mandap-hall", "Traditional Gold Mandap", "Carved pillars and rangoli carpet"],
  ["stage/09-opulent-purple-and-gold-wedding-hall", "Purple Garden Mandap", "Flower-roof mandap and banquet tables"],
  ["stage/10-opulent-rococo-wedding-hall", "Palace Rococo", "Ornate golden stage with red velvet"],
  ["stage/11-romantic-floral-wedding-ceremony-setting", "White Floral Romance", "Pastel rose arch and white chairs"],
  ["stage/12-rustic-tropical-evening-wedding-ceremony", "Tropical Hut Stage", "Thatched mandap under string lights"],
];
const SETS = { night, day, stage, real };
let PHOTOS = night;

// Build gallery
const grid = document.getElementById("galleryGrid");
function thumb(file) { const i = file.lastIndexOf("/") + 1; return `images/${file.slice(0, i)}thumb-${file.slice(i)}.jpg`; }
function renderGallery(key) {
  PHOTOS = SETS[key];
  grid.innerHTML = "";
  PHOTOS.forEach(([file, title, sub], i) => {
    const tile = document.createElement("button");
    tile.className = "tile";
    tile.type = "button";
    tile.innerHTML = `<img src="${thumb(file)}" alt="${title} – Dwaraka Palace" loading="lazy">
      <span class="cap"><span class="num">${String(i + 1).padStart(2, "0")}</span><strong>${title}</strong><small>${sub}</small></span>`;
    tile.addEventListener("click", () => openLightbox(i));
    grid.appendChild(tile);
  });
  document.querySelectorAll(".tab").forEach((t) => t.setAttribute("aria-selected", t.dataset.set === key));
}
document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => renderGallery(t.dataset.set)));
const startSet = new URLSearchParams(location.search).get("set");
renderGallery(SETS[startSet] ? startSet : "night");

// Lightbox
const lb = document.getElementById("lightbox");
const lbImg = document.getElementById("lbImg");
const lbCap = document.getElementById("lbCap");
let current = 0;
function show(i) {
  current = (i + PHOTOS.length) % PHOTOS.length;
  const [file, title, sub] = PHOTOS[current];
  lbImg.src = `images/${file}.jpg`;
  lbImg.alt = `${title} – Dwaraka Palace`;
  lbCap.textContent = `${title} · ${sub}`;
}
function openLightbox(i) { show(i); lb.hidden = false; document.body.style.overflow = "hidden"; }
function closeLightbox() { lb.hidden = true; document.body.style.overflow = ""; }
lb.querySelector(".lb-close").addEventListener("click", closeLightbox);
lb.querySelector(".lb-prev").addEventListener("click", () => show(current - 1));
lb.querySelector(".lb-next").addEventListener("click", () => show(current + 1));
lb.addEventListener("click", (e) => { if (e.target === lb) closeLightbox(); });
document.addEventListener("keydown", (e) => {
  if (lb.hidden) return;
  if (e.key === "Escape") closeLightbox();
  if (e.key === "ArrowLeft") show(current - 1);
  if (e.key === "ArrowRight") show(current + 1);
});

// Sticky nav style + mobile menu
const nav = document.querySelector(".nav");
addEventListener("scroll", () => nav.classList.toggle("scrolled", scrollY > 40));
const menuBtn = document.querySelector(".menu-btn");
const links = document.querySelector(".links");
menuBtn.addEventListener("click", () => {
  const open = links.classList.toggle("open");
  menuBtn.setAttribute("aria-expanded", open);
});
links.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => links.classList.remove("open")));

// Reveal on scroll
const io = new IntersectionObserver((entries) => {
  entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); } });
}, { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

document.getElementById("year").textContent = new Date().getFullYear();
