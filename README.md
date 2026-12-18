# Brian Desktop Pet

<p align="center">
  <img src="docs/preview.png" width="280" alt="Brian desktop pet" />
</p>

Desktop pet Brian (mèo mặc hoodie ngồi gõ phím) cho Windows, xây dựng bằng Electron + Three.js.
Model 3D lấy từ `scene.glb` của bạn và được nhúng sẵn vào `brianModelData.js` nên chạy không cần file model rời.

## Tính năng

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

## Yêu cầu

- Windows 10/11 x64
- Node.js >= 22.12 và npm

## Cài đặt và chạy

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

## Đóng gói thành file .exe

```bash
npm run dist
```

Kết quả: `dist/Brian-1.0.0-portable.exe` (bản portable x64, không cần cài đặt).

Lưu ý:

- File chưa ký số nên Windows SmartScreen có thể cảnh báo trên máy khác; chọn **More info → Run anyway**.
- Bản portable giải nén Electron vào `%TEMP%` mỗi lần chạy nên lần đầu khởi động có thể chậm vài chục giây.

## Cấu trúc dự án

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

## Ghi chú khi đưa lên GitHub

- `node_modules/` và `dist/` đã nằm trong `.gitignore`; không commit file build.
- Nếu muốn chia sẻ file `.exe`, tạo GitHub Release và đính kèm `Brian-1.0.0-portable.exe`.
- Dự án chưa có giấy phép (LICENSE); thêm nếu bạn muốn công khai theo điều khoản cụ thể.
