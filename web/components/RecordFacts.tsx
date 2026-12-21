import type { ChainRecord } from "@/lib/chain";
import { chain, explorerAddressUrl } from "@/lib/chain";
import { formatWaktu } from "@/lib/format";

/** Rincian record on-chain dalam bentuk daftar fakta. */
export function RecordFacts({ record, txHash }: { record: ChainRecord; txHash?: string | null }) {
  const w = formatWaktu(record.timestamp);
  const addrUrl = explorerAddressUrl(record.registrant);
  const txUrl = txHash && chain.blockExplorers ? `${chain.blockExplorers.default.url}/tx/${txHash}` : null;
  return (
    <dl className="facts">
      <dt>Waktu</dt>
      <dd>
        {w.wib}
        <br />
        <span className="muted small">{w.utc}</span>
      </dd>
      <dt>Hash</dt>
      <dd className="mono">{record.hash}</dd>
      <dt>Pencatat</dt>
      <dd className="mono">{addrUrl ? <a href={addrUrl} target="_blank" rel="noreferrer">{record.registrant}</a> : record.registrant}</dd>
      <dt>Jaringan</dt>
      <dd>{chain.name}</dd>
      {txHash && (
        <>
          <dt>Transaksi</dt>
          <dd className="mono">{txUrl ? <a href={txUrl} target="_blank" rel="noreferrer">{txHash}</a> : txHash}</dd>
        </>
      )}
    </dl>
  );
}
