"use client";

import { useMemo, useState } from "react";

export default function EarningsChart({ earnings = [] }) {
  const [period, setPeriod] = useState("week");
  const data = useMemo(() => {
    const days = period === "week" ? 7 : 30;
    const end = new Date(); end.setHours(23, 59, 59, 999);
    const start = new Date(end); start.setDate(start.getDate() - days + 1); start.setHours(0, 0, 0, 0);
    const buckets = new Map();
    for (let i = 0; i < days; i += 1) {
      const date = new Date(start); date.setDate(start.getDate() + i);
      const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
      buckets.set(key, { label: period === "week" ? date.toLocaleDateString("en-IN", { weekday: "short" }) : String(date.getDate()), amount: 0 });
    }
    for (const earning of earnings) {
      const date = new Date(earning.earningDate);
      if (date < start || date > end) continue;
      const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
      if (buckets.has(key)) buckets.get(key).amount += Number(earning.netEarning || 0);
    }
    return [...buckets.values()];
  }, [earnings, period]);
  const max = Math.max(1, ...data.map((item) => item.amount));
  return <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold text-gray-900">Earnings Overview</h2><p className="mt-1 text-xs text-gray-500">Credited earnings by delivery date</p></div>
      <div className="flex rounded-xl bg-gray-100 p-1">{["week", "month"].map((value) => <button key={value} onClick={() => setPeriod(value)} className={`rounded-lg px-3 py-2 text-xs font-bold capitalize ${period === value ? "bg-white text-[#16833b] shadow-sm" : "text-gray-500"}`}>{value}</button>)}</div>
    </div>
    <div className="mt-8 flex h-52 items-end justify-between gap-2 sm:gap-5">{data.map((item, index) => <div key={`${item.label}-${index}`} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
      <span className="text-[9px] font-semibold text-gray-400 sm:text-[11px]">₹{Math.round(item.amount)}</span>
      <div className="flex h-[145px] w-full items-end justify-center"><div title={`₹${item.amount}`} className="w-full max-w-10 rounded-t-lg bg-[#16833b] transition-all" style={{ height: `${(item.amount / max) * 100}%`, minHeight: item.amount ? 5 : 0 }} /></div>
      <span className="text-[10px] font-medium text-gray-400">{item.label}</span>
    </div>)}</div>
  </section>;
}
