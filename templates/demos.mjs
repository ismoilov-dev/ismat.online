// Loyiha postlari ichidagi kichik jonli namunalar. Frontmatter'dagi "demo" maydoni shu nomlardan birini oladi.
const T = (uz, en) => `<span class="uz">${uz}</span><span class="en">${en}</span>`;

const tabwatch = () => `<div class="demo quiz" data-demo="tabwatch">
  <p class="demo-note">${T("Sinab ko'ring: savolni o'qing, boshqa tabga o'tib qayting.", "Try it: read the question, switch to another tab, come back.")}</p>
  <pre><code>for i in range(3):
    print(i)</code></pre>
  <p class="quiz-q">${T("Oxirgi bo'lib qaysi son chiqadi?", "Which number is printed last?")}</p>
  <div class="quiz-opts"><button type="button" data-v="0">0</button><button type="button" data-v="2">2</button><button type="button" data-v="3">3</button></div>
  <p class="quiz-res" role="status"></p>
  <div class="proctor">
    <p><b>${T("O'qituvchi ko'radigan jurnal", "What the teacher sees")}</b></p>
    <ol class="proctor-log"><li>${T("Hozircha toza. Siz shu sahifadasiz.", "Clean so far. You're on the page.")}</li></ol>
  </div>
</div>`;

const attendance = () => {
  const rows = [["Aziza", "11101"], ["Bekzod", "11011"], ["Dilnoza", "11111"], ["Jasur", "10110"]];
  const days = [["Du", "Mo"], ["Se", "Tu"], ["Ch", "We"], ["Pa", "Th"], ["Ju", "Fr"]];
  return `<div class="demo att" data-demo="attendance">
  <p class="demo-note">${T("Davomat jurnali, namuna. Katakni bosing.", "Attendance sheet, sample data. Click a cell.")}</p>
  <table>
    <thead><tr><th>${T("Python, 2-guruh", "Python, group 2")}</th>${days.map(d => `<th>${T(...d)}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(([name, bits]) => `<tr><th>${name}</th>${[...bits].map((b, i) => `<td><button type="button" aria-pressed="${b === "1"}" aria-label="${name}, ${days[i][0]}"></button></td>`).join("")}</tr>`).join("")}</tbody>
  </table>
  <p class="att-sum" role="status"><b></b> ${T("davomat", "attendance")}</p>
</div>`;
};

const PLACES = [
  ["Qarshi", 65.79, 38.86], ["Shahrisabz", 66.83, 39.05], ["Kitob", 66.88, 39.13], ["Yakkabog'", 66.69, 38.97],
  ["Chiroqchi", 66.57, 39.04], ["Qamashi", 66.46, 38.82], ["G'uzor", 66.25, 38.62], ["Dehqonobod", 66.5, 38.36],
  ["Nishon", 65.68, 38.65], ["Muborak", 65.15, 39.26], ["Koson", 65.58, 39.04], ["Kasbi", 65.42, 38.94],
  ["Mirishkor", 65.27, 38.84], ["Ko'kdala", 66.28, 39.12]
];
const map = () => `<div class="demo region" data-demo="map">
  <p class="demo-note">${T("Qashqadaryo tumanlari, taxminiy sxema. Nuqtani tanlang.", "Districts of Qashqadaryo, rough sketch. Pick a dot.")}</p>
  <div class="region-map">${PLACES.map(([name, lon, lat], i) =>
    `<button type="button" style="left:${(5 + (lon - 65.15) / 1.73 * 88).toFixed(1)}%;top:${(9 + (39.26 - lat) / .9 * 78).toFixed(1)}%" aria-pressed="${!i}"><span>${name}</span></button>`).join("")}</div>
</div>`;

export const demos = { tabwatch, attendance, map };
