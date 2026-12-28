# Bài tập 10 — Đánh giá, viết lại và kiểm chứng bộ test (`ex10/app`)

## 1. Bảng đánh giá 10 test trong bộ cũ (`tests/mixed.test.js`)

Kết quả chạy ban đầu (commit `622c209`): `npm test` báo `tests 10, pass 10, fail 0` (xem `evidence/01-baseline-old-suite.txt`). Tuy nhiên khi kiểm tra từng test theo đặc tả `docs/specs/weekly-booking.md`, chạy đơn lẻ và làm hỏng code, có tới **6/10 test có vấn đề**:

| Mã | Tên test cũ | Nó đang canh điều gì? | Loại vấn đề | Kết luận | Bằng chứng |
|---|---|---|---|---|---|
| **T01** | đặt được một lịch hợp lệ | Đặt 1 lịch đơn hợp lệ trả `201` và lưu bản ghi `status = 'booked'` trong `/api/bookings`. | Không có | **Giữ** | Kiểm tra cả mã HTTP `201` lẫn trạng thái lưu trong CSDL (`saved.status === 'booked'`). |
| **T02** | đặt lịch thành công trả 201 | Đặt 1 lịch đơn hợp lệ trả `201`. | **Trùng nhau** | **Bỏ** | Trùng hoàn toàn luồng happy-path của T01 nhưng kiểm tra yếu hơn (không kiểm tra bản ghi được lưu). |
| **T03** | đặt chồng giờ cùng phòng bị từ chối | Đặt chồng một phần giờ (`09:30–10:30` đè lên `09:00–10:00`) cùng phòng/ngày bị từ chối `409`. | Không có | **Giữ** | Khi vô hiệu hóa kiểm tra `clash` ở `server/index.js`, T03 đỏ ngay (`evidence/04-old-mutation2-overlap.txt`). |
| **T04** | đặt trùng đúng giờ bị từ chối | Đặt trùng chính xác khung giờ (`09:00–10:00`) cùng phòng/ngày bị từ chối `409`. | **Trùng nhau** | **Gộp** | Đi qua cùng điều kiện `start_time < ? AND end_time > ?` như T03; nên gộp chung vào 1 test kiểm tra trùng/chồng giờ (kèm ca nối tiếp `10:00–11:00` hợp lệ). |
| **T05** | giờ ngược bị từ chối | Gửi `startTime: '11:00', endTime: '10:00'` nhưng chỉ kiểm tra `assert.ok(response.status >= 200)`. | **So lỏng** | **Sửa** | `status >= 200` luôn đúng với cả `201`, `400`, `500`. Khi bỏ điều kiện `endTime <= startTime` trong `server/index.js`, T05 **vẫn xanh** (`10/10 pass, 0 fail` — xem `evidence/03-old-mutation1-reverse-time.txt`). |
| **T06** | nội dung chỉ có dấu cách vẫn được nhận | Gửi `title: '   '` và mong đợi trả `201`. | **Sai đặc tả** | **Sửa** | Đặc tả `docs/specs/weekly-booking.md` (Mục 4.2) quy định: *"Thiếu `Nội dung`, `Từ >= Đến`, hoặc ngày không hợp lệ -> chặn ngay ở bước kiểm tra đầu vào"*. `title: '   '` là thiếu nội dung nhưng test lại khóa hành vi sai (và làm lộ lỗi code `server/index.js` không `.trim()`). |
| **T07** | tạo lịch chuẩn bị cho test hủy | Chỉ tạo lịch `'Chờ hủy'` để T08 dùng lại. | **Phụ thuộc test khác** (và trùng T01) | **Gộp** | Không canh quy tắc mới nào ngoài việc tạo dữ liệu mồi cho T08; phải gộp bước tạo lịch vào trong T08. |
| **T08** | hủy được lịch đã tạo | Tìm lịch `'Chờ hủy'` do T07 tạo rồi gọi `PATCH /api/bookings/:id/cancel` và chỉ kiểm tra `status === 200`. | **Phụ thuộc test khác** + **So lỏng** | **Sửa** | Chạy riêng `node --test --test-name-pattern=T08` bị lỗi ngay: `TypeError: Cannot read properties of undefined (reading 'id')` (`evidence/02-old-t08-isolated.txt`). Ngoài ra chỉ kiểm tra `200`, không kiểm tra bản ghi đổi sang `cancelled` hay không bị xóa. |
| **T09** | hủy các buổi còn lại giữ nguyên buổi trước | Tạo chuỗi 3 tuần, hủy buổi 2 với `scope: 'following'`, kiểm tra trạng thái là `['booked', 'cancelled', 'cancelled']`. | Không có | **Giữ** | Độc lập, kiểm tra đúng trạng thái cả 3 buổi. Khi làm hỏng điều kiện `date >= ?` trong `server/index.js`, T09 đỏ ngay (`evidence/05-old-mutation3-following-cancel.txt`). |
| **T10** | số tuần lặp bằng 1 bị từ chối | Gửi `repeatWeekly: true, weeks: 1`, kiểm tra trả `400`. | Không có | **Giữ** | Canh đúng biên dưới của đặc tả `2..12` tuần (bộ mới mở rộng thêm `weeks: 13` và `weeks: 2.5`). |

### Tổng hợp đủ 4 loại vấn đề đã tìm thấy
1. **Trùng nhau:** `T02` (trùng `T01`), `T04` (trùng điều kiện kiểm tra với `T03`), `T07` (trùng luồng đặt đơn của `T01`).
2. **So lỏng:** `T05` (`assert.ok(response.status >= 200)` — thử xóa check `endTime <= startTime` vẫn pass 10/10), `T08` (chỉ check HTTP `200`, không kiểm tra `status === 'cancelled'` trong CSDL).
3. **Sai đặc tả:** `T06` (mong `201` cho `title: '   '`, trái với Mục 4.2 của `weekly-booking.md`).
4. **Phụ thuộc test khác:** `T07` → `T08` (chạy riêng `node --test --test-name-pattern=T08` crash với `TypeError: Cannot read properties of undefined (reading 'id')`).

---

## 2. So sánh hai phương án: Sửa bộ cũ hay Viết lại từ đặc tả

| Tiêu chí | Phương án A: Sửa bộ cũ (`tests/mixed.test.js`) | Phương án B: Viết lại từ đặc tả (`tests/booking.test.js`) |
|---|---|---|
| **Cách làm** | Xóa T02, gộp T04→T03, sửa T05 & T06, gộp T07→T08 và thêm assertion; giữ nguyên khung file cũ. | Viết lại bộ test mới từ `docs/specs/weekly-booking.md` và `AGENTS.md`, đối chiếu 1-1 với các quy tắc bộ cũ đang canh để không bỏ sót, đảm bảo 100% test độc lập. |
| **Công sức** | **Thấp** (~15–20 phút): chỉnh sửa cục bộ 5–6 chỗ trên file có sẵn. | **Trung bình** (~30–45 phút): đọc kỹ toàn bộ đặc tả, thiết kế nhóm ca kiểm thử rõ ràng, ánh xạ lại các quy tắc cũ và chạy đối chứng. |
| **Rủi ro mất chỗ đang canh** | Thấp với các ca đã tồn tại (T01, T03, T09, T10), **nhưng bỏ sót rất nhiều quy tắc trọng tâm của đặc tả** (chuỗi lặp 7 ngày qua năm mới, trùng một phần với `partialConflict`/`skipConflicts`, trùng toàn bộ tuần, biên `weeks > 12`, mở lại khung giờ sau khi hủy). | Có nguy cơ sót ca nhỏ nếu không đối chiếu lại bộ cũ, **nhưng kiểm soát triệt để được** bằng cách lập bảng ánh xạ với 10 test cũ và chạy 3 phép thử làm hỏng code (mutation test) trước/sau. |
| **Khả năng bảo trì** | Tên file `mixed.test.js` và thứ tự `T01..T10` bị khuyết lỗ chỗ sau khi bỏ/gộp, khó đọc. | Tên test `B01..B10` mạch lạc theo nhóm nghiệp vụ, mỗi test tự tạo dữ liệu riêng, chạy đơn lẻ bằng `--test-name-pattern` đều xanh. |

**Lựa chọn:** Chọn **Phương án B — Viết lại từ đặc tả** (`tests/booking.test.js`, xóa `tests/mixed.test.js`), có đối chiếu chặt với bảng 10 test cũ:
- **Lý do:** Bộ cũ đã hỏng 6/10 test và thiếu phần lớn hành vi cốt lõi của tính năng `weekly-booking`. Viết lại từ đặc tả vừa khắc phục toàn bộ 4 lỗi (trùng, so lỏng, sai đặc tả, phụ thuộc), vừa phủ đầy đủ quy tắc đặc tả, đồng thời bước kiểm chứng 3 phép làm hỏng chứng minh bộ mới canh chặt hơn bộ cũ.

---

## 3. Quyết định khi test sai đặc tả (`T06` → `B04`) làm lộ lỗi code

- **Lỗi code bị lộ:** Tại `server/index.js`, điều kiện kiểm tra đầu vào ban đầu viết:
  ```js
  if (!roomId || !owner || !title || !isValidDate || !startTime || !endTime || endTime <= startTime)
  ```
  Trong JavaScript, `'   '` là truthy nên `POST /api/bookings` với `title: '   '` trả `201` và lưu lịch có tiêu đề rỗng vào CSDL. Khi viết lại test đúng đặc tả (`B04` yêu cầu `400`), test đỏ ngay ở bước Red (`evidence/06-new-suite-red-whitespace-bug.txt`, commit `f07762a`).
- **Quyết định:** **Sửa code ngay** (commit `6b1f4d9`).
- **Vì sao:**
  1. Đây là lỗi validation đầu vào nhỏ, cô lập trong 1 nhánh `POST /api/bookings` (chỉ cần `.trim()` `title` và `owner` trước khi kiểm tra và lưu), rủi ro ảnh hưởng chức năng khác gần như bằng 0.
  2. Đặc tả `docs/specs/weekly-booking.md` (Mục 4.2) đã yêu cầu rõ ràng phải chặn thiếu `Nội dung` ngay ở bước kiểm tra đầu vào.
  3. Nếu chỉ ghi lại mà không sửa, bộ test mới sẽ phải để đỏ hoặc `skip` ca `B04`, làm giảm độ tin cậy của bộ test xanh. Sửa ngay giúp toàn bộ 10/10 test xanh đúng đặc tả và tuân thủ chặt chu trình TDD (Red commit `f07762a` → Fix commit `6b1f4d9` → Green).

---

## 4. Chứng minh bộ mới không canh kém bộ cũ (Làm hỏng 3 quy tắc — Trước vs Sau)

Thực hiện làm hỏng lần lượt 3 quy tắc trong `server/index.js` (mỗi lần chạy xong đều hoàn nguyên bằng `git checkout -- server/index.js`) và so sánh kết quả giữa **Trước** (`tests/mixed.test.js`) và **Sau** (`tests/booking.test.js`):

| # | Quy tắc làm hỏng trong `server/index.js` | Kết quả TRƯỚC (Bộ cũ `mixed.test.js`) | Kết quả SAU (Bộ mới `booking.test.js`) | Kết luận |
|---|---|---|---|---|
| **1** | **Chặn giờ ngược (`endTime <= startTime`)**: Bỏ điều kiện `\|\| endTime <= startTime` ở bước validate `POST /api/bookings`. | **XANH GIẢ** — `10/10 pass, 0 fail`. `T05` bỏ lọt lỗi vì `status >= 200` (`evidence/03-old-mutation1-reverse-time.txt`). | **ĐỎ (bắt được)** — `9/10 pass, 1 fail`. `B03` fail vì mong `400` nhưng nhận `201` (`evidence/09-new-mutation1-reverse-time.txt`). | Bộ mới **canh chặt hơn** bộ cũ. |
| **2** | **Chặn đặt trùng/chồng giờ cùng phòng**: Vô hiệu hóa `if (clash) return send(response, 409, ...)` cho lịch đơn. | **ĐỎ (bắt được)** — `8/10 pass, 2 fail` (`T03`, `T04`) (`evidence/04-old-mutation2-overlap.txt`). | **ĐỎ (bắt được)** — `9/10 pass, 1 fail` (`B02` bắt cả trùng đúng giờ lẫn chồng giờ) (`evidence/10-new-mutation2-overlap.txt`). | Bộ mới **canh tương đương**, không trùng lặp. |
| **3** | **Hủy các buổi còn lại (`scope: 'following'`) giữ nguyên buổi trước**: Bỏ lọc `date >= ?` trong câu `UPDATE` hủy chuỗi khiến buổi trước cũng bị hủy. | **ĐỎ (bắt được)** — `9/10 pass, 1 fail` (`T09`) (`evidence/05-old-mutation3-following-cancel.txt`). | **ĐỎ (bắt được)** — `9/10 pass, 1 fail` (`B10`) (`evidence/11-new-mutation3-following-cancel.txt`). | Bộ mới **canh tương đương** và phủ thêm ca buổi sau đã hủy trước đó. |

Ngoài ra, khi chạy riêng test hủy đơn (`node --test --test-name-pattern=B05`), bộ mới pass `1/1` (`evidence/08-new-suite-isolated-b05.txt`), khắc phục hoàn toàn lỗi phụ thuộc của `T08` cũ (`evidence/02-old-t08-isolated.txt`).
