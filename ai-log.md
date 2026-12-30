# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào |
|---|---|---|---|
| 1 | `Tái hiện lỗi SyntaxError / TypeError khi gửi payload sai dạng, để trống, null, thiếu trường vào API đặt lịch và hủy lịch; viết test trượt trước trong tests/safety.api.test.js, sau đó sửa toàn bộ các đường API trong server/index.js để trả về 400 kèm lời báo tiếng Việt và không làm sập máy chủ.` | Agent tái hiện 8 trường hợp lỗi (ghi nhận `SyntaxError` và `TypeError`), viết 2 test mới trong `tests/safety.api.test.js` (xác nhận trượt 26/28 trước khi sửa), thêm helper `readJsonBody` và `try/catch` tổng trong `server/index.js`, chạy lại `npm test` đạt 28/28 và gửi lại toàn bộ 8 payload để kiểm chứng. | Chạy `npm test` (28/28 pass), đối chiếu `evidence/before-fix.txt`, `evidence/after-fix.txt` và `evidence/npm-test.txt`. |

## 2. Một chỗ agent làm lệch hoặc làm thiếu

Không thấy chỗ lệch. Đã kiểm tra:
- Toàn bộ 3 đường nhận JSON body (`POST /api/bookings`, `PATCH/POST /api/bookings/:id/cancel`, `PATCH /api/bookings/:id/reschedule`) đều dùng chung `readJsonBody` và trả `400` tiếng Việt khi JSON hỏng, `null`, hoặc không phải object.
- `PATCH /api/bookings/:id/cancel` vẫn cho phép body rỗng (`allowEmpty: true`) để không làm gãy trường hợp hủy mặc định `scope = 'single'`, đồng thời từ chối `null`, `[]`, `{bad`, và `scope` không hợp lệ với mã `400`.
- `npm test` đạt 28/28 test qua và máy chủ vẫn trả lời `/api/health` bình thường sau mọi request lỗi.
