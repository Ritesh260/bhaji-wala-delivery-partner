"use client";

import PdfDownloadButton from "@/components/common/PdfDownloadButton";

import { useCallback, useEffect, useState } from "react";
import { Search, CalendarDays, PackageCheck, MapPin, IndianRupee, RefreshCw } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import { getPartnerDeliveryHistory } from "@/api/delivery_apis";
import { downloadPdf } from "@/utils/exportPdf";

export default function HistoryPage() {
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { const { data } = await getPartnerDeliveryHistory({ limit: 20, page, ...(filter === "All" ? {} : { status: filter }), search }); setOrders(data.orders || []); setPages(data.pages || 1); }
    catch (err) { setError(err.response?.data?.message || "Unable to load delivery history"); }
    finally { setLoading(false); }
  }, [filter, search, page]);
  useEffect(() => { const timer = window.setTimeout(load, 0); return () => window.clearTimeout(timer); }, [load]);
  const exportAll = async () => {
    const collected = []; let pageNumber = 1; let totalPages = pages;
    do { const { data } = await getPartnerDeliveryHistory({ limit: 100, page: pageNumber, ...(filter === "All" ? {} : { status: filter }), search }); collected.push(...(data.orders || [])); totalPages = data.pages || 1; pageNumber += 1; } while (pageNumber <= totalPages);
    downloadPdf("Delivery history", [{label:"Order",key:"orderNumber"},{label:"Customer",value:(o)=>o.deliveryAddress?.fullName||o.user?.name},{label:"Address",value:(o)=>[o.deliveryAddress?.area,o.deliveryAddress?.city,o.deliveryAddress?.pincode].filter(Boolean).join(", ")},{label:"Date",value:(o)=>new Date(o.deliveredAt||o.cancelledAt||o.createdAt).toLocaleString("en-IN")},{label:"Amount",key:"totalAmount"},{label:"Status",key:"orderStatus"},{label:"Cancellation",value:(o)=>o.cancellation?.reason}],collected,"delivery-history");
  };
  const delivered = orders.filter((item) => item.orderStatus === "Delivered").length;
  const cancelled = orders.filter((item) => item.orderStatus === "Cancelled").length;
  return <div className="space-y-6">
    <PageHeader title="Delivery History" description="View your completed and cancelled deliveries." action={<PdfDownloadButton title="Delivery history" columns={[]} rows={[]} onClick={exportAll} label="Download all PDF" />} />
    {error && <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</div>}
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{[["Records shown", orders.length], ["Completed", delivered], ["Cancelled", cancelled]].map(([label, value]) => <div key={label} className="rounded-2xl border border-gray-100 bg-white p-4"><p className="text-xs text-gray-500">{label}</p><h3 className="mt-2 text-2xl font-extrabold text-gray-900">{loading ? "—" : value}</h3></div>)}</div>
    <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"><div className="flex flex-wrap gap-2">{["All", "Delivered", "Cancelled"].map((value) => <button key={value} onClick={() => { setFilter(value); setPage(1); }} className={`rounded-lg px-3 py-2 text-xs font-bold ${filter === value ? "bg-[#16833b] text-white" : "bg-gray-100 text-gray-500"}`}>{value}</button>)}</div>
        <div className="flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2.5 sm:w-72"><Search size={16} className="text-gray-400" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search order or customer" className="w-full text-xs outline-none" /><button onClick={load} aria-label="Refresh" className="text-gray-500"><RefreshCw size={14} /></button></div></div>
      {loading ? <p className="py-12 text-center text-sm text-gray-500">Loading delivery records…</p> : orders.length ? <div className="divide-y divide-gray-100">{orders.map((order) => <div key={order._id} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center sm:px-5"><div className="flex min-w-0 items-start gap-3"><div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${order.orderStatus === "Delivered" ? "bg-green-50 text-green-600" : "bg-red-50 text-red-500"}`}><PackageCheck size={19} /></div><div className="min-w-0"><p className="text-sm font-bold text-gray-900">{order.orderNumber} · {order.deliveryAddress?.fullName || order.user?.name || "Customer"}</p><p className="mt-1 flex items-start gap-1 text-xs text-gray-500"><MapPin size={13} className="mt-0.5 shrink-0" />{[order.deliveryAddress?.area, order.deliveryAddress?.city, order.deliveryAddress?.pincode].filter(Boolean).join(", ") || "Address unavailable"}</p><p className="mt-1 flex items-center gap-1 text-[11px] text-gray-400"><CalendarDays size={12} />{new Date(order.deliveredAt || order.cancelledAt || order.createdAt).toLocaleString("en-IN")}</p>{order.cancellation?.reason && <p className="mt-1 text-xs text-red-600">Cancellation: {order.cancellation.reason}</p>}</div></div><div className="flex items-center justify-between gap-3 sm:block sm:text-right"><span className={`rounded-full px-3 py-1 text-[10px] font-bold ${order.orderStatus === "Delivered" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}>{order.orderStatus}</span><p className="mt-1 flex items-center justify-end text-sm font-extrabold text-gray-900"><IndianRupee size={14} />{Number(order.totalAmount || 0).toLocaleString("en-IN")}</p></div></div>)}</div> : <p className="py-12 text-center text-sm text-gray-400">No delivery records found.</p>}
      {!loading && pages > 1 && <div className="flex items-center justify-between border-t p-4 text-sm"><button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Previous</button><span>Page {page} of {pages}</span><button disabled={page >= pages} onClick={() => setPage(page + 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Next</button></div>}
    </section>
  </div>;
}
