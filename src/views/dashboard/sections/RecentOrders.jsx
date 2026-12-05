"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, PackageCheck } from "lucide-react";
import { getPartnerDeliveryHistory } from "@/api/delivery_apis";
import PdfDownloadButton from "@/components/common/PdfDownloadButton";

export default function RecentOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => { let active = true; getPartnerDeliveryHistory({ limit: 5 }).then(({ data }) => { if (active) setOrders(data.orders || []); }).catch((err) => { if (active) setError(err.response?.data?.message || "Unable to load recent deliveries"); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, []);
  return <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 p-5"><div><h2 className="text-base font-bold text-gray-900">Recent Deliveries</h2><p className="mt-1 text-xs text-gray-500">Your latest completed and cancelled orders</p></div><div className="flex items-center gap-3"><PdfDownloadButton title="Recent deliveries" columns={[{ label: "Order", key: "orderNumber" }, { label: "Customer", value: (order) => order.deliveryAddress?.fullName || order.user?.name || "Customer" }, { label: "Date", value: (order) => new Date(order.deliveredAt || order.cancelledAt || order.createdAt).toLocaleString("en-IN") }, { label: "Amount", key: "totalAmount" }, { label: "Status", key: "orderStatus" }]} rows={orders} filename="recent-deliveries" label="Export PDF" /><Link href="/dashboard/history" className="flex items-center gap-1 text-xs font-bold text-[#16833b]">History <ArrowRight size={14} /></Link></div></div>
    {loading ? <p className="p-6 text-sm text-gray-500">Loading deliveries…</p> : error ? <p className="p-6 text-sm text-red-600">{error}</p> : orders.length ? <div className="divide-y divide-gray-100">{orders.map((order) => <div key={order._id} className="flex items-center justify-between gap-3 p-4"><div className="flex min-w-0 items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-700"><PackageCheck size={18} /></span><div className="min-w-0"><p className="truncate text-sm font-bold text-gray-900">{order.orderNumber}</p><p className="mt-1 truncate text-xs text-gray-500">{order.deliveryAddress?.fullName || order.user?.name || "Customer"} · {new Date(order.deliveredAt || order.cancelledAt || order.createdAt).toLocaleDateString("en-IN")}</p></div></div><div className="shrink-0 text-right"><p className="text-sm font-bold">₹{Number(order.totalAmount || 0).toLocaleString("en-IN")}</p><span className={`text-[10px] font-bold ${order.orderStatus === "Delivered" ? "text-green-700" : "text-red-600"}`}>{order.orderStatus}</span></div></div>)}</div> : <p className="p-8 text-center text-sm text-gray-500">No delivery history yet.</p>}
  </section>;
}
