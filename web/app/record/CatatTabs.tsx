"use client";

import { useState, type ReactNode } from "react";

export function CatatTabs({ account, wallet }: { account: ReactNode; wallet: ReactNode }) {
  const [tab, setTab] = useState<"account" | "wallet">("account");
  return (
    <div>
      <div className="segmented" role="tablist" aria-label="How to record">
        <button role="tab" id="tab-account" aria-controls="panel-account" aria-selected={tab === "account"} onClick={() => setTab("account")}>
          <span>With an account</span>
          <small>Free, just an email</small>
        </button>
        <button role="tab" id="tab-wallet" aria-controls="panel-wallet" aria-selected={tab === "wallet"} onClick={() => setTab("wallet")}>
          <span>With a wallet</span>
          <small>You pay the network fee</small>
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
