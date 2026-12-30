# Bài 02 - Một yêu cầu hỏng làm cả web tắt

## 1. Bảng kiểm thử trước khi sửa

Chạy `npm run server` và gửi các dữ liệu sai vào đường đặt lịch (`POST /api/bookings`) và hủy lịch (`PATCH /api/bookings/1/cancel`). Bằng chứng chi tiết xem tại [before-fix.txt](evidence/before-fix.txt).

| STT | Đường gọi | Dữ liệu gửi | Máy chủ trả | Còn chạy? |
|---|---|---|---|---|
| 1 | Đặt lịch (`POST /api/bookings`) | `{bad` | Không trả lời (`fetch failed`) | Không (ExitCode: 1) |
| 2 | Đặt lịch (`POST /api/bookings`) | `""` (để trống) | Không trả lời (`fetch failed`) | Không (ExitCode: 1) |
| 3 | Đặt lịch (`POST /api/bookings`) | `null` | Không trả lời (`fetch failed`) | Không (ExitCode: 1) |
| 4 | Đặt lịch (`POST /api/bookings`) | `{}` (thiếu trường) | `400 {"error":"Thông tin chưa hợp lệ"}` | Có |
| 5 | Hủy lịch (`PATCH /api/bookings/1/cancel`) | `{bad` | Không trả lời (`fetch failed`) | Không (ExitCode: 1) |
| 6 | Hủy lịch (`PATCH /api/bookings/1/cancel`) | `null` | `200 {"ok":true,"id":1,"status":"cancelled","cancelledIds":[1]}` | Có |
| 7 | Hủy lịch (`PATCH /api/bookings/1/cancel`) | `""` (để trống) | `200 {"ok":true,"id":1,"status":"cancelled","cancelledIds":[]}` | Có |
| 8 | Hủy lịch (`PATCH /api/bookings/1/cancel`) | `{}` (thiếu trường `scope`) | `200 {"ok":true,"id":1,"status":"cancelled","cancelledIds":[]}` | Có |

### Nguyên nhân & dòng lỗi ghi nhận được

- Với `POST /api/bookings` và `PATCH /api/bookings/:id/cancel`, khi nhận `{bad` hoặc body rỗng (ở `POST /api/bookings`), `JSON.parse(raw)` không nằm trong `try/catch` nên ném ra `SyntaxError` làm tắt tiến trình Node.js:
  ```text
  SyntaxError: Expected property name or '}' in JSON at position 1 (line 1 column 2)
      at JSON.parse (<anonymous>)
      at Server.<anonymous> (file:///.../ex02/app/server/index.js:110:23)
  ```
- Với `POST /api/bookings` nhận `null`, `JSON.parse("null")` trả về `null`, sau đó destructuring `const { roomId, ... } = body` ném `TypeError`:
  ```text
  TypeError: Cannot destructure property 'roomId' of 'body' as it is null.
      at Server.<anonymous> (file:///.../ex02/app/server/index.js:112:7)
  ```

## 2. Sửa lỗi và kiểm thử tự động

- Thêm test trượt trước vào [tests/safety.api.test.js](tests/safety.api.test.js) cho các payload sai dạng (`{bad`), rỗng (`""`), `null`, mảng (`[]`), số (`123`), và thiếu trường (`{}`) trên `POST /api/bookings`, `PATCH /api/bookings/:id/cancel`, và `PATCH /api/bookings/:id/reschedule`.
- Tạo hàm dùng chung `readJsonBody(request, {allowEmpty})` trong [server/index.js](server/index.js) để bắt lỗi `JSON.parse`, từ chối giá trị không phải object (như `null`, `[]`, `123`) bằng HTTP `400` kèm thông báo tiếng Việt, kiểm tra `scope` hợp lệ khi hủy lịch, và bọc toàn bộ request handler bằng `try/catch` để máy chủ không bao giờ tắt.
- Chạy `npm test`: **28/28 test qua** (xem [npm-test.txt](evidence/npm-test.txt)).

## 3. Bảng kiểm thử lại sau khi sửa

Gửi lại đúng các dữ liệu ở mục 1 sau khi sửa. Bằng chứng chi tiết xem tại [after-fix.txt](evidence/after-fix.txt).

| STT | Đường gọi | Dữ liệu gửi | Máy chủ trả | Còn chạy? |
|---|---|---|---|---|
| 1 | Đặt lịch (`POST /api/bookings`) | `{bad` | `400 {"error":"Dữ liệu JSON không hợp lệ"}` | Có |
| 2 | Đặt lịch (`POST /api/bookings`) | `""` (để trống) | `400 {"error":"Dữ liệu không hợp lệ"}` | Có |
| 3 | Đặt lịch (`POST /api/bookings`) | `null` | `400 {"error":"Dữ liệu không hợp lệ"}` | Có |
| 4 | Đặt lịch (`POST /api/bookings`) | `{}` (thiếu trường) | `400 {"error":"Thông tin chưa hợp lệ"}` | Có |
| 5 | Hủy lịch (`PATCH /api/bookings/1/cancel`) | `{bad` | `400 {"error":"Dữ liệu JSON không hợp lệ"}` | Có |
| 6 | Hủy lịch (`PATCH /api/bookings/1/cancel`) | `null` | `400 {"error":"Dữ liệu không hợp lệ"}` | Có |
| 7 | Hủy lịch (`PATCH /api/bookings/1/cancel`) | `""` (để trống) | `200 {"ok":true,"id":1,"status":"cancelled","cancelledIds":[1]}` | Có |
| 8 | Hủy lịch (`PATCH /api/bookings/1/cancel`) | `{}` (thiếu trường `scope`) | `200 {"ok":true,"id":1,"status":"cancelled","cancelledIds":[]}` | Có |
