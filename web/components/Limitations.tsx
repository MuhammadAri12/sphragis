/** Tiga batasan yang wajib disampaikan (spec: "Batasan yang harus disampaikan di situs"). */
export function Limitations() {
  return (
    <section className="limits" aria-labelledby="limits-title">
      <h2 id="limits-title">Yang perlu kamu tahu</h2>
      <ul className="marks">
        <li>Hash membuktikan file sudah ada pada waktu tertentu, bukan otomatis membuktikan siapa penciptanya.</li>
        <li>Ubah satu byte saja, hash-nya berbeda. Simpan file asli yang persis sama dengan yang kamu catat.</li>
        <li>Catat setiap versi, dari draf sampai final, sebagai jejak proses kreatifmu.</li>
      </ul>
    </section>
  );
}
