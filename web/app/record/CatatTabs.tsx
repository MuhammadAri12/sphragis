"use client";

import { useState, type ReactNode } from "react";
import { T, useT } from "@/lib/i18n";

export function CatatTabs({ account, wallet }: { account: ReactNode; wallet: ReactNode }) {
  const t = useT();
  const [tab, setTab] = useState<"account" | "wallet">("account");
  return (
    <div>
      <div className="segmented" role="tablist" aria-label={t("How to record")}>
        <button role="tab" id="tab-account" aria-controls="panel-account" aria-selected={tab === "account"} onClick={() => setTab("account")}>
          <span><T>{"With an account"}</T></span>
          <small><T>{"Free, up to 2 works"}</T></small>
        </button>
        <button role="tab" id="tab-wallet" aria-controls="panel-wallet" aria-selected={tab === "wallet"} onClick={() => setTab("wallet")}>
          <span><T>{"With a wallet"}</T></span>
          <small><T>{"You pay the network fee"}</T></small>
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
