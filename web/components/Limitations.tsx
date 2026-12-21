/** Tiga batasan yang wajib disampaikan (spec: "Batasan yang harus disampaikan di situs"). */
export function Limitations() {
  return (
    <section className="limits" aria-labelledby="limits-title">
      <h2 id="limits-title">Good to know</h2>
      <ul className="marks">
        <li>A hash proves that a file existed at a certain time. It does not by itself prove who created it.</li>
        <li>Change a single byte and the hash changes. Keep the exact original file you recorded.</li>
        <li>Record every version, from draft to final, as a trail of your creative process.</li>
      </ul>
    </section>
  );
}
