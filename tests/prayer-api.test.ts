import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { GET } from '../src/app/api/prayer/route';

const data = {
  provinsi: 'Bali',
  kabkota: 'Kota Denpasar',
  bulan: 11,
  tahun: 2026,
  jadwal: Array.from({ length: 30 }, (_, i) => ({
    tanggal: i + 1,
    imsak: '04:22',
    subuh: '04:32',
    terbit: '05:47',
    dhuha: '06:15',
    dzuhur: '12:06',
    ashar: '15:19',
    maghrib: '18:18',
    isya: '19:30',
  })),
};
const request = () =>
  new Request(
    'http://localhost/api/prayer?province=Bali&district=Kota%20Denpasar&month=11&year=2026',
  );

test('prayer backend refuses a valid-looking response for the wrong region or period', async () => {
  for (const result of [
    data,
    { ...data, kabkota: 'Kab. Badung' },
    { ...data, bulan: 10 },
    { ...data, jadwal: [{ ...data.jadwal[0], subuh: '29:70' }, ...data.jadwal.slice(1)] },
  ]) {
    const stub = mock.method(globalThis, 'fetch', async () => Response.json({ data: result }));
    try {
      const response = await GET(request());
      assert.equal(response.status, result === data ? 200 : 503);
    } finally {
      stub.mock.restore();
    }
  }
});
test('invalid prayer period is rejected before contacting the source', async () => {
  const stub = mock.method(globalThis, 'fetch', async () => {
    throw new Error('Must not reach source');
  });
  try {
    const response = await GET(
      new Request('http://localhost/api/prayer?province=Bali&district=Denpasar&month=13&year=2026'),
    );
    assert.equal(response.status, 400);
    assert.equal(stub.mock.callCount(), 0);
  } finally {
    stub.mock.restore();
  }
});
