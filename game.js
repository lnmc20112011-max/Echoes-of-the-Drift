/* =========================================================================
   VỌNG ÂM HOANG VU — Echoes of the Drift
   Game phiêu lưu khám phá thế giới mở, pixel art, sinh ngẫu nhiên vô hạn.
   Toàn bộ code thuần JavaScript + Canvas 2D, không cần thư viện ngoài.
   ========================================================================= */

// ---------------------------------------------------------------------
// 1. HẰNG SỐ & CẤU HÌNH
// ---------------------------------------------------------------------
const TILE = 32;            // kích thước 1 ô (px) khi vẽ
const CHUNK_SIZE = 16;       // số ô mỗi chiều trong 1 chunk
const DAY_LENGTH_SEC = 180;  // 1 ngày game = 180 giây thật
const SAVE_KEY = "echoesDriftSave_v1";

const TILE_TYPES = {
  DEEP_WATER: "deep_water",
  WATER: "water",
  SAND: "sand",
  GRASS: "grass",
  FOREST: "forest",
  MOUNTAIN: "mountain",
  SNOW: "snow",
  DESERT: "desert",
  PATH: "path", // dùng cho làng khởi đầu
};

const TILE_COLORS = {
  deep_water: ["#1b4d6b", "#1a4763"],
  water: ["#2c78a6", "#2871a0"],
  sand: ["#e6c987", "#e0c17e"],
  grass: ["#5fa85a", "#579a53"],
  forest: ["#3d7d42", "#37723c"],
  mountain: ["#8d8d99", "#84848f"],
  snow: ["#eef3f7", "#e6ecf1"],
  desert: ["#d9a15c", "#d19952"],
  path: ["#c2a878", "#bba070"],
};

// ---------------------------------------------------------------------
// 2. RNG / NOISE — sinh thế giới có thể tái tạo lại từ 1 seed
// ---------------------------------------------------------------------
let WORLD_SEED = 1;

function hashCoord(x, y, salt) {
  // hàm băm giả-ngẫu-nhiên, trả về số 0..1, luôn giống nhau với cùng đầu vào
  let h = (x | 0) * 374761393 + (y | 0) * 668265263 + (salt | 0) * 2147483647;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return ((h >>> 0) % 100000) / 100000;
}

function lerp(a, b, t) { return a + (b - a) * t; }
function smoothstep(t) { return t * t * (3 - 2 * t); }

function valueNoise(x, y, salt) {
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const x1 = x0 + 1, y1 = y0 + 1;
  const sx = smoothstep(x - x0), sy = smoothstep(y - y0);
  const n00 = hashCoord(x0, y0, salt);
  const n10 = hashCoord(x1, y0, salt);
  const n01 = hashCoord(x0, y1, salt);
  const n11 = hashCoord(x1, y1, salt);
  return lerp(lerp(n00, n10, sx), lerp(n01, n11, sx), sy);
}

function fbm(x, y, salt, octaves = 3) {
  let total = 0, amp = 1, freq = 1, maxAmp = 0;
  for (let i = 0; i < octaves; i++) {
    total += valueNoise(x * freq, y * freq, salt + i * 101) * amp;
    maxAmp += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return total / maxAmp;
}

// ---------------------------------------------------------------------
// 3. LORE — kho tàng "ký ức" rải khắp bản đồ, ghép thành cốt truyện
//    Bạn có thể thêm bao nhiêu mục tuỳ ý — thế giới càng rộng, càng dài.
// ---------------------------------------------------------------------
const LORE_FRAGMENTS = [
  { title: "Mảnh ký ức I", text: "\"...họ gọi nó là Drift — dòng chảy vô hình nối mọi ký ức lại với nhau. Khi thành phố sụp đổ, Drift không biến mất. Nó chỉ... tản ra.\"" },
  { title: "Mảnh ký ức II", text: "\"Chúng tôi xây những ngọn tháp để lưu giữ tiếng nói của tổ tiên. Giờ chỉ còn đá và gió trả lời.\"" },
  { title: "Mảnh ký ức III", text: "\"Đứa trẻ hỏi: nếu không ai còn nhớ tên chúng ta, chúng ta có thực sự tồn tại không? Người già không trả lời được.\"" },
  { title: "Mảnh ký ức IV", text: "\"Ánh sáng dưới lòng núi không phải lửa. Đó là thứ còn sót lại từ ngày Drift vỡ vụn.\"" },
  { title: "Mảnh ký ức V", text: "\"Sa mạc này từng là một khu vườn. Chúng tôi không biết mình đã làm gì sai — chỉ biết cát đến nhanh hơn ký ức.\"" },
  { title: "Mảnh ký ức VI", text: "\"Người Giữ Ký Ức không phải một người. Đó là một chức vụ được truyền lại, đời này qua đời khác, chỉ để không ai quên.\"" },
  { title: "Mảnh ký ức VII", text: "\"Tuyết rơi ở nơi này quanh năm, nhưng dân làng nói xưa kia đây từng ấm áp. Có lẽ Drift cũng mang theo cả thời tiết.\"" },
  { title: "Mảnh ký ức VIII", text: "\"Nếu bạn tìm thấy dòng chữ này, nghĩa là bạn đã đi xa hơn hầu hết lữ khách. Cứ đi tiếp. Còn rất nhiều điều chưa kể.\"" },
  { title: "Mảnh ký ức IX", text: "\"Chúng tôi không sợ cái chết. Chúng tôi chỉ sợ bị lãng quên trước khi kịp kể hết câu chuyện của mình.\"" },
  { title: "Mảnh ký ức X", text: "\"Có người nói Drift sẽ quay lại tìm những ai kiên nhẫn lắng nghe. Có lẽ, đó chính là bạn.\"" },
];

// ---------------------------------------------------------------------
// 4. SPRITE PIXEL ART — vẽ bằng ma trận ký tự, không cần file ảnh
// ---------------------------------------------------------------------
function drawSprite(ctx, sprite, palette, x, y, px) {
  for (let r = 0; r < sprite.length; r++) {
    const row = sprite[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === ".") continue;
      ctx.fillStyle = palette[ch];
      ctx.fillRect(Math.round(x + c * px), Math.round(y + r * px), px, px);
    }
  }
}

const SPRITES = {
  player: {
    art: [
      "..hhhh..",
      ".hhhhhh.",
      ".hffffh.",
      ".hf..fh.",
      "..ffff..",
      ".ssssss.",
      ".ssssss.",
      ".ss..ss.",
      ".ll..ll.",
      ".ll..ll.",
    ],
    palette: { h: "#4a3324", f: "#f2c48d", s: "#5aa9e6", l: "#33334d" },
  },
  npcKeeper: {
    art: [
      "..hhhh..",
      ".hhhhhh.",
      ".hffffh.",
      ".hf..fh.",
      "..ffff..",
      ".rrrrrr.",
      ".rrrrrr.",
      ".rrrrrr.",
      ".rr..rr.",
      ".rr..rr.",
    ],
    palette: { h: "#e8e8e8", f: "#e0ac7c", r: "#8b5fbf" },
  },
  npcElder: {
    art: [
      "..hhhh..",
      ".hhhhhh.",
      ".hffffh.",
      ".hf..fh.",
      "..ffff..",
      ".oooooo.",
      ".oooooo.",
      ".oooooo.",
      ".oo..oo.",
      ".oo..oo.",
    ],
    palette: { h: "#cfcfcf", f: "#d69a6d", o: "#c9772e" },
  },
  tree: {
    art: [
      "..ttt..",
      ".ttttt.",
      "ttttttt",
      ".ttttt.",
      "...b...",
      "...b...",
      "..bbb..",
    ],
    palette: { t: "#3f7d3f", b: "#6b4226" },
  },
  flower: {
    art: [".p.", "pfp", ".g."],
    palette: { p: "#e88bc0", f: "#f4d35e", g: "#3f7d3f" },
  },
  crystal: {
    art: [".cc.", "cccc", "cccc", ".cc."],
    palette: { c: "#9d7bd8" },
  },
  mushroom: {
    art: [".r.", "rrr", ".w."],
    palette: { r: "#d1495b", w: "#f4e9d8" },
  },
  ruin: {
    art: ["ssssss", "s....s", "s.gg.s", "s.gg.s", "s....s", "ssssss"],
    palette: { s: "#8d8d99", g: "#f4d58d" },
  },
};

// ---------------------------------------------------------------------
// 5. TRẠNG THÁI GAME (STATE) — mọi thứ có thể lưu/tải nằm ở đây
// ---------------------------------------------------------------------
const state = {
  player: { x: 8 * TILE + TILE / 2, y: 8 * TILE + TILE / 2, speed: 140, facing: "down", moving: false },
  inventory: { flower: 0, wood: 0, crystal: 0, mushroom: 0 },
  collected: new Set(),      // id các vật thể đã thu thập / mảnh lore đã nhặt
  journal: [],                // danh sách lore đã khám phá (theo thứ tự)
  questStage: 0,               // 0=chưa nhận, 1=đang làm quest1, 2=đang làm quest2, 3=xong chuỗi mở đầu
  dayCount: 1,
  timeOfDay: 0.3,               // 0..1, 0 = nửa đêm, 0.5 = giữa trưa
};

const chunkCache = new Map(); // "cx,cy" -> { tiles, objects }

// ---------------------------------------------------------------------
// 6. SINH THẾ GIỚI (WORLD GENERATION)
// ---------------------------------------------------------------------
function biomeForElevMoist(elev, moist) {
  if (elev < 0.32) return TILE_TYPES.DEEP_WATER;
  if (elev < 0.38) return TILE_TYPES.WATER;
  if (elev < 0.42) return TILE_TYPES.SAND;
  if (elev > 0.78) return TILE_TYPES.SNOW;
  if (elev > 0.66) return TILE_TYPES.MOUNTAIN;
  if (moist < 0.35) return TILE_TYPES.DESERT;
  if (moist > 0.62) return TILE_TYPES.FOREST;
  return TILE_TYPES.GRASS;
}

// Làng khởi đầu: 1 vùng nhỏ cố định quanh ô (8,8) trong chunk (0,0)
const VILLAGE_CENTER = { x: 8, y: 8 };
const VILLAGE_RADIUS = 4;

function isVillageTile(wx, wy) {
  const dx = wx - VILLAGE_CENTER.x, dy = wy - VILLAGE_CENTER.y;
  return Math.sqrt(dx * dx + dy * dy) <= VILLAGE_RADIUS;
}

function objectForTile(wx, wy, tileType) {
  // Làng: không sinh vật thể ngẫu nhiên (NPC được đặt cố định riêng)
  if (isVillageTile(wx, wy)) return null;

  const rH = hashCoord(wx, wy, WORLD_SEED + 7777); // xác suất ruin (hiếm)
  if ((tileType === TILE_TYPES.GRASS || tileType === TILE_TYPES.DESERT) && rH > 0.9975) {
    const loreIndex = Math.floor(hashCoord(wx, wy, WORLD_SEED + 42) * LORE_FRAGMENTS.length);
    return { type: "ruin", loreIndex, id: `ruin_${wx}_${wy}` };
  }

  const oH = hashCoord(wx, wy, WORLD_SEED + 555);
  if (tileType === TILE_TYPES.GRASS && oH > 0.93) {
    return { type: "flower", id: `flower_${wx}_${wy}` };
  }
  if (tileType === TILE_TYPES.FOREST && oH > 0.80) {
    return { type: "tree", id: `tree_${wx}_${wy}` };
  }
  if (tileType === TILE_TYPES.FOREST && oH > 0.72 && oH <= 0.80) {
    return { type: "mushroom", id: `mush_${wx}_${wy}` };
  }
  if (tileType === TILE_TYPES.MOUNTAIN && oH > 0.85) {
    return { type: "crystal", id: `crystal_${wx}_${wy}` };
  }
  return null;
}

function generateChunk(cx, cy) {
  const key = `${cx},${cy}`;
  if (chunkCache.has(key)) return chunkCache.get(key);

  const tiles = [];
  const objects = [];

  for (let ly = 0; ly < CHUNK_SIZE; ly++) {
    const row = [];
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const wx = cx * CHUNK_SIZE + lx;
      const wy = cy * CHUNK_SIZE + ly;

      let tileType;
      if (isVillageTile(wx, wy)) {
        tileType = TILE_TYPES.PATH;
      } else {
        const elev = fbm(wx * 0.03, wy * 0.03, WORLD_SEED);
        const moist = fbm(wx * 0.05 + 500, wy * 0.05 + 500, WORLD_SEED + 1);
        tileType = biomeForElevMoist(elev, moist);
      }
      row.push(tileType);

      const obj = objectForTile(wx, wy, tileType);
      if (obj && !state.collected.has(obj.id)) {
        objects.push({ ...obj, wx, wy });
      }
    }
    tiles.push(row);
  }

  const chunk = { tiles, objects };
  chunkCache.set(key, chunk);
  return chunk;
}

function getTileAt(wx, wy) {
  const cx = Math.floor(wx / CHUNK_SIZE), cy = Math.floor(wy / CHUNK_SIZE);
  const chunk = generateChunk(cx, cy);
  const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
  const ly = ((wy % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
  return chunk.tiles[ly][lx];
}

function isSolid(tileType) {
  return tileType === TILE_TYPES.DEEP_WATER || tileType === TILE_TYPES.WATER;
}

// ---------------------------------------------------------------------
// 7. NPC CỐ ĐỊNH TRONG LÀNG
// ---------------------------------------------------------------------
const NPCS = [
  {
    id: "keeper",
    name: "Người Giữ Ký Ức",
    sprite: "npcKeeper",
    wx: VILLAGE_CENTER.x + 2,
    wy: VILLAGE_CENTER.y,
  },
  {
    id: "elder",
    name: "Lữ khách già",
    sprite: "npcElder",
    wx: VILLAGE_CENTER.x - 2,
    wy: VILLAGE_CENTER.y + 1,
  },
];

function keeperDialogue() {
  if (state.questStage === 0) {
    return {
      name: "Người Giữ Ký Ức",
      lines: [
        "Chào lữ khách. Ngươi cảm nhận được không? Vùng đất này đang thì thầm điều gì đó.",
        "Ta cần 3 viên tinh thể từ vùng núi phía xa để giữ ngọn lửa ký ức không tắt.",
        "Nếu ngươi tìm được, hãy quay lại đây.",
      ],
      onEnd: () => { state.questStage = 1; saveGame(); },
    };
  }
  if (state.questStage === 1) {
    if (state.inventory.crystal >= 3) {
      return {
        name: "Người Giữ Ký Ức",
        lines: [
          "Ngươi đã tìm thấy chúng! Cảm ơn, lữ khách.",
          "Còn một việc nữa — ta cần 5 khúc gỗ và 3 cây nấm để sửa lại mái tháp cổ.",
          "Rừng phía tây nên có đủ những gì ngươi cần.",
        ],
        onEnd: () => {
          state.inventory.crystal -= 3;
          state.questStage = 2;
          saveGame();
        },
      };
    }
    return {
      name: "Người Giữ Ký Ức",
      lines: [`Ta vẫn cần 3 viên tinh thể. Ngươi hiện có ${state.inventory.crystal}.`],
    };
  }
  if (state.questStage === 2) {
    if (state.inventory.wood >= 5 && state.inventory.mushroom >= 3) {
      return {
        name: "Người Giữ Ký Ức",
        lines: [
          "Hoàn hảo. Mái tháp sẽ đứng vững thêm một đời nữa.",
          "Ngươi biết không, mỗi mảnh ký ức ngươi nhặt được ngoài kia đều là một phần của Drift —",
          "dòng chảy đã từng kết nối cả nền văn minh này. Không ai biết nó lớn đến đâu.",
          "Hãy tiếp tục đi, tiếp tục lắng nghe. Ta tin ngươi sẽ tìm ra nhiều hơn những gì ta từng biết.",
        ],
        onEnd: () => {
          state.inventory.wood -= 5;
          state.inventory.mushroom -= 3;
          state.questStage = 3;
          saveGame();
        },
      };
    }
    return {
      name: "Người Giữ Ký Ức",
      lines: [`Ta cần 5 khúc gỗ và 3 cây nấm. Hiện ngươi có ${state.inventory.wood} gỗ, ${state.inventory.mushroom} nấm.`],
    };
  }
  return {
    name: "Người Giữ Ký Ức",
    lines: [
      "Câu chuyện của vùng đất này còn dài hơn những gì ta có thể kể.",
      "Cứ đi xa hơn nữa. Vẫn còn rất nhiều mảnh ký ức đang chờ được tìm thấy.",
    ],
  };
}

function elderDialogue() {
  const lines = [
    "Ta đã lang thang vùng đất này lâu hơn ta nhớ nổi.",
    "Có nơi tuyết rơi quanh năm, có nơi cát nóng bỏng chân. Mỗi vùng giữ một phần ký ức riêng.",
    "Nếu thấy tàn tích cổ, hãy lại gần và lắng nghe. Chúng vẫn còn muốn kể chuyện.",
  ];
  return { name: "Lữ khách già", lines };
}

// ---------------------------------------------------------------------
// 8. INPUT
// ---------------------------------------------------------------------
const keys = {};
let interactPressed = false;

window.addEventListener("keydown", (e) => {
  keys[e.key.toLowerCase()] = true;
  if (e.key.toLowerCase() === "e" || e.key === " ") interactPressed = true;
  if (e.key.toLowerCase() === "j") toggleJournal();
});
window.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });

// ---------------------------------------------------------------------
// 9. CANVAS / CAMERA
// ---------------------------------------------------------------------
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

// ---------------------------------------------------------------------
// 10. DIALOGUE SYSTEM
// ---------------------------------------------------------------------
let activeDialogue = null; // { name, lines, index, onEnd }
const dialogueBox = document.getElementById("dialogue-box");
const dialogueName = document.getElementById("dialogue-name");
const dialogueText = document.getElementById("dialogue-text");

function openDialogue(d) {
  activeDialogue = { ...d, index: 0 };
  dialogueBox.classList.remove("hidden");
  renderDialogueLine();
}
function renderDialogueLine() {
  dialogueName.textContent = activeDialogue.name;
  dialogueText.textContent = activeDialogue.lines[activeDialogue.index];
}
function advanceDialogue() {
  if (!activeDialogue) return;
  activeDialogue.index++;
  if (activeDialogue.index >= activeDialogue.lines.length) {
    dialogueBox.classList.add("hidden");
    if (activeDialogue.onEnd) activeDialogue.onEnd();
    activeDialogue = null;
    updateHUD();
  } else {
    renderDialogueLine();
  }
}

function showLorePopup(fragment) {
  openDialogue({ name: fragment.title, lines: [fragment.text] });
}

// ---------------------------------------------------------------------
// 11. JOURNAL (NHẬT KÝ)
// ---------------------------------------------------------------------
const journalOverlay = document.getElementById("journal-overlay");
const journalEntries = document.getElementById("journal-entries");
document.getElementById("journal-btn").addEventListener("click", toggleJournal);
document.getElementById("journal-close").addEventListener("click", toggleJournal);

function toggleJournal() {
  journalOverlay.classList.toggle("hidden");
  if (!journalOverlay.classList.contains("hidden")) renderJournal();
}
function renderJournal() {
  if (state.journal.length === 0) {
    journalEntries.innerHTML = `<div class="journal-empty">Chưa có ký ức nào được tìm thấy. Hãy khám phá tàn tích cổ rải rác khắp vùng đất.</div>`;
    return;
  }
  journalEntries.innerHTML = state.journal
    .map((f) => `<div class="journal-entry"><span class="entry-title">${f.title}</span>${f.text}</div>`)
    .join("");
}

// ---------------------------------------------------------------------
// 12. HUD
// ---------------------------------------------------------------------
function updateHUD() {
  document.getElementById("inv-flower").textContent = state.inventory.flower;
  document.getElementById("inv-wood").textContent = state.inventory.wood;
  document.getElementById("inv-crystal").textContent = state.inventory.crystal;
  document.getElementById("inv-mushroom").textContent = state.inventory.mushroom;
  document.getElementById("inv-lore").textContent = state.journal.length;

  const questBox = document.getElementById("quest-box");
  const questText = document.getElementById("quest-text");
  const questMessages = {
    0: "Hãy tìm Người Giữ Ký Ức trong làng để bắt đầu.",
    1: `Mang 3 viên tinh thể cho Người Giữ Ký Ức. (${state.inventory.crystal}/3)`,
    2: `Mang 5 gỗ & 3 nấm cho Người Giữ Ký Ức. (${state.inventory.wood}/5 gỗ, ${state.inventory.mushroom}/3 nấm)`,
    3: "Tiếp tục khám phá — còn nhiều mảnh ký ức đang chờ.",
  };
  questText.textContent = questMessages[state.questStage] ?? "";
  questBox.classList.remove("hidden");

  const clock = document.getElementById("clock-text");
  const hour = Math.floor(state.timeOfDay * 24);
  const icon = state.timeOfDay > 0.25 && state.timeOfDay < 0.75 ? "☀️" : "🌙";
  document.querySelector("#clock").firstChild.textContent = icon + " ";
  clock.textContent = `Ngày ${state.dayCount} — ${hour}:00`;
}

// ---------------------------------------------------------------------
// 13. SAVE / LOAD
// ---------------------------------------------------------------------
function saveGame() {
  const data = {
    seed: WORLD_SEED,
    player: state.player,
    inventory: state.inventory,
    collected: Array.from(state.collected),
    journal: state.journal,
    questStage: state.questStage,
    dayCount: state.dayCount,
    timeOfDay: state.timeOfDay,
  };
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch (e) {
    console.warn("Không thể lưu game:", e);
  }
}

function loadGame() {
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) return false;
  try {
    const data = JSON.parse(raw);
    WORLD_SEED = data.seed;
    state.player = data.player;
    state.inventory = data.inventory;
    state.collected = new Set(data.collected);
    state.journal = data.journal;
    state.questStage = data.questStage;
    state.dayCount = data.dayCount;
    state.timeOfDay = data.timeOfDay;
    return true;
  } catch (e) {
    console.warn("Save hỏng, bỏ qua:", e);
    return false;
  }
}

// ---------------------------------------------------------------------
// 14. START SCREEN
// ---------------------------------------------------------------------
const startOverlay = document.getElementById("start-overlay");
const seedInput = document.getElementById("seed-input");
const continueBtn = document.getElementById("continue-btn");

if (localStorage.getItem(SAVE_KEY)) {
  continueBtn.classList.remove("hidden");
}

document.getElementById("start-btn").addEventListener("click", () => {
  const raw = seedInput.value.trim();
  WORLD_SEED = raw ? hashStringToInt(raw) : Math.floor(Math.random() * 1000000);
  startOverlay.classList.add("hidden");
  updateHUD();
  requestAnimationFrame(loop);
});

continueBtn.addEventListener("click", () => {
  loadGame();
  startOverlay.classList.add("hidden");
  updateHUD();
  requestAnimationFrame(loop);
});

function hashStringToInt(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

// ---------------------------------------------------------------------
// 15. TƯƠNG TÁC (nhặt đồ, nói chuyện NPC, đọc tàn tích)
// ---------------------------------------------------------------------
function tileWorldPos(wx, wy) { return { x: wx * TILE + TILE / 2, y: wy * TILE + TILE / 2 }; }

function findNearestInteractable() {
  const pw = { x: state.player.x, y: state.player.y };
  const RANGE = TILE * 1.1;
  let nearest = null, nearestDist = Infinity;

  for (const npc of NPCS) {
    const p = tileWorldPos(npc.wx, npc.wy);
    const d = Math.hypot(p.x - pw.x, p.y - pw.y);
    if (d < RANGE && d < nearestDist) { nearest = { kind: "npc", ref: npc }; nearestDist = d; }
  }

  const pcx = Math.floor(state.player.x / TILE / CHUNK_SIZE);
  const pcy = Math.floor(state.player.y / TILE / CHUNK_SIZE);
  for (let cx = pcx - 1; cx <= pcx + 1; cx++) {
    for (let cy = pcy - 1; cy <= pcy + 1; cy++) {
      const chunk = generateChunk(cx, cy);
      for (const obj of chunk.objects) {
        if (state.collected.has(obj.id)) continue;
        const p = tileWorldPos(obj.wx, obj.wy);
        const d = Math.hypot(p.x - pw.x, p.y - pw.y);
        if (d < RANGE && d < nearestDist) { nearest = { kind: "obj", ref: obj }; nearestDist = d; }
      }
    }
  }
  return nearest;
}

function handleInteract() {
  if (activeDialogue) { advanceDialogue(); return; }
  if (!journalOverlay.classList.contains("hidden")) return;

  const target = findNearestInteractable();
  if (!target) return;

  if (target.kind === "npc") {
    const d = target.ref.id === "keeper" ? keeperDialogue() : elderDialogue();
    openDialogue(d);
    return;
  }

  const obj = target.ref;
  if (obj.type === "ruin") {
    const fragment = LORE_FRAGMENTS[obj.loreIndex];
    state.collected.add(obj.id);
    state.journal.push(fragment);
    showLorePopup(fragment);
  } else {
    const resourceMap = { flower: "flower", tree: "wood", mushroom: "mushroom", crystal: "crystal" };
    const key = resourceMap[obj.type];
    if (key) state.inventory[key]++;
    state.collected.add(obj.id);
  }
  saveGame();
  updateHUD();
}

// ---------------------------------------------------------------------
// 16. UPDATE LOOP (di chuyển, thời gian)
// ---------------------------------------------------------------------
let lastTime = performance.now();
let saveTimer = 0;

function update(dt) {
  if (!activeDialogue && journalOverlay.classList.contains("hidden")) {
    let dx = 0, dy = 0;
    if (keys["w"] || keys["arrowup"]) dy -= 1;
    if (keys["s"] || keys["arrowdown"]) dy += 1;
    if (keys["a"] || keys["arrowleft"]) dx -= 1;
    if (keys["d"] || keys["arrowright"]) dx += 1;

    state.player.moving = dx !== 0 || dy !== 0;
    if (state.player.moving) {
      const len = Math.hypot(dx, dy);
      dx /= len; dy /= len;
      if (Math.abs(dx) > Math.abs(dy)) state.player.facing = dx > 0 ? "right" : "left";
      else state.player.facing = dy > 0 ? "down" : "up";

      const nx = state.player.x + dx * state.player.speed * dt;
      const ny = state.player.y + dy * state.player.speed * dt;

      const tType = getTileAt(Math.floor(nx / TILE), Math.floor(state.player.y / TILE));
      if (!isSolid(tType)) state.player.x = nx;
      const tType2 = getTileAt(Math.floor(state.player.x / TILE), Math.floor(ny / TILE));
      if (!isSolid(tType2)) state.player.y = ny;
    }
  }

  if (interactPressed) { handleInteract(); interactPressed = false; }

  state.timeOfDay += dt / DAY_LENGTH_SEC;
  if (state.timeOfDay >= 1) { state.timeOfDay -= 1; state.dayCount++; }

  saveTimer += dt;
  if (saveTimer > 5) { saveGame(); saveTimer = 0; }
}

// ---------------------------------------------------------------------
// 17. RENDER
// ---------------------------------------------------------------------
function tileShade(wx, wy, base) {
  const variant = hashCoord(wx, wy, WORLD_SEED + 99999) > 0.5 ? 0 : 1;
  return TILE_COLORS[base][variant];
}

function render() {
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const camX = state.player.x - w / 2;
  const camY = state.player.y - h / 2;

  const startTileX = Math.floor(camX / TILE) - 1;
  const endTileX = Math.ceil((camX + w) / TILE) + 1;
  const startTileY = Math.floor(camY / TILE) - 1;
  const endTileY = Math.ceil((camY + h) / TILE) + 1;

  // vẽ tile
  for (let wy = startTileY; wy <= endTileY; wy++) {
    for (let wx = startTileX; wx <= endTileX; wx++) {
      const t = getTileAt(wx, wy);
      ctx.fillStyle = tileShade(wx, wy, t);
      ctx.fillRect(Math.round(wx * TILE - camX), Math.round(wy * TILE - camY), TILE, TILE);
    }
  }

  // vẽ objects (chunk quanh camera)
  const pcx = Math.floor(camX / TILE / CHUNK_SIZE);
  const pcy = Math.floor(camY / TILE / CHUNK_SIZE);
  const drawList = [];

  for (let cx = pcx - 1; cx <= pcx + 2; cx++) {
    for (let cy = pcy - 1; cy <= pcy + 2; cy++) {
      const chunk = generateChunk(cx, cy);
      for (const obj of chunk.objects) {
        if (state.collected.has(obj.id)) continue;
        drawList.push({ wx: obj.wx, wy: obj.wy, sprite: SPRITES[obj.type] });
      }
    }
  }
  for (const npc of NPCS) drawList.push({ wx: npc.wx, wy: npc.wy, sprite: SPRITES[npc.sprite] });

  drawList.push({ wx: null, wy: null, isPlayer: true });
  drawList.sort((a, b) => {
    const ay = a.isPlayer ? state.player.y : a.wy * TILE;
    const by = b.isPlayer ? state.player.y : b.wy * TILE;
    return ay - by;
  });

  for (const item of drawList) {
    if (item.isPlayer) {
      const bob = state.player.moving ? Math.sin(performance.now() / 90) * 2 : 0;
      drawSprite(ctx, SPRITES.player.art, SPRITES.player.palette,
        state.player.x - camX - 16, state.player.y - camY - 34 + bob, 4);
    } else {
      const p = tileWorldPos(item.wx, item.wy);
      const s = item.sprite;
      const px = s.art[0].length <= 4 ? 6 : 4;
      drawSprite(ctx, s.art, s.palette, p.x - camX - (s.art[0].length * px) / 2, p.y - camY - s.art.length * px + 8, px);
    }
  }

  // chu kỳ ngày đêm — lớp phủ màu
  const t = state.timeOfDay;
  const darkness = Math.max(0, Math.cos((t - 0.5) * Math.PI * 2)) * -1 + 1; // 0 ban ngày, ~1.6 nửa đêm
  const alpha = Math.min(0.65, Math.max(0, (darkness - 0.6) * 0.55));
  if (alpha > 0.01) {
    ctx.fillStyle = `rgba(10, 12, 40, ${alpha.toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }

  // gợi ý tương tác
  const target = findNearestInteractable();
  if (target && !activeDialogue) {
    ctx.fillStyle = "#f4e9d8";
    ctx.font = "13px monospace";
    ctx.textAlign = "center";
    const p = target.kind === "npc" ? tileWorldPos(target.ref.wx, target.ref.wy) : tileWorldPos(target.ref.wx, target.ref.wy);
    ctx.fillText("Nhấn E", p.x - camX, p.y - camY - 46);
  }
}

// ---------------------------------------------------------------------
// 18. GAME LOOP
// ---------------------------------------------------------------------
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  render();
  updateHUDLight();
  requestAnimationFrame(loop);
}

// cập nhật đồng hồ mỗi frame nhưng phần còn lại của HUD chỉ khi cần
let clockAccum = 0;
function updateHUDLight() {
  clockAccum++;
  if (clockAccum % 20 === 0) updateHUD();
}

// lưu khi rời trang
window.addEventListener("beforeunload", saveGame);
