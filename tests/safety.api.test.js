import {after, before, describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {startServer} from './server-helper.js';

const valid = {roomId: 1, owner: 'Nam', title: 'Họp thử', date: '2030-05-06', startTime: '09:00', endTime: '10:00'};

describe('Booking API safety', () => {
  let server;
  before(async () => {
    server = await startServer();
  });
  after(async () => {
    await server.stop();
  });

  const post = (body) => server.api('/api/bookings', {method: 'POST', body});

  it('rejects a title made of spaces only', async () => {
    assert.equal((await post(JSON.stringify({...valid, title: '   '}))).status, 400);
  });

  it('rejects a date that does not exist', async () => {
    assert.equal((await post(JSON.stringify({...valid, date: '2030-02-31'}))).status, 400);
  });

  it('rejects a room that does not exist', async () => {
    assert.equal((await post(JSON.stringify({...valid, roomId: 9999}))).status, 400);
  });

  it('moves a booking to a free time', async () => {
    assert.equal((await post(JSON.stringify({...valid, date: '2030-05-07'}))).status, 201);
    const list = (await server.api('/api/bookings')).body;
    const target = list.find((booking) => booking.date === '2030-05-07');
    const moved = await server.api(`/api/bookings/${target.id}/reschedule`, {
      method: 'PATCH',
      body: JSON.stringify({startTime: '09:30', endTime: '10:30'}),
    });
    assert.equal(moved.status, 200);
  });

  it('refuses to move a booking onto another one', async () => {
    await post(JSON.stringify({...valid, date: '2030-05-08'}));
    await post(JSON.stringify({...valid, date: '2030-05-08', startTime: '11:00', endTime: '12:00'}));
    const list = (await server.api('/api/bookings')).body;
    const second = list.find((booking) => booking.date === '2030-05-08' && booking.startTime === '11:00');
    const moved = await server.api(`/api/bookings/${second.id}/reschedule`, {
      method: 'PATCH',
      body: JSON.stringify({startTime: '09:30', endTime: '10:30'}),
    });
    assert.equal(moved.status, 409);
  });

  it('returns 400 with Vietnamese error and stays alive on malformed, empty, null, or non-object payloads for POST /api/bookings', async () => {
    for (const badBody of ['{bad', '', 'null', '[]', '123', '{}']) {
      const res = await post(badBody);
      assert.equal(res.status, 400, `Expected 400 for body ${JSON.stringify(badBody)}`);
      assert.equal(typeof res.body.error, 'string');
      assert.ok(res.body.error.length > 0);
      const health = await server.api('/api/health');
      assert.equal(health.status, 200);
      assert.equal(health.body.ok, true);
    }
  });

  it('returns 400 with Vietnamese error and stays alive on malformed, null, or non-object payloads for cancel and reschedule', async () => {
    for (const badBody of ['{bad', 'null', '[]', '123']) {
      const cancelRes = await server.api('/api/bookings/1/cancel', {method: 'PATCH', body: badBody});
      assert.equal(cancelRes.status, 400, `Expected 400 on cancel for ${JSON.stringify(badBody)}`);
      assert.equal(typeof cancelRes.body.error, 'string');
      assert.ok(cancelRes.body.error.length > 0);

      const rescheduleRes = await server.api('/api/bookings/1/reschedule', {method: 'PATCH', body: badBody});
      assert.equal(rescheduleRes.status, 400, `Expected 400 on reschedule for ${JSON.stringify(badBody)}`);
      assert.equal(typeof rescheduleRes.body.error, 'string');
      assert.ok(rescheduleRes.body.error.length > 0);

      const health = await server.api('/api/health');
      assert.equal(health.status, 200);
      assert.equal(health.body.ok, true);
    }
  });
});
