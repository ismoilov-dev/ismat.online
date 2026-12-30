// Muqova: Qarshidagi eski g'isht ko'prik. 11 ta ravoq ikkilik soat bo'lib ishlaydi:
// chapdagi 5 tasi soat, o'ngdagi 6 tasi daqiqa. Yoqib-o'chirish src/js/home.js da.
const W = 860, H = 280, WATER = 212, DECK = 134;
const ARCH = 38, PIER = 11, X0 = 262, SPLIT = 20;

const archX = i => X0 + i * (ARCH + PIER) + (i > 4 ? SPLIT : 0);
const archPath = x => {
  const top = DECK + 22, spring = DECK + 46, mid = x + ARCH / 2;
  return `M${x} ${WATER}V${spring}C${x} ${spring - 14} ${mid - 9} ${top + 5} ${mid} ${top}C${mid + 9} ${top + 5} ${x + ARCH} ${spring - 14} ${x + ARCH} ${spring}V${WATER}Z`;
};

export function cover() {
  const arches = Array.from({ length: 11 }, (_, i) => archX(i));
  const seed = [31, 97, 151, 203, 266, 312, 377, 421, 468, 533, 587, 640, 702, 748, 811, 66, 239, 494, 671, 835];
  const stars = seed.map((x, i) => `<circle cx="${x}" cy="${12 + (i * 37) % 84}" r="${i % 3 ? .9 : 1.5}"/>`).join("");
  const teeth = Array.from({ length: 44 }, (_, i) => `<rect x="${246 + i * 14}" y="${DECK - 9}" width="8" height="6"/>`).join("");
  const lamps = arches.map((x, i) => `<path class="arch" data-bit="${i}" d="${archPath(x)}"/>`).join("");
  const brick = Array.from({ length: 4 }, (_, i) => `<path d="M236 ${DECK + 5 + i * 5}H${W}"/>`).join("");
  return `<svg class="bridge" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="sky-a"/><stop offset="1" class="sky-b"/></linearGradient>
      <clipPath id="river"><rect y="${WATER}" width="${W}" height="${H - WATER}"/></clipPath>
    </defs>
    <rect width="${W}" height="${WATER}" fill="url(#sky)"/>
    <g class="stars">${stars}</g>
    <circle class="sun" r="19"/>
    <path class="hill far" d="M0 158C70 128 120 140 190 120S330 140 400 118s120 22 190 4 140 10 270-14v104H0Z"/>
    <path class="hill" d="M0 182C90 156 170 172 270 158s190 12 300-4 190 6 290-8v66H0Z"/>
    <g class="town">
      <path d="M0 176h44v-14c0-15 12-25 26-31 14 6 26 16 26 31v14h34v-66l4-5 4 5v66h30v-22h34v22h40v36H0Z"/>
      <path d="M68 131v-9h4v9ZM130 103h16v6h-16Z"/>
    </g>
    <g class="deck">
      ${teeth}
      <path d="M228 ${WATER}L240 ${DECK - 3}H${W}V${WATER}Z"/>
      <g class="courses">${brick}</g>
    </g>
    <g class="arches">${lamps}</g>
    <rect class="water" y="${WATER}" width="${W}" height="${H - WATER}"/>
    <g clip-path="url(#river)"><g class="glow" transform="translate(0 ${WATER * 1.7}) scale(1 -.7)">${lamps}</g></g>
    <g class="ripple"><path d="M0 226H210M260 232H520M600 224H860M90 246H400M470 252H790M20 266H250M340 270H640"/></g>
  </svg>`;
}
