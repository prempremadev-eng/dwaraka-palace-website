// Realistic photo card: when you walk near a decorated spot, show how it looks for real (AI photo made from our Blender design).
// Zones are in world feet (x toward the hall, y toward the sea). First matching zone wins.
const box = (x0, x1, y0, y1) => (x, y) => x > x0 && x < x1 && y > y0 && y < y1;
const near = (cx, cy, r) => (x, y) => (x - cx) ** 2 + (y - cy) ** 2 < r * r;
const ROOM = box(17, 100, -72, 38);
const SPOTS = {
  chola: [
    [near(38, 90, 14), 'chola-coonjal', 'ராஜ ஊஞ்சல்'],
    [near(80, 92, 14), 'chola-cmoon', 'தங்க நிலா, பின்னால் கடல்'],
    [box(97, 126, 58, 84), 'chola-clotus', 'ஒளிரும் தாமரை தோட்டம் (3D படம்)'],
    [(x, y) => ROOM(x, y) && y < -38, 'chola-cmana', 'தாலி கட்டும் இடம்: மல்லிகை மண்டப்'],
    [ROOM, 'chola-cstage', 'சோழ அரண்மனை மேடை'],
    [box(8.5, 17, -4, 14), 'chola-cdoor', 'அரண்மனை வாசல்'],
    [box(-6, 9, 2, 20), 'chola-cgod', 'தங்க தாமரை முன் பிள்ளையார்'],
    [box(-6, 9, -76, 2), 'chola-cright', '80 அடி தங்க வழித்தடம்'],
    [box(-60, -6, -60, 30), 'chola-cwide', 'முன்பக்கம் முழுதும்'],
  ],
  modern: [
    [near(38, 90, 14), 'modern-pswing2', 'பூ ஊஞ்சல்'],
    [near(80, 92, 14), 'modern-phex', 'அறுகோண போட்டோ சட்டம்'],
    [box(97, 126, 58, 84), 'modern-plounge', 'கடல் பக்க லவுஞ்ச்'],
    [box(10, 132, 50, 106), 'modern-pbeach', 'கடல் பக்க புல்வெளி'],
    [(x, y) => ROOM(x, y) && y < -38, 'modern-pmana', 'தாலி கட்டும் இடம்: மண்டப்'],
    [ROOM, 'modern-pstage', 'மண்டபம் உள்ளே: மேடை'],
    [box(8.5, 17, -4, 14), 'modern-pdoor', 'கண்ணாடி கதவு'],
    [box(-6, 9, 2, 20), 'modern-pgod2', 'ஐவரி ரன்னர் வழியே பிள்ளையார்'],
    [box(-6, 9, -76, 2), 'modern-pright', 'அறுகோண தங்க சட்டங்கள்'],
    [box(-60, -6, -60, 30), 'modern-pwide', 'முன்பக்கம் முழுதும்'],
  ],
};

const css = document.createElement('style');
css.textContent = `
#nijam{position:fixed;left:12px;top:64px;width:300px;z-index:30;background:rgba(14,22,18,.88);border:1px solid rgba(221,182,104,.6);border-radius:10px;overflow:hidden;color:#f6f0e3;font:14px/1.35 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.45);opacity:0;transform:translateY(-8px);transition:opacity .35s,transform .35s;pointer-events:none;cursor:zoom-in}
#nijam.on{opacity:1;transform:none;pointer-events:auto}
#nijam img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover}
#nijam div{padding:8px 10px}#nijam b{color:#ddb668;display:block;font-size:12px;letter-spacing:.04em}
#nijam .x{position:absolute;right:4px;top:4px;width:28px;height:28px;border:0;border-radius:50%;background:rgba(0,0,0,.55);color:#fff;font-size:16px;cursor:pointer}
#nijamBig{position:fixed;inset:0;z-index:60;background:rgba(5,8,6,.94);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#f6f0e3;font:16px system-ui,sans-serif;cursor:zoom-out}
#nijamBig[hidden]{display:none}#nijamBig img{max-width:96vw;max-height:84vh;border-radius:8px}
body.intro #nijam,body:has(#petti:not([hidden])) #nijam{display:none}
@media (max-width:640px){#nijam{width:190px;font-size:12px}}`;
document.head.append(css);
const card = document.createElement('figure'); card.id = 'nijam'; card.setAttribute('role', 'button'); card.tabIndex = 0;
card.innerHTML = '<img alt=""><div><b>நிஜத்தில் இப்படி இருக்கும் (AI படம்)</b><span></span></div><button class="x" aria-label="மூடு">✕</button>';
const big = document.createElement('div'); big.id = 'nijamBig'; big.hidden = true; big.innerHTML = '<img alt=""><span></span>';
document.body.append(card, big);
const [img, cap] = [card.querySelector('img'), card.querySelector('span')];
let shown = null, closed = null;
const open = () => { big.querySelector('img').src = img.src; big.querySelector('img').alt = cap.textContent; big.querySelector('span').textContent = cap.textContent + ' · தொட்டால் மூடும்'; big.hidden = false; };
card.addEventListener('click', e => { if (e.target.classList.contains('x')) { closed = shown; card.classList.remove('on'); return; } open(); });
card.addEventListener('keydown', e => { if (e.key === 'Enter') open(); });
big.addEventListener('click', () => { big.hidden = true; });
addEventListener('keydown', e => { if (e.key === 'Escape') big.hidden = true; });

setInterval(() => {
  const t = window.__t; if (!t || !t.me) return;
  const list = SPOTS[t.deco] || [], hit = list.find(([f]) => f(t.me.x, t.me.y));
  const key = hit ? hit[1] : null;
  if (key !== closed) closed = null;                   // a closed card stays closed until you walk to another spot
  if (key === shown) return;
  shown = key;
  if (!key || closed) { card.classList.remove('on'); return; }
  img.src = 'nijam/' + key + '.jpg'; cap.textContent = hit[2]; img.alt = hit[2];
  card.classList.add('on');
}, 300);
