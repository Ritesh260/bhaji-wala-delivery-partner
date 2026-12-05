"use client";

import PdfDownloadButton from "@/components/common/PdfDownloadButton";

import { useCallback, useEffect, useState } from "react";
import { Bell, Package, Wallet, Clock3, RefreshCw } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import { getPartnerNotifications } from "@/api/delivery_apis";

const iconMap = { order: Package, wallet: Wallet };
export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => { setLoading(true); setError(""); try { const { data } = await getPartnerNotifications(); setNotifications(data.notifications || []); } catch (err) { setError(err.response?.data?.message || "Unable to load notifications"); } finally { setLoading(false); } }, []);
  useEffect(() => { const timer = window.setTimeout(load, 0); window.addEventListener("partnerFinanceUpdated", load); return () => { window.clearTimeout(timer); window.removeEventListener("partnerFinanceUpdated", load); }; }, [load]);
  return <div className="space-y-6"><PageHeader title="Notifications" description="Recent order, earning, payout, and issue updates." action={<div className="flex flex-wrap gap-2"><PdfDownloadButton title="Notifications" columns={[{label:"Date",value:(n)=>new Date(n.createdAt).toLocaleString("en-IN")},{label:"Type",key:"type"},{label:"Title",key:"title"},{label:"Message",key:"message"}]} rows={notifications} filename="notifications" /><button onClick={load} disabled={loading} className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-bold text-[#16833b] hover:bg-green-50"><RefreshCw size={15} /> Refresh</button></div>} />
    {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
    <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">{loading ? <p className="p-10 text-center text-sm text-gray-500">Loading notifications…</p> : notifications.length ? <div className="divide-y divide-gray-100">{notifications.map((item) => { const Icon = iconMap[item.type] || Bell; return <article key={item.id} className="flex gap-3 p-4 sm:gap-4 sm:p-5"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eaf7ee] text-[#16833b]"><Icon size={20} /></div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-bold text-gray-900">{item.title}</h3><span className="flex items-center gap-1 text-[10px] text-gray-400"><Clock3 size={11} />{new Date(item.createdAt).toLocaleString("en-IN")}</span></div><p className="mt-1 text-xs leading-5 text-gray-500">{item.message}</p></div></article>; })}</div> : <div className="px-5 py-16 text-center"><Bell size={38} className="mx-auto text-gray-300" /><h3 className="mt-3 font-bold text-gray-800">No updates yet</h3><p className="mt-1 text-sm text-gray-400">Order and wallet updates will appear here.</p></div>}</section>
  </div>;
}
