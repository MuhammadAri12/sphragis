"use client";

import { useState, type ReactNode } from "react";

export function CatatTabs({ account, wallet }: { account: ReactNode; wallet: ReactNode }) {
  const [tab, setTab] = useState<"account" | "wallet">("account");
  return (
    <div>
      <div className="segmented" role="tablist" aria-label="Cara mencatat">
        <button role="tab" id="tab-account" aria-controls="panel-account" aria-selected={tab === "account"} onClick={() => setTab("account")}>
          <span>Lewat akun</span>
          <small>Gratis, cukup email</small>
        </button>
        <button role="tab" id="tab-wallet" aria-controls="panel-wallet" aria-selected={tab === "wallet"} onClick={() => setTab("wallet")}>
          <span>Pakai wallet</span>
          <small>Bayar biaya jaringan sendiri</small>
        </button>
      </div>
      <div role="tabpanel" id="panel-account" aria-labelledby="tab-account" hidden={tab !== "account"}>
        {account}
      </div>
      <div role="tabpanel" id="panel-wallet" aria-labelledby="tab-wallet" hidden={tab !== "wallet"}>
        {wallet}
      </div>
    </div>
  );
}
