# Vọng Âm Hoang Vu — Echoes of the Drift

Game phiêu lưu khám phá thế giới mở, pixel art, chill, thế giới sinh ngẫu nhiên
theo seed (đi mãi không hết), cốt truyện rời rạc ghép từ các "mảnh ký ức" rải
khắp bản đồ, có NPC/nhiệm vụ, chu kỳ ngày-đêm, và tự động lưu tiến trình.

100% JavaScript thuần + Canvas 2D, **không cần build, không cần npm, không
cần thư viện ngoài** — mở thẳng `index.html` là chạy.

## 1. Chạy thử trên máy bạn

Cách đơn giản nhất: bấm đúp vào `index.html`, trình duyệt sẽ mở game luôn.

Nếu trình duyệt chặn do chính sách file `://`, chạy 1 server tĩnh nhỏ:

```bash
# nếu có Python
python3 -m http.server 8000
# rồi mở http://localhost:8000

# hoặc nếu có Node
npx serve .
```

## 2. Điều khiển

- Di chuyển: `WASD` hoặc phím mũi tên
- Tương tác (nói chuyện / nhặt đồ / đọc tàn tích): `E` hoặc `Space`
- Mở nhật ký: `J`

## 3. Cấu trúc code (để bạn dễ mở rộng)

| File | Nội dung |
|---|---|
| `index.html` | khung giao diện, HUD, hộp thoại, màn hình bắt đầu |
| `style.css` | giao diện, màu sắc, layout |
| `game.js` | toàn bộ logic — chia thành 18 phần có đánh số, mỗi phần có comment |

Các phần chính trong `game.js` bạn sẽ hay đụng tới nhất khi mở rộng:

- **Mục 3 — `LORE_FRAGMENTS`**: mảng các mảnh cốt truyện. Cứ thêm object
  `{ title, text }` vào đây là thế giới sẽ tự rải thêm tàn tích chứa lore đó.
  Đây là chỗ dễ nhất để làm "cốt truyện rộng hơn" — viết càng nhiều mảnh,
  người chơi càng có nhiều thứ để khám phá.
- **Mục 4 — `SPRITES`**: pixel art được vẽ bằng ma trận ký tự (không cần file
  ảnh). Thêm 1 sprite mới = thêm 1 object mới với `art` (mảng chuỗi) và
  `palette` (map ký tự → mã màu).
- **Mục 6 — `objectForTile()`**: quyết định vật thể nào xuất hiện ở đâu dựa
  theo biome + xác suất băm. Thêm loại tài nguyên mới (vd: cá ở sông, thảo
  dược ở núi tuyết...) ở đây.
- **Mục 7 — `NPCS` + `keeperDialogue()`**: chuỗi nhiệm vụ hiện có 2 bước.
  Thêm `questStage` mới + đoạn hội thoại mới là bạn có nhiệm vụ tiếp theo
  trong chuỗi truyện. Có thể thêm NPC mới ở nơi khác (không chỉ trong làng)
  để mở rộng bản đồ nhiệm vụ.
- **Mục 17 — `render()`**: nếu muốn thêm hiệu ứng hình ảnh (particle, mưa,
  ánh sáng đuốc ban đêm...) thì sửa ở đây.

Vì thế giới sinh theo **seed cố định + hàm băm xác định**, mọi thứ luôn nhất
quán: quay lại 1 toạ độ, bạn sẽ luôn thấy đúng địa hình/vật thể đã thấy trước
đó (trừ khi đã nhặt rồi).

## 4. Đưa code lên GitHub

```bash
cd chillquest
git init
git add .
git commit -m "Vọng Âm Hoang Vu - initial commit"
git branch -M main
git remote add origin https://github.com/<username>/<ten-repo>.git
git push -u origin main
```

(Tạo repo trống trước trên github.com, KHÔNG tick "Add README" để tránh xung
đột khi push.)

## 5. Deploy — 3 lựa chọn, chọn 1 cái phù hợp nhất

Vì đây là game HTML/JS thuần (không backend, không build step), nơi tốt nhất
và **đơn giản nhất** là **GitHub Pages** — không cần rời khỏi GitHub. Nếu bạn
vẫn muốn dùng Render hoặc muốn có cộng đồng người chơi, xem thêm 2 lựa chọn
dưới.

### A. GitHub Pages (khuyên dùng — nhanh nhất, miễn phí, tích hợp sẵn)

1. Vào repo trên GitHub → tab **Settings** → mục **Pages** (khung bên trái).
2. Ở "Build and deployment" → **Source**: chọn **Deploy from a branch**.
3. **Branch**: chọn `main`, thư mục `/ (root)` → **Save**.
4. Đợi 1–2 phút, GitHub sẽ đưa cho bạn link dạng:
   `https://<username>.github.io/<ten-repo>/`
5. Xong — mỗi lần bạn `git push`, trang tự cập nhật.

### B. Render (Static Site) — đúng như bạn hỏi

1. Đăng nhập [render.com](https://render.com) bằng tài khoản GitHub.
2. **New** → **Static Site**.
3. Chọn repo `chillquest` bạn vừa push.
4. Cấu hình:
   - **Build Command**: để trống (không cần build)
   - **Publish directory**: `.` (thư mục gốc)
5. Bấm **Create Static Site**. Render build xong sẽ cho bạn link dạng
   `https://ten-app.onrender.com`.
6. Mỗi lần push code mới lên GitHub, Render tự deploy lại.

### C. itch.io — nếu muốn có người chơi thật, cộng đồng game indie/chill

itch.io là nền tảng chuyên cho game độc lập (indie), rất hợp với tinh thần
"game chill" bạn muốn — có trang riêng, ảnh bìa, mô tả, người chơi có thể
tìm thấy game của bạn qua tag "chill", "exploration", "pixel-art".

1. Nén toàn bộ 3 file (`index.html`, `style.css`, `game.js`) thành 1 file
   `.zip`.
2. Vào [itch.io](https://itch.io) → **Upload new project**.
3. Kind of project: chọn **HTML**.
4. Upload file `.zip`, tick ô **"This file will be played in the browser"**.
5. Điền tên, mô tả, ảnh bìa, tag (`chill`, `exploration`, `pixel-art`,
   `procedural`) → **Save & view page**.

Netlify hoặc Vercel cũng hoạt động y hệt cách B (kéo-thả thư mục hoặc kết nối
GitHub repo, không cần build command) nếu sau này bạn muốn thử.

## 5. Vài hướng phát triển tiếp theo để game "sâu" và "dài" hơn

- Thêm hệ thống chế tạo (crafting): dùng gỗ + đá để dựng lều, cầu, đèn lồng.
- Thêm nhiều làng/NPC ở xa để tạo mạng lưới nhiệm vụ rộng hơn.
- Thêm "sự kiện ban đêm": tàn tích phát sáng, quái vật hiền lành xuất hiện
  chỉ vào ban đêm (biến `state.timeOfDay` thành trigger).
- Thêm âm thanh nền chill (dùng thư viện `Tone.js` qua CDN nếu muốn).
- Thêm hệ thống la bàn/bản đồ mini để định hướng khi thế giới đã đi rất xa.

Chúc bạn build game vui vẻ! 🌿
