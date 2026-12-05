"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, PackageCheck, Wallet } from "lucide-react";
import { getPartnerFinanceSummary } from "@/api/delivery_apis";

export default function DeliveryStats() {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { let active = true; getPartnerFinanceSummary().then(({ data }) => { if (active) setSummary(data.summary); }).catch((err) => { if (active) setError(err.response?.data?.message || "Stats unavailable"); }); return () => { active = false; }; }, []);
  const cards = [
    { label: "Completed Deliveries", value: summary?.totalDeliveries ?? "—", icon: PackageCheck, color: "text-green-600", bg: "bg-green-50" },
    { label: "Today's Deliveries", value: summary?.todayDeliveries ?? "—", icon: CheckCircle2, color: "text-blue-600", bg: "bg-blue-50" },
    { label: "Available Balance", value: summary ? `₹${Number(summary.availableBalance || 0).toLocaleString("en-IN")}` : "—", icon: Wallet, color: "text-orange-600", bg: "bg-orange-50" },
  ];
  return <div><div className="grid grid-cols-1 gap-3 sm:grid-cols-3">{cards.map(({ label, value, icon: Icon, color, bg }) => <article key={label} className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm"><span className={`flex h-10 w-10 items-center justify-center rounded-xl ${bg} ${color}`}><Icon size={20} /></span><p className="mt-4 text-xs text-gray-500">{label}</p><p className="mt-1 text-2xl font-extrabold text-gray-900">{value}</p></article>)}</div>{error && <p className="mt-2 text-xs text-red-600">{error}</p>}</div>;
}
