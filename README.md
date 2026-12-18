# Brian Desktop Pet

<p align="center">
  <img src="docs/preview.png" width="280" alt="Brian desktop pet" />
</p>

<p align="center">
  <a href="https://github.com/duyphungo1080/brian-pet/releases/latest"><b>⬇️ Download for Windows</b></a>
  &nbsp;·&nbsp;
  <a href="#tiếng-việt">Tiếng Việt</a>
  &nbsp;·&nbsp;
  <a href="#english">English</a>
</p>

## Tiếng Việt

Desktop pet Brian (mèo mặc hoodie ngồi gõ phím) cho Windows, xây dựng bằng Electron + Three.js.
Model 3D lấy từ `scene.glb` của bạn và được nhúng sẵn vào `brianModelData.js` nên chạy không cần file model rời.

Bản portable mới nhất: [Releases](https://github.com/duyphungo1080/brian-pet/releases/latest).

### Tính năng

- Cửa sổ trong suốt, không viền, luôn nổi trên các ứng dụng khác, ẩn khỏi taskbar.
- Kéo chuột trái để di chuyển; kích thước và vị trí do bảng **Chỉnh sửa Brian** điều khiển, không tự phóng to khi nhấn/kéo.
- Chuột phải mở menu nhỏ: **Chỉnh sửa Brian…** và **Thoát**.
- Phản ứng với bàn phím/chuột toàn hệ thống:
  - Chỉ dùng bàn phím: hai tay gõ xen kẽ.
  - Chỉ dùng chuột: tay phải và chuột máy tính theo con trỏ, nhấn chuột để "click".
  - Dùng cả hai: tay trái gõ, tay phải điều khiển chuột.
  - Không có thao tác 5 giây: gật đầu và vẫy đuôi.
- Bảng chỉnh sửa: kích thước 50%–200%, vị trí X/Y, căn giữa, đặt lại; tự lưu cài đặt.
- Bản portable `.exe` chạy độc lập, không hiện cửa sổ console.

### Yêu cầu

- Windows 10/11 x64
- Node.js >= 22.12 và npm

### Cài đặt và chạy

```bash
npm install
npm start
```

Mở bảng chỉnh sửa:

```bash
npm run settings
```

Hoặc chuột phải lên Brian chọn **Chỉnh sửa Brian…**.

Cài đặt được lưu tại `%APPDATA%\Brian\brian-settings.json`.

### Đóng gói thành file .exe

```bash
npm run dist
```

Kết quả: `dist/Brian-1.0.0-portable.exe` (bản portable x64, không cần cài đặt).

Lưu ý:

- File chưa ký số nên Windows SmartScreen có thể cảnh báo trên máy khác; chọn **More info → Run anyway**.
- Bản portable giải nén Electron vào `%TEMP%` mỗi lần chạy nên lần đầu khởi động có thể chậm vài chục giây.

### Cấu trúc dự án

| File | Vai trò |
| --- | --- |
| `main.js` | Tiến trình chính: cửa sổ pet, cửa sổ cài đặt, kéo thả, menu chuột phải, lưu cài đặt |
| `preload.js`, `settingsPreload.js` | Cầu nối IPC an toàn cho renderer |
| `index.html`, `renderer.js` | Scene Three.js, tải model, animation và phản ứng input |
| `brianModel.js`, `brianModelData.js` | Loader và dữ liệu glTF nhúng từ `scene.glb` |
| `inputTracker.js` | Theo dõi bàn phím/chuột toàn cục bằng `uiohook-napi` |
| `settings.html`, `settings.js` | Giao diện bảng chỉnh sửa kích thước/vị trí |
| `build/icon.png` | Icon ứng dụng dùng khi đóng gói |
| `docs/preview.png` | Ảnh xem trước trong README |
| `dist/` | Kết quả build (không đưa lên Git) |

### Giấy phép

MIT © 2026 DuyPhu Ngoo. Xem [LICENSE](LICENSE).

## English

Brian is a Windows desktop pet — a cat in a hoodie typing at a keyboard — built with Electron and Three.js.
The 3D model came from `scene.glb` and is embedded in `brianModelData.js`, so the app runs without any external model file.

Download the latest portable build from [Releases](https://github.com/duyphungo1080/brian-pet/releases/latest).

### Features

- Transparent, frameless, always-on-top window hidden from the taskbar.
- Drag with the left mouse button to move Brian; size and position are controlled by the **Edit Brian** panel, and he never scales up when clicked or dragged.
- Right-click opens a small menu: **Edit Brian…** and **Quit**.
- Global keyboard and mouse reactions:
  - Keyboard only: both arms type alternately.
  - Mouse only: the right arm and the on-screen mouse follow the cursor; clicking presses the mouse.
  - Both keyboard and mouse: the left arm types while the right arm controls the mouse.
  - Idle for 5 seconds: head nod and tail sway.
- Edit panel: 50%–200% scale, X/Y position, center, reset; settings are saved automatically.
- Standalone portable `.exe` with no console window.

### Requirements

- Windows 10/11 x64
- Node.js >= 22.12 and npm

### Install and run

```bash
npm install
npm start
```

Open the edit panel:

```bash
npm run settings
```

Or right-click Brian and choose **Edit Brian…**.

Settings are stored in `%APPDATA%\Brian\brian-settings.json`.

### Build the portable .exe

```bash
npm run dist
```

Output: `dist/Brian-1.0.0-portable.exe` (portable x64 build, no installation required).

Notes:

- The executable is unsigned, so Windows SmartScreen may warn on other machines; choose **More info → Run anyway**.
- The portable build extracts Electron into `%TEMP%` on every launch, so the first start may take a few dozen seconds.

### Project structure

| File | Purpose |
| --- | --- |
| `main.js` | Main process: pet window, settings window, dragging, context menu, settings persistence |
| `preload.js`, `settingsPreload.js` | Secure IPC bridges for the renderers |
| `index.html`, `renderer.js` | Three.js scene, model loading, animation and input reactions |
| `brianModel.js`, `brianModelData.js` | Loader and embedded glTF data converted from `scene.glb` |
| `inputTracker.js` | Global keyboard/mouse tracking via `uiohook-napi` |
| `settings.html`, `settings.js` | Edit panel UI for size and position |
| `build/icon.png` | Application icon used for packaging |
| `docs/preview.png` | Preview image used in this README |
| `dist/` | Build output (not committed) |

### License

MIT © 2026 DuyPhu Ngoo. See [LICENSE](LICENSE).
