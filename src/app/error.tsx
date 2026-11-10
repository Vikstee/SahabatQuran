'use client';
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="card">
      <h1>Halaman belum dapat dibuka.</h1>
      <p>Coba muat kembali. Catatan yang tersimpan di perangkat tetap ada.</p>
      <button className="button" onClick={reset}>
        Coba lagi
      </button>
    </section>
  );
}
