# Sick Lab — Handoff cho Claude Code

> Tài liệu bàn giao từ cuộc trò chuyện với Claude (08/12/2026). Mục tiêu: build lại bộ công cụ thiết kế
> "D Tools" (https://light-stroke-rail.vercel.app/tools/) thành một dự án mới tên **Sick Lab**, giao diện
> phong cách **phòng thí nghiệm / dự án thử nghiệm, premium, LIGHT MODE, không bo góc, có grid line và pattern**.

---

## 1. Bối cảnh & quyết định đã chốt

| Hạng mục | Quyết định |
|---|---|
| Tên sản phẩm | **Sick Lab** (thay cho "D Tools" ở mọi chỗ: logo, header, title, meta) |
| Theme | **Chỉ Light mode.** Không làm dark mode. |
| Góc | **Không bo góc** ở bất kỳ đâu trong UI (`border-radius: 0`). Chấm tròn UI (swatch, toggle knob, preset) → ô vuông. Chỉ artwork trên canvas mới được tròn. |
| Chiều sâu | **Không đổ bóng.** Phân tầng bằng viền hairline 1px + nền khác tông. |
| Texture | **Grid line + pattern** làm nền (lưới mảnh, chấm, gạch chéo, dấu "+" ở góc, thước đo, mã thí nghiệm). |
| Font | Thân: **Geist** (tiêu đề tracking âm). Nhãn/thông số: **Geist Mono, IN HOA**, letter-spacing ~4%. (Site gốc dùng Neue Montreal — không bắt buộc.) |
| Accent | Cam tín hiệu `#FF4A1C` (dùng rất tiết kiệm: trạng thái, con trỏ, đánh dấu active). Xanh điện `#2F4BFF` cho artwork/Screen. |

---

## 2. Site gốc làm được gì (kết quả quét)

Dashboard `/tools/` liệt kê 6 công cụ (lọc theo Motion / Grids / Generative / Typography, sắp xếp Recently used / Name A–Z / Most opened, tìm kiếm Ctrl K, yêu thích). Sidebar: Dashboard, My favourites, All tools, Brand guidelines (đang "Coming soon"), Grid explorer, Collections có đếm số.

| Tool | URL gốc | Chức năng chính | Xuất file |
|---|---|---|---|
| **Lightrails** | `/?fx=0` | Họa tiết ánh sáng chuyển động. ~40 mode (perspective fan, rays, tunnel, spiral, petal, cube 3D, ribbon, ASCII rain, number, converge, comb, coil, shape shifter, path echo…). Chỉnh: lines (count, core heat, stroke width, outer edge, centre seam), gradient run (speed/stretch/spread/jitter), timing (period, lifetime, easing), look (grain, blur, glow), effects (dither ordered/halftone/noise, glass). 20+ template bố cục (poster, 9 slide deck, banner, site hero, report cover, release note…), gõ chữ trực tiếp lên card. Lưu preset, theme preset. | Image PNG/JPG/WebP 1080→6K · Video MP4/WebM 720p→4K, 24/30/60fps, loop/3/6/10s, quality · Sequence (ghép nhiều card thành 1 video) · GIF 360–1080 · Settings JSON · "Copy for Figma" (soon) |
| **Linerails** | `/?fx=51` | Cùng studio, preset lưới: chip, converge, globe, cymatics, rings, grid, wormhole, morph, field, dipole, scroll, orbits, draw, coil. Thông số: bend at, chips across, chip size, line ink, line weight, nodes per line, node size; bảng màu 2 tông. | như Lightrails |
| **ASCII** | `/?fx=28` | Cùng studio, preset ascii rain, checkmate; cells, blob scale, rain speed. | như Lightrails |
| **MacBook Pro Type** | `/alphabet.html` | Dựng font A–Z, 0–9 bằng sọc ánh sáng. Toolbar: test word, lines, white, line contrast, columns, guides, engine (Outline / PRO engine), line strokes, hover glow, replay intro, copy code, reset all. Editor từng chữ: corners, width, one/two columns, lean, split/delete piece, head tail / foot tail (Auto/On/Off), gap, crossbar, nét ╲ ╱. Undo/redo, tự lưu. | Copy code |
| **Logo Grid Motion** | `/logo-grid/` | Upload SVG hoặc vẽ bằng Pen → animate guides, anchors, handles, outline, fill. Mode Default / Lines-Circle / Pen / Measure; duration; khung 4:5, 1:1, 16:9, 9:16; layers; guide types (circles, lines, horizontals, verticals, diagonals, tangents, grid, hatch, shade); timing (stagger, hold, order); camera keyframes (zoom, angle, pan); snapping; màu & kiểu node. Trang Community (sắp mở). | Animated SVG |
| **Inflate (Beta)** | `/inflate/` | SVG / 1 chữ cái (15 font) / vẽ tay → vật thể vải phồng 3D. 16 chất liệu (twill, cotton, knit, mesh, velvet, foil, fleece, clay, satin, rubber, fur…), quilting (rings/lines/grid/radial/SVG), nhiều mảnh may/đẩy nhau, ánh sáng, sway loop, template quảng cáo. | PNG 2048/4096 (nền trong suốt) · **GLB 3D** · WebM (multiply, sway loop) |

**Tài khoản & giá:** đăng nhập Google (đồng ý Terms, 18+). Free: có watermark, giới hạn tải theo ngày. Pro: không watermark, không giới hạn, mở 4K/video/GIF, mọi tool mới. Thanh toán Dodo Payments. Giá đọc được trong mã nguồn (không hiển thị trên UI): **$5/tháng hoặc $48/năm**; mã còn nhắc gói early access "$5 trả một lần" → giá có thể đang thay đổi.

---

## 3. Design tokens (Light)

```css
:root {
  /* surfaces */
  --bg:            #EDEDE8;  /* nền app, giấy ngà */
  --surface:       #F8F8F4;  /* panel, card, header */
  --subtle:        #E4E4DE;  /* nền segmented, track slider, tile */
  --border:        #D3D3CC;  /* hairline 1px */
  --canvas-wrap:   #E2E2DC;  /* vùng ngoài canvas / section */

  /* text */
  --ink:           #0B0B0C;
  --muted:         #76767A;
  --on-ink:        #F8F8F4;  /* chữ trên nền ink (nút primary) */

  /* brand / art */
  --accent:        #FF4A1C;  /* cam tín hiệu – dùng tiết kiệm */
  --blue:          #2F4BFF;
  --blue-soft:     #B9CCFF;
  --navy:          #05051A;  /* nền artwork tối */
  --pink:          #F4C4E8;

  /* grid & pattern */
  --grid:          rgb(11 11 12 / 0.055);
  --grid-strong:   rgb(11 11 12 / 0.12);

  /* flow diagram */
  --flow-screen:   #E3E7FF;
  --flow-action:   #F8F8F4;
  --flow-decision: #F3EEDA;
  --flow-outcome:  #E1F1E6;

  --radius: 0px;          /* KHÔNG bo góc */
  --hairline: 1px solid var(--border);
}
```

**Typography**
- Display (H1 "Explore tools"): Geist Medium 40–56px, letter-spacing −4%.
- Title (card, panel): Geist Medium 15–18px, −2%.
- Body: Geist Regular 13–14px.
- Label / value / tag / tab / kicker: **Geist Mono 10–11px, UPPERCASE, letter-spacing 4%**, màu `--muted`.
- Số liệu slider hiển thị trong thanh đen (`--ink`) với chữ `--on-ink`, Geist Mono.

---

## 4. Grid line & pattern (đặc trưng "lab")

Áp dụng ở mức nền, rất nhạt, không cạnh tranh với nội dung:

1. **Lưới nền toàn trang**: minor 8px (rất nhạt, tùy chọn), cell 40px `--grid`, major 200px `--grid-strong`.
2. **Dot grid**: chấm 1px mỗi 16px trong vùng hero của Dashboard và khu canvas studio.
3. **Hatch 45°**: sọc chéo 1px cách 6px cho vùng trống, placeholder, vùng bị khóa (Pro), thanh cuộn.
4. **Crosshair "+"**: dấu cộng 9×9px ở 4 góc của panel/card/canvas (đặt lệch ra ngoài 4px).
5. **Thước đo**: tick mỗi 10px, tick dài mỗi 50px, số mỗi 100px, dọc cạnh trên và trái canvas.
6. **Meta thí nghiệm**: các nhãn mono như `EXP—01`, `BUILD 2026.12`, `X 0420 · Y 0210`, `FIG. 03`, `06 TOOLS`, đánh số card `01–06`. Đặt ở header, góc canvas, footer status bar.
7. **Status bar** dưới cùng (24px, mono 10px): `SICK LAB / EXP—01 · READY · 4K · 30FPS · 2160×3648`.

```css
.bg-grid {
  background-image:
    linear-gradient(var(--grid-strong) 1px, transparent 1px),
    linear-gradient(90deg, var(--grid-strong) 1px, transparent 1px),
    linear-gradient(var(--grid) 1px, transparent 1px),
    linear-gradient(90deg, var(--grid) 1px, transparent 1px);
  background-size: 200px 200px, 200px 200px, 40px 40px, 40px 40px;
}
.bg-dots {
  background-image: radial-gradient(var(--grid-strong) 1px, transparent 1px);
  background-size: 16px 16px;
}
.bg-hatch {
  background-image: repeating-linear-gradient(45deg, var(--grid-strong) 0 1px, transparent 1px 6px);
}
.crosshair::before, .crosshair::after { /* vẽ dấu + ở góc bằng 2 đường 1px */ }
```

---

## 5. Component (đã dựng trong Figma, cần làm lại bằng code)

| Component | Variant / props |
|---|---|
| `Icon` | ~26 icon kiểu lucide 16px, stroke 2: search, star, user, download, heart, arrow-up-right, grid, folder, chevron-down, undo, redo, reset, upload, x, zap (logo), play, book, hash, lock, check, more, pen, sparkles, type, share, google |
| `Button` | style: primary (nền ink, chữ on-ink) / secondary (surface + hairline) / ghost · props: label, icon?, showIcon |
| `NavItem` | state: default / active (nền subtle) · label, icon, count?, showCount |
| `Tag` | label (mono uppercase, nền subtle) |
| `Tab` / `Segmented` | state default / active (active = nền surface + hairline, không shadow) |
| `SliderRow` | label (mono), value (mono, trong thanh fill màu ink), track subtle |
| `Toggle` | on / off — **vuông**, knob vuông |
| `SectionHeader` | chevron + title mono uppercase (collapsible) |
| `Input` | placeholder, icon? |
| `ToolCard` | preview (gradient/artwork), title, description, tag, nút favourite, nút open ↗, số thứ tự 01–06 |
| `LetterTile` | glyph A–Z / 0–9, nền navy, chữ gradient trắng→xanh, index nhỏ góc trái |
| `FlowNode` | type: screen / action (viền đứt) / decision / outcome · kind label, title, subtitle |

---

## 6. Màn hình (1440 × 1024)

1. **01 · Dashboard**: sidebar 280px (logo Sick Lab, nav, Collections có đếm) + main panel (top bar: tiêu đề, search Ctrl K, Rate, Login). H1 "Explore tools", segmented category, sort "Recently used" + chuyển grid/list, lưới 3×2 ToolCard.
2. **02 · Lightrails Studio**: header (logo, tên tool, undo/redo/reset, more, Sign in, Roadmap, **Export**). Panel trái "Looks" 280px (My presets + Save, Theme presets 8 ô, Templates 3×3). Canvas giữa 4:5 (tag "Perspective fan"). Panel phải "Rails" 320px (SHAPE dropdown motion + base width/flare span/flare curve; LINES; GRADIENT RUN; TIMING). Thanh dưới canvas: preset card dropdown, "All cards", toggle UI.
3. **03 · Export dialog**: popover 380px dưới nút Export. Tabs Image / **Video** / Sequence / GIF / Settings. Rows: Format, Shape, Size, Frame rate, Length, Quality (segmented). Note "Seamless loop…", meta `2160 × 3648 · 30 fps · 3.6 s · ≈ 13 MB`, nút "Export MP4".
4. **04 · Sign in & Pro**: Dashboard + scrim 35% + modal 440px: icon khóa, "Unlock Sick Lab Pro", Monthly / Yearly (Save 20%), "$5 / month", 4 quyền lợi có check, checkbox Terms, "Continue with Google", dòng Dodo Payments.
5. **05 · MacBook Pro Type**: toolbar 2 hàng (test word, sliders, guides, engine, copy code, reset, rate, login, replay intro). Lưới 9×4 LetterTile (H đang chọn). Panel "Letter editor" 320px.
6. **06 · Inflate**: header có ratio 4:5, "Inflate again", Sign in, Export (menu: PNG 2048, PNG 4096, GLB, WebM ×2, toggle nền trong suốt). Panel trái Shape/Look/Draw: Samples 4×3, Upload/Paste SVG, One letter + font, spacing/bold. Canvas với vật thể cỏ 4 lá phồng + tag "Clover · Twill", "Inflating 10%". Prompt bar "Type one letter to inflate, or paste SVG code". Panel phải "Design": pressure, stretch, wrinkles, stiffness, seam pull, quilt, quality, quilting, pieces toggles.
7. **07 · Logo Grid Motion**: header segmented Play/Edit/Pen, Share, Login, "Download SVG". Panel trái: Upload logo SVG, motion mode, duration, frame ratio, mark scale, layers toggles. Canvas: lưới dựng hình (vòng tròn, đường chéo, anchor vuông, handle) quanh logo mark. Timeline: play, `1.2 s / 4.0 s`, track + camera keyframes. Panel phải: guide chips, timing, camera, colours.

---

## 7. User flow

```
Dashboard ──► Pick a tool ──► [Lightrails | Linerails | ASCII | MacBook Pro Type | Logo Grid Motion | Inflate]
         ──► Customise (templates, presets, sliders, colours, timing, camera)
         ──► Open Export (Image / Video / Sequence / GIF / SVG / GLB / JSON)
         ──► Signed in? ──No──► Sign in with Google (Terms 18+) ──┐
                  │Yes                                           │
                  ▼                                              ▼
              Pro plan? ──Yes──► Download file (4K, no mark, no limit) ──► Share & keep
                  │No                                    ▲  (share link, save preset, rate, Community soon)
                  ▼                                      │Now Pro
              Pro paywall ($5/mo · $48/yr) ──Upgrade──► Pay via Dodo Payments
                  │Maybe later
                  ▼
              Free download (watermark · daily limit · lower sizes)
```

---

## 8. Trạng thái file Figma

- File: https://www.figma.com/design/l4AnqWjJcZX2MU05LLGEje/Personal-Project (tài khoản phamvietquoc90@gmail.com, gói Starter).
- Page 1 có 3 section: **User flow** (`9:1040`), **Screens** (`5:23`: 7 màn), **Components** (`3:18`).
- Đã áp dụng: đổi tên Sick Lab, 0 bo góc (146 layer), bỏ shadow, chấm UI thành ô vuông, font Geist + Geist Mono uppercase.
- **Chưa xong** (bị chặn vì hết lượt gọi Figma MCP trên gói Starter): token vẫn đang ở **bảng màu tối** (mode tên "Dark"), section nền tối, chưa có grid/pattern. Muốn đồng bộ thì đổi Local variables theo bảng ở mục 3 (gói Starter chỉ cho 1 mode).
- Figma chỉ là tham chiếu; nguồn sự thật cho bản build là tài liệu này.

---

## 9. Gợi ý kỹ thuật (tùy chọn, không bắt buộc)

- Next.js (App Router) + TypeScript + Tailwind (map token ở mục 3 vào `theme.extend`, `borderRadius: { DEFAULT: '0' }`), font `geist` package (Geist + Geist Mono).
- Routes: `/` (dashboard), `/lightrails`, `/linerails`, `/ascii`, `/type`, `/logo-grid`, `/inflate`.
- Canvas art: WebGL/Canvas 2D cho Lightrails/Linerails/ASCII; SVG + GSAP/Web Animations cho Logo Grid; three.js cho Inflate (xuất GLB qua `GLTFExporter`).
- Export: `canvas.toBlob` (PNG/JPG/WebP), `MediaRecorder` hoặc WebCodecs (MP4/WebM), gif.js / gifenc (GIF).
- Bước đầu nên làm: design system + layout shell + Dashboard + Lightrails Studio (UI tĩnh, slider có state) → rồi mới đến engine render.

---

## 10. Prompt khởi động cho Claude Code

```
Đọc SICK_LAB_HANDOFF.md. Đây là spec cho dự án Sick Lab.
Hãy:
1. Khởi tạo project Next.js + TypeScript + Tailwind, cài font Geist & Geist Mono.
2. Dựng design system đúng mục 3–5: token light, radius = 0, không shadow, hairline,
   label mono uppercase, các utility pattern (.bg-grid, .bg-dots, .bg-hatch, crosshair, ruler).
3. Làm các component ở mục 5 kèm một trang /styleguide để xem.
4. Build màn 01 Dashboard và 02 Lightrails Studio theo mục 6 (UI + state, canvas tạm là
   gradient/SVG), có lưới nền và chi tiết meta thí nghiệm theo mục 4.
Chạy dev server, kiểm tra giao diện rồi báo lại trước khi làm các màn còn lại.
```
