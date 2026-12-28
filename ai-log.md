# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào và quyết gì |
|---|---|---|---|
| 1 | Kiểm tra thư mục `ex10/app`, đọc `docs/specs/weekly-booking.md`, `server/index.js` và `tests/mixed.test.js`. Commit bản gốc, chạy `npm test` và `node --test --test-name-pattern=T08`, lập bảng đánh giá 10 test (trùng nhau, so lỏng, sai đặc tả, phụ thuộc test khác). | Commit bản gốc `622c209`; chạy `npm test` (10/10 pass) và `T08` đơn lẻ (crash `TypeError: Cannot read properties of undefined (reading 'id')`); chỉ ra đủ 4 loại vấn đề ở 6/10 test (T02, T04 trùng; T05, T08 so lỏng; T06 sai đặc tả; T07→T08 phụ thuộc). | Kiểm tra lại đầu ra lưu trong `evidence/01` và `evidence/02`, xác nhận khớp với `docs/specs/weekly-booking.md` và `server/index.js`. Quyết định so sánh 2 phương án và chọn **viết lại từ đặc tả**. |
| 2 | Viết lại bộ test mới từ đặc tả `docs/specs/weekly-booking.md` vào `tests/booking.test.js` (xóa `tests/mixed.test.js`), đảm bảo 100% test độc lập và giữ đủ các quy tắc bộ cũ đang canh. Chạy `npm test` để xác nhận bước Đỏ và commit riêng tệp test. | Tạo `tests/booking.test.js` gồm 10 test (`B01`–`B10`), xóa `tests/mixed.test.js`, chạy `npm test` ra `9 pass, 1 fail` (đỏ đúng ở `B04` do `title: '   '` trả `201`), commit riêng tệp test tại `f07762a`. | Đọc `evidence/06-new-suite-red-whitespace-bug.txt`, xác nhận `B04` làm lộ lỗi thiếu `.trim()` trong `server/index.js`. Quyết định **sửa code ngay** vì lỗi nhỏ, rõ theo đặc tả Mục 4.2. |
| 3 | Sửa `server/index.js` để loại bỏ khoảng trắng thừa và từ chối `title`/`owner` chỉ có khoảng trắng với mã `400`. Chạy lại `npm test`, chạy đơn lẻ `B05`, và làm hỏng 3 quy tắc giống bộ cũ để chứng minh bộ mới không canh kém bộ cũ. | Sửa `server/index.js` (commit `6b1f4d9`), `npm test` xanh `10/10`, `B05` chạy riêng `1/1 pass`. Chạy 3 phép làm hỏng trên bộ mới đều đỏ (`9 pass, 1 fail`), trong đó quy tắc 1 (giờ ngược) bộ cũ từng bỏ lọt (`10/10 pass`). | Kiểm tra toàn bộ log trong `evidence/07` đến `evidence/11`, xác nhận đã hoàn nguyên code sạch (`git status`) và `npm test` cuối cùng xanh `10/10`. Chấp nhận và đẩy lên GitHub. |

## 2. Kết quả test

| Mốc | Lệnh | Dòng tổng kết (tests, pass, fail) | Dòng lỗi chính | Commit |
|---|---|---|---|---|
| Trước khi làm (bộ cũ) | `npm test` | `tests 10, pass 10, fail 0` | Không có (nhưng `T05` so lỏng, `T06` sai đặc tả, `T08` phụ thuộc `T07`) | `622c209` |
| Chạy riêng T08 (bộ cũ) | `node --test --test-name-pattern=T08` | `tests 1, pass 0, fail 1` | `TypeError: Cannot read properties of undefined (reading 'id')` | `622c209` |
| Đỏ (bộ mới, trước khi sửa code) | `npm test` | `tests 10, pass 9, fail 1` | `not ok 4 - B04: từ chối nội dung rỗng hoặc chỉ chứa khoảng trắng theo đặc tả` (expected `400`, actual `201`) | `f07762a` |
| Xanh (bộ mới, sau khi sửa code) | `npm test` | `tests 10, pass 10, fail 0` | Không có | `6b1f4d9` |
| Chạy riêng B05 (bộ mới) | `node --test --test-name-pattern=B05` | `tests 1, pass 1, fail 0` | Không có | `6b1f4d9` |

## 3. Thử làm hỏng

| Làm hỏng chỗ nào | Test đỏ hay xanh | Mình làm gì tiếp |
|---|---|---|
| Bỏ kiểm tra `endTime <= startTime` trong `server/index.js` (trên bộ cũ) | **Xanh giả** (`10 pass, 0 fail` — `T05` bỏ lọt) | Ghi nhận bằng chứng `T05` so lỏng (`evidence/03`), hoàn nguyên `server/index.js`. |
| Vô hiệu hóa kiểm tra `clash` đặt trùng giờ đơn (trên bộ cũ) | **Đỏ** (`8 pass, 2 fail` — `T03`, `T04`) | Ghi nhận quy tắc bộ cũ đang canh (`evidence/04`), hoàn nguyên `server/index.js`. |
| Bỏ `AND date >= ?` trong `UPDATE` hủy `scope: 'following'` (trên bộ cũ) | **Đỏ** (`9 pass, 1 fail` — `T09`) | Ghi nhận quy tắc bộ cũ đang canh (`evidence/05`), hoàn nguyên `server/index.js`. |
| Bỏ kiểm tra `endTime <= startTime` trong `server/index.js` (trên bộ mới) | **Đỏ** (`9 pass, 1 fail` — `B03` bắt được) | Xác nhận bộ mới canh chặt hơn bộ cũ (`evidence/09`), hoàn nguyên `server/index.js`. |
| Vô hiệu hóa kiểm tra `clash` đặt trùng giờ đơn (trên bộ mới) | **Đỏ** (`9 pass, 1 fail` — `B02` bắt được) | Xác nhận bộ mới không mất chỗ canh (`evidence/10`), hoàn nguyên `server/index.js`. |
| Bỏ `AND date >= ?` trong `UPDATE` hủy `scope: 'following'` (trên bộ mới) | **Đỏ** (`9 pass, 1 fail` — `B10` bắt được) | Xác nhận bộ mới không mất chỗ canh (`evidence/11`), hoàn nguyên `server/index.js` và chạy lại `npm test` xanh `10/10`. |

## 4. Một chỗ agent làm lệch hoặc làm thiếu

- Lệch gì: Không ghi nhận chỗ lệch code từ agent trong quá trình viết lại; lỗi duy nhất phát hiện là ở mã nguồn gốc (`server/index.js` không `.trim()` `title` và `owner`, cộng với bộ test cũ `T06` khẳng định sai đặc tả).
- Phát hiện bằng cách nào: Đối chiếu từng test `T01`–`T10` với `docs/specs/weekly-booking.md`, chạy đơn lẻ `T08`, chạy bước Đỏ của bộ test mới (`B04` fail) và chạy 3 phép thử làm hỏng code (mutation test) cả trước lẫn sau.
- Đã xử lý và kiểm lại ra sao: Commit riêng bộ test mới ở trạng thái Đỏ (`f07762a`), sửa `server/index.js` (`6b1f4d9`), kiểm tra `git diff -- tests` không đổi đáp án sau khi sửa code, chạy `npm test` xanh `10/10` và chạy lại 3 phép làm hỏng đều Đỏ.

## 5. Giải thích bằng lời của mình

- **Test nào canh quy tắc, nó gửi gì và mong gì?**
  - `B01`: Gửi `POST /api/bookings` lịch đơn hợp lệ, mong `201`, bản ghi lưu `status: 'booked'` và xuất hiện trong `GET /api/rooms?date=...`.
  - `B02`: Đặt sẵn `09:00–10:00`, gửi tiếp trùng đúng giờ (`09:00–10:00`) và chồng giờ (`09:30–10:30`) mong `409`; gửi nối tiếp (`10:00–11:00`) mong `201`.
  - `B03`: Gửi giờ ngược (`11:00–10:00`), giờ bằng nhau (`10:00–10:00`) và ngày sai định dạng (`13/03/2099`), mong đều trả `400` và không lưu gì vào CSDL.
  - `B04`: Gửi `title: ''` và `title: '   '`, mong đều trả `400` và không tạo bản ghi.
  - `B05`: Tự tạo 1 lịch rồi gửi `PATCH /api/bookings/:id/cancel` `{scope: 'single'}`, mong `200`, bản ghi vẫn tồn tại với `status: 'cancelled'` và đặt lại đúng khung giờ đó được `201`.
  - `B06`: Gửi đặt lặp 3 tuần từ `2098-12-28`, mong `201`, `createdCount: 3`, `dates` cộng đúng 7 ngày qua năm mới (`2098-12-28`, `2099-01-04`, `2099-01-11`).
  - `B07`: Gửi `repeatWeekly: true` với `weeks: 1`, `13`, `2.5`, mong đều trả `400`.
  - `B08`: Đặt trước tuần 2 rồi gửi chuỗi 3 tuần không có `skipConflicts`, mong `409` kèm `partialConflict: true`, `conflictDates`, `availableDates` và chưa lưu gì; gửi lại với `skipConflicts: true` mong `201` tạo 2 tuần trống.
  - `B09`: Đặt chuỗi 2 tuần rồi gửi lại đúng chuỗi đó kể cả với `skipConflicts: true`, mong `409` và không tạo thêm bản ghi.
  - `B10`: Tạo chuỗi 4 tuần, hủy lẻ tuần 3, sau đó hủy tuần 2 với `scope: 'following'`, mong tuần 1 giữ `booked`, tuần 2–4 là `cancelled`, `cancelledIds` chỉ gồm tuần 2 và tuần 4.
- **Bộ test còn chưa canh điều gì?**
  - Bộ test mới chạy ở tầng API/CSDL (`node:test`), chưa canh trực tiếp giao diện React (màu `#b3121b`, định dạng hiển thị `DD/MM/YYYY`, không dùng `<table>`, hộp thoại xác nhận tiếng Việt có 3 nút `Quay lại` / `Chỉ hủy buổi này` / `Hủy các buổi còn lại`, và hiển thị không tràn ngang trên màn hình mobile).
  - Chưa canh ca hủy ID không tồn tại (`404`) hoặc hủy lại một lịch đã `cancelled` trên lịch đơn.
