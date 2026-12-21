"use client";

import { useState, type ReactNode } from "react";

export function CatatTabs({ account, wallet }: { account: ReactNode; wallet: ReactNode }) {
  const [tab, setTab] = useState<"account" | "wallet">("account");
  return (
    <div>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "account"} onClick={() => setTab("account")}>
          Lewat akun (gratis)
        </button>
        <button role="tab" aria-selected={tab === "wallet"} onClick={() => setTab("wallet")}>
          Pakai wallet saya
        </button>
      </div>
      <div role="tabpanel" hidden={tab !== "account"}>
        {account}
      </div>
      <div role="tabpanel" hidden={tab !== "wallet"}>
        {wallet}
      </div>
    </div>
  );
}
