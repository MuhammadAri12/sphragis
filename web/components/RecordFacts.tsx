import { T } from "@/lib/i18n";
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
      <div>
        <dt><T>Time</T></dt>
        <dd>
          {w.utc}
          <br />
          <span className="muted small">{w.wib}</span>
        </dd>
      </div>
      <div>
        <dt><T>Fingerprint</T></dt>
        <dd className="mono">{record.hash}</dd>
      </div>
      <div>
        <dt><T>Recorded by</T></dt>
        <dd className="mono">
          {addrUrl ? (
            <a href={addrUrl} target="_blank" rel="noreferrer">
              {record.registrant}
            </a>
          ) : (
            record.registrant
          )}
        </dd>
      </div>
      <div>
        <dt><T>Network</T></dt>
        <dd>{chain.name}</dd>
      </div>
      {txHash && (
        <div>
          <dt><T>Transaction</T></dt>
          <dd className="mono">
            {txUrl ? (
              <a href={txUrl} target="_blank" rel="noreferrer">
                {txHash}
              </a>
            ) : (
              txHash
            )}
          </dd>
        </div>
      )}
    </dl>
  );
}
