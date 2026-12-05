import { Wallet, Clock3, IndianRupee, PackageCheck } from "lucide-react";

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

export default function EarningsSummary({ summary = {}, loading = false }) {
  const cards = [
    { title: "Today's Earnings", amount: money(summary.todayEarnings), note: `${summary.todayDeliveries || 0} deliveries today`, icon: IndianRupee },
    { title: "This Week", amount: money(summary.weekEarnings), note: "Earnings this week", icon: IndianRupee },
    { title: "This Month", amount: money(summary.monthEarnings), note: "Earnings this month", icon: IndianRupee },
    { title: "Total Earnings", amount: money(summary.totalEarnings), note: "All delivered orders", icon: Wallet },
    { title: "Available Balance", amount: money(summary.availableBalance), note: "Eligible for payout", icon: Wallet },
    { title: "Pending Payout", amount: money(summary.pendingBalance), note: "Reserved while reviewed", icon: Clock3 },
    { title: "Paid Amount", amount: money(summary.paidAmount), note: `Withdrawn ${money(summary.totalWithdrawals)}`, icon: IndianRupee },
    { title: "Total Deliveries", amount: Number(summary.totalDeliveries || 0).toLocaleString("en-IN"), note: `${summary.todayDeliveries || 0} today`, icon: PackageCheck },
  ];
  return <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
    {cards.map((card) => { const Icon = card.icon; return <div key={card.title} className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center justify-between gap-2"><p className="text-xs font-medium text-gray-500">{card.title}</p><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eaf7ee] text-[#16833b]"><Icon size={18} /></span></div>
      <h3 className="mt-3 text-2xl font-extrabold text-gray-900">{loading ? "…" : card.amount}</h3><p className="mt-1 text-[11px] text-gray-400">{card.note}</p>
    </div>; })}
  </div>;
}
