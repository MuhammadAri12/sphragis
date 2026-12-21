import { T } from "@/lib/i18n";
/** Tiga batasan yang wajib disampaikan (spec: "Batasan yang harus disampaikan di situs"). */
export function Limitations() {
  return (
    <section className="limits" aria-labelledby="limits-title">
      <h2 id="limits-title"><T>Good to know</T></h2>
      <ul className="marks">
        <li><T>{"A hash proves that a file existed at a certain time. It does not by itself prove who created it."}</T></li>
        <li><T>{"Change a single byte and the hash changes. Keep the exact original file you recorded."}</T></li>
        <li><T>{"Record every version, from draft to final, as a trail of your creative process."}</T></li>
      </ul>
    </section>
  );
}
