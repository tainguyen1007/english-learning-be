# English Learning Backend

REST API cho ứng dụng học tiếng Anh: đăng ký/đăng nhập bằng JWT, quản lý khóa học → chương → bài học, ghi danh, theo dõi tiến độ học và upload ảnh (avatar, thumbnail khóa học) lên Cloudinary.

**Công nghệ:** Node.js, Express 5, MongoDB (Mongoose 9), JWT (HS256), bcrypt, Multer, Cloudinary.

## Yêu cầu

- Node.js 18 trở lên (khuyến nghị bản LTS mới nhất)
- MongoDB chạy dưới dạng
- Tài khoản Cloudinary (không bắt buộc, chỉ cần cho các API upload ảnh)

## Chạy local

1. Cài dependency:
   ```bash
   npm ci
   ```
2. Tạo file môi trường từ mẫu:
   ```bash
   cp .env.example .env        # macOS/Linux
   copy .env.example .env      # Windows
   ```
3. Điền các biến trong `.env` (xem bảng bên dưới). Tối thiểu cần `MONGODB_URL` và `JWT_SECRET` (chuỗi ngẫu nhiên **ít nhất 32 ký tự**), ví dụ tạo bằng:
   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
4. Khởi động server:
   ```bash
   npm run dev   # tự reload bằng nodemon
   npm start     # chạy thường
   ```
5. Kiểm tra: `GET http://localhost:3001/health` → `{"status":"ok"}`.

Backend mặc định chạy cổng **3001** để không trùng với frontend Next.js ở cổng 3000.

### Tạo tài khoản admin

API đăng ký công khai chỉ tạo tài khoản `student`. Để tạo admin đầu tiên:

```bash
# macOS/Linux
ADMIN_EMAIL=admin@example.com ADMIN_USERNAME=admin ADMIN_PASSWORD='mat-khau-du-manh' node scripts/create-admin.js
```

```powershell
# Windows PowerShell
$env:ADMIN_EMAIL="admin@example.com"; $env:ADMIN_USERNAME="admin"; $env:ADMIN_PASSWORD="mat-khau-du-manh"; node scripts/create-admin.js
```

Mật khẩu phải dài 12 ký tự trở lên (tối đa 72 byte). Script không ghi đè nếu email đã tồn tại. Sau đó admin có thể tạo/đổi vai trò người dùng khác qua API `/users`.

## Biến môi trường

| Biến                    | Bắt buộc | Mặc định                | Mô tả                                    |
| ----------------------- | -------- | ----------------------- | ---------------------------------------- |
| `PORT`                  |          | `3001`                  | Cổng HTTP                                |
| `MONGODB_URL`           | ✔        |                         | Chuỗi kết nối MongoDB                    |
| `JWT_SECRET`            | ✔        |                         | Khóa ký JWT, tối thiểu 32 ký tự          |
| `CLIENT_ORIGIN`         |          | `http://localhost:3000` | Origin frontend được phép gọi API (CORS) |
| `CLOUDINARY_CLOUD_NAME` |          |                         | Cloudinary cloud name                    |
| `CLOUDINARY_API_KEY`    |          |                         | Cloudinary API key                       |
| `CLOUDINARY_API_SECRET` |          |                         | Cloudinary API secret — chỉ để ở backend |
| `CLOUDINARY_FOLDER`     |          | `english-learning`      | Thư mục gốc lưu ảnh trên Cloudinary      |

Nếu thiếu một trong ba biến Cloudinary đầu, các API upload ảnh trả về `503` còn phần còn lại vẫn hoạt động bình thường.

## Scripts

| Lệnh                           | Mô tả                                               |
| ------------------------------ | --------------------------------------------------- |
| `npm start`                    | Chạy server                                         |
| `npm run dev`                  | Chạy server với nodemon                             |
| `npm test`                     | Chạy unit test bằng `node:test` (không cần MongoDB) |
| `node scripts/create-admin.js` | Tạo tài khoản admin                                 |
# english-learning-be
