export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const province = q.get('province'),
    district = q.get('district');
  const month = Number(q.get('month')),
    year = Number(q.get('year'));
  if (
    !province ||
    province.length > 80 ||
    /[<>\r\n]/.test(province) ||
    (district && (district.length > 100 || /[<>\r\n]/.test(district))) ||
    (district &&
      (!Number.isInteger(month) ||
        month < 1 ||
        month > 12 ||
        !Number.isInteger(year) ||
        year < 1900 ||
        year > 9999))
  )
    return Response.json({ error: 'Pilihan wilayah atau periode tidak valid.' }, { status: 400 });
  try {
    const response = await fetch(
      district ? 'https://equran.id/api/v2/shalat' : 'https://equran.id/api/v2/shalat/kabkota',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          district
            ? { provinsi: province, kabkota: district, bulan: month, tahun: year }
            : { provinsi: province },
        ),
        signal: AbortSignal.timeout(12000),
        next: { revalidate: 86400 },
      },
    );
    if (!response.ok) throw new Error();
    const result = await response.json();
    if (
      !result.data ||
      (district ? !Array.isArray(result.data.jadwal) : !Array.isArray(result.data))
    )
      throw new Error();
    if (district) {
      const expected = new Date(year, month, 0).getDate();
      if (
        result.data.jadwal.length !== expected ||
        result.data.provinsi !== province ||
        result.data.kabkota !== district ||
        Number(result.data.bulan) !== month ||
        Number(result.data.tahun) !== year ||
        result.data.jadwal.some(
          (r: Record<string, unknown>, i: number) =>
            Number(r.tanggal) !== i + 1 ||
            !['imsak', 'subuh', 'terbit', 'dhuha', 'dzuhur', 'ashar', 'maghrib', 'isya'].every(
              (key) =>
                typeof r[key] === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(r[key] as string),
            ),
        )
      )
        throw new Error();
    }
    return Response.json(
      {
        data: result.data,
        source: 'Bimas Islam Kemenag RI melalui EQuran.id',
        fetchedAt: new Date().toISOString(),
      },
      { headers: { 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800' } },
    );
  } catch {
    return Response.json(
      {
        error:
          'Jadwal wilayah belum tersedia untuk pilihan ini. Perhitungan lokal tetap tersedia pada halaman salat.',
      },
      { status: 503 },
    );
  }
}
