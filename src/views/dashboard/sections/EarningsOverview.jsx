"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Wallet } from "lucide-react";
import { getPartnerFinanceSummary } from "@/api/delivery_apis";

export default function EarningsOverview() {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { let active = true; getPartnerFinanceSummary().then(({ data }) => { if (active) setSummary(data.summary); }).catch((err) => { if (active) setError(err.response?.data?.message || "Earnings unavailable"); }); return () => { active = false; }; }, []);
  const amount = Number(summary?.todayEarnings || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 });
  return <section className="h-full rounded-2xl bg-[#16833b] p-5 text-white shadow-sm sm:p-6">
    <div className="flex items-center justify-between"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15"><Wallet size={21} /></span><Link href="/dashboard/earnings" className="rounded-lg p-2 hover:bg-white/10" aria-label="View earnings"><ArrowUpRight size={19} /></Link></div>
    <p className="mt-5 text-sm text-green-100">Today&apos;s earnings</p><h2 className="mt-1 text-3xl font-extrabold">{summary ? `₹${amount}` : error ? "—" : "Loading…"}</h2>
    <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/20 pt-4 text-xs"><p className="text-green-100">Available balance<b className="mt-1 block text-base text-white">₹{Number(summary?.availableBalance || 0).toLocaleString("en-IN")}</b></p><p className="text-green-100">Completed today<b className="mt-1 block text-base text-white">{summary?.todayDeliveries || 0}</b></p></div>
  </section>;
}
