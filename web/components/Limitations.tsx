/** Tiga batasan yang wajib disampaikan (spec: "Batasan yang harus disampaikan di situs"). */
export function Limitations() {
  return (
    <aside className="limits small">
      <strong>Yang perlu kamu tahu</strong>
      <ul>
        <li>
          Hash membuktikan file sudah ada pada waktu tertentu, bukan otomatis membuktikan siapa penciptanya.
        </li>
        <li>
          Perubahan satu byte saja menghasilkan hash berbeda. Simpan file asli yang persis sama dengan yang kamu catat.
        </li>
        <li>Catat setiap versi, dari draf sampai final, sebagai jejak proses kreatifmu.</li>
      </ul>
    </aside>
  );
}
