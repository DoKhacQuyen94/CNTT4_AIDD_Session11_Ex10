import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

let app;
before(async () => { app = await startTestServer(); });
after(async () => { await app.stop(); });

test('B01: đặt được một lịch đơn hợp lệ, lưu trạng thái booked và chiếm khung giờ phòng', async () => {
  const response = await app.book({date: '2099-03-02', title: 'Kế hoạch tuần'});
  assert.equal(response.status, 201);

  const saved = (await app.listBookings()).find(
    (item) => item.date === '2099-03-02' && item.title === 'Kế hoạch tuần',
  );
  assert.ok(saved, 'Lịch đặt phải được lưu vào CSDL');
  assert.equal(saved.status, 'booked');

  const roomsRes = await app.api('/api/rooms?date=2099-03-02');
  assert.equal(roomsRes.status, 200);
  const room1 = roomsRes.body.find((r) => r.id === 1);
  assert.deepEqual(room1.bookedSlots, [{startTime: '09:00', endTime: '10:00'}]);
});

test('B02: từ chối đặt trùng đúng giờ hoặc chồng giờ cùng phòng, cho phép đặt nối tiếp', async () => {
  const first = await app.book({date: '2099-03-11', startTime: '09:00', endTime: '10:00', title: 'Lịch gốc'});
  assert.equal(first.status, 201);

  const exactOverlap = await app.book({date: '2099-03-11', startTime: '09:00', endTime: '10:00', title: 'Trùng đúng giờ'});
  assert.equal(exactOverlap.status, 409);

  const partialOverlap = await app.book({date: '2099-03-11', startTime: '09:30', endTime: '10:30', title: 'Chồng giờ'});
  assert.equal(partialOverlap.status, 409);

  const adjacent = await app.book({date: '2099-03-11', startTime: '10:00', endTime: '11:00', title: 'Nối tiếp'});
  assert.equal(adjacent.status, 201);

  const onDate = (await app.listBookings()).filter((item) => item.date === '2099-03-11' && item.roomId === 1);
  assert.equal(onDate.length, 2);
});

test('B03: từ chối dữ liệu đầu vào không hợp lệ (giờ ngược, giờ bằng nhau, ngày sai định dạng)', async () => {
  const reversed = await app.book({date: '2099-03-13', startTime: '11:00', endTime: '10:00', title: 'Giờ ngược'});
  assert.equal(reversed.status, 400);

  const equalTime = await app.book({date: '2099-03-13', startTime: '10:00', endTime: '10:00', title: 'Giờ bằng nhau'});
  assert.equal(equalTime.status, 400);

  const badDate = await app.book({date: '13/03/2099', startTime: '09:00', endTime: '10:00', title: 'Sai ngày'});
  assert.equal(badDate.status, 400);

  const onDate = (await app.listBookings()).filter((item) => item.date === '2099-03-13');
  assert.equal(onDate.length, 0);
});

test('B04: từ chối nội dung rỗng hoặc chỉ chứa khoảng trắng theo đặc tả', async () => {
  const emptyTitle = await app.book({date: '2099-03-14', title: ''});
  assert.equal(emptyTitle.status, 400);

  const whitespaceTitle = await app.book({date: '2099-03-14', title: '   '});
  assert.equal(whitespaceTitle.status, 400);

  const onDate = (await app.listBookings()).filter((item) => item.date === '2099-03-14');
  assert.equal(onDate.length, 0);
});

test('B05: hủy một lịch đơn lẻ (độc lập) đổi trạng thái sang cancelled và mở lại khung giờ', async () => {
  const created = await app.book({date: '2099-03-15', title: 'Chờ hủy độc lập'});
  assert.equal(created.status, 201);

  const target = (await app.listBookings()).find(
    (item) => item.date === '2099-03-15' && item.title === 'Chờ hủy độc lập',
  );
  assert.ok(target);

  const cancelRes = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(cancelRes.status, 200);
  assert.equal(cancelRes.body.status, 'cancelled');

  const afterCancel = (await app.listBookings()).find((item) => item.id === target.id);
  assert.ok(afterCancel, 'Bản ghi đã hủy không được bị xóa');
  assert.equal(afterCancel.status, 'cancelled');

  const rebook = await app.book({date: '2099-03-15', title: 'Đặt lại sau khi hủy'});
  assert.equal(rebook.status, 201);
});

test('B06: tạo chuỗi lịch lặp hằng tuần hợp lệ và cộng đúng 7 ngày qua năm mới', async () => {
  const created = await app.book({
    date: '2098-12-28',
    title: 'Giao ban đầu tuần',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.createdCount, 3);
  assert.ok(created.body.seriesId);
  assert.deepEqual(created.body.dates, ['2098-12-28', '2099-01-04', '2099-01-11']);

  const series = (await app.listBookings()).filter((item) => item.seriesId === created.body.seriesId);
  assert.equal(series.length, 3);
  assert.deepEqual(series.map((item) => item.status), ['booked', 'booked', 'booked']);
});

test('B07: từ chối số tuần lặp ngoài khoảng 2..12 hoặc không phải số nguyên', async () => {
  const tooSmall = await app.book({date: '2099-05-04', repeatWeekly: true, weeks: 1});
  assert.equal(tooSmall.status, 400);

  const tooLarge = await app.book({date: '2099-05-04', repeatWeekly: true, weeks: 13});
  assert.equal(tooLarge.status, 400);

  const nonInteger = await app.book({date: '2099-05-04', repeatWeekly: true, weeks: 2.5});
  assert.equal(nonInteger.status, 400);
});

test('B08: trùng một phần tuần trả về 409 kèm danh sách ngày trùng và đặt được các tuần còn trống khi skipConflicts=true', async () => {
  const existing = await app.book({
    date: '2099-06-08',
    startTime: '14:00',
    endTime: '15:00',
    title: 'Lịch đã có tuần 2',
  });
  assert.equal(existing.status, 201);

  const partial = await app.book({
    date: '2099-06-01',
    startTime: '14:00',
    endTime: '15:00',
    title: 'Chuỗi gặp trùng',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(partial.status, 409);
  assert.equal(partial.body.partialConflict, true);
  assert.deepEqual(partial.body.conflictDates, ['2099-06-08']);
  assert.deepEqual(partial.body.availableDates, ['2099-06-01', '2099-06-15']);

  const beforeSkip = (await app.listBookings()).filter((item) => item.title === 'Chuỗi gặp trùng');
  assert.equal(beforeSkip.length, 0);

  const skipped = await app.book({
    date: '2099-06-01',
    startTime: '14:00',
    endTime: '15:00',
    title: 'Chuỗi gặp trùng',
    repeatWeekly: true,
    weeks: 3,
    skipConflicts: true,
  });
  assert.equal(skipped.status, 201);
  assert.equal(skipped.body.createdCount, 2);
  assert.deepEqual(skipped.body.dates, ['2099-06-01', '2099-06-15']);
});

test('B09: trùng toàn bộ tuần trả về 409 và không tạo thêm lịch nào', async () => {
  const first = await app.book({
    date: '2099-07-06',
    startTime: '15:00',
    endTime: '16:00',
    title: 'Chuỗi gốc',
    repeatWeekly: true,
    weeks: 2,
  });
  assert.equal(first.status, 201);

  const duplicate = await app.book({
    date: '2099-07-06',
    startTime: '15:00',
    endTime: '16:00',
    title: 'Chuỗi trùng toàn bộ',
    repeatWeekly: true,
    weeks: 2,
    skipConflicts: true,
  });
  assert.equal(duplicate.status, 409);

  const created = (await app.listBookings()).filter((item) => item.title === 'Chuỗi trùng toàn bộ');
  assert.equal(created.length, 0);
});

test('B10: hủy các buổi còn lại (following) giữ nguyên buổi trước và bỏ qua buổi sau đã hủy', async () => {
  const created = await app.book({
    date: '2099-08-03',
    title: 'Họp định kỳ 4 tuần',
    repeatWeekly: true,
    weeks: 4,
  });
  assert.equal(created.status, 201);

  const series = (await app.listBookings()).filter((item) => item.seriesId === created.body.seriesId);
  assert.equal(series.length, 4);

  const cancelWeek3 = await app.api(`/api/bookings/${series[2].id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(cancelWeek3.status, 200);

  const cancelFollowing = await app.api(`/api/bookings/${series[1].id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(cancelFollowing.status, 200);
  assert.deepEqual(cancelFollowing.body.cancelledIds, [series[1].id, series[3].id]);

  const statuses = (await app.listBookings())
    .filter((item) => item.seriesId === created.body.seriesId)
    .map((item) => item.status);
  assert.deepEqual(statuses, ['booked', 'cancelled', 'cancelled', 'cancelled']);
});
