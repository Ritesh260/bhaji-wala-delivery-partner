"use client";

import { useEffect, useState } from "react";
import { MapPin, CalendarDays, Sparkles } from "lucide-react";
import { getDeliveryPartnerProfile } from "@/api/delivery_apis";

export default function WelcomeSection() {
  const [today] = useState(() => new Date().toLocaleDateString("en-IN", { weekday: "long", day: "2-digit", month: "long", year: "numeric" }));
  const [partner, setPartner] = useState(null);
  useEffect(() => {
    let active = true;
    getDeliveryPartnerProfile().then(({ data }) => { if (active) setPartner(data?.data || {}); }).catch(() => { if (active) setPartner({}); });
    return () => { active = false; };
  }, []);
  const firstName = partner?.fullName?.trim().split(/\s+/)[0] || "there";
  const serviceArea = [partner?.city, partner?.pincode].filter(Boolean).join(" · ") || "Not set";
  return <section className="relative overflow-hidden rounded-2xl border border-green-100 bg-gradient-to-r from-white via-white to-green-50 p-5 shadow-sm sm:p-7"><div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-green-100/50 blur-3xl" /><div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center"><div><div className="mb-3 inline-flex items-center gap-2 rounded-full border border-green-100 bg-green-50 px-3 py-1.5"><Sparkles size={14} className="text-[#16833b]" /><span className="text-[11px] font-bold uppercase tracking-wider text-[#16833b]">Delivery Partner</span></div><h1 className="text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">Welcome back, {partner ? firstName : "…"}!</h1><p className="mt-2 max-w-lg text-sm leading-6 text-gray-500">Your live delivery activity and earnings are ready when you are.</p></div><div className="flex flex-wrap gap-3"><div className="flex min-w-[145px] items-center gap-3 rounded-xl border border-gray-100 bg-white px-3.5 py-3 shadow-sm"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-50"><CalendarDays size={17} className="text-[#16833b]" /></span><span><span className="block text-[10px] font-medium uppercase tracking-wide text-gray-400">Today</span><span className="mt-0.5 block text-xs font-bold text-gray-800">{today || "Loading…"}</span></span></div><div className="flex min-w-[145px] items-center gap-3 rounded-xl border border-gray-100 bg-white px-3.5 py-3 shadow-sm"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-50"><MapPin size={17} className="text-[#16833b]" /></span><span><span className="block text-[10px] font-medium uppercase tracking-wide text-gray-400">Service area</span><span className="mt-0.5 block text-xs font-bold text-gray-800">{partner ? serviceArea : "Loading…"}</span></span></div></div></div><div className="absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-[#16833b] via-green-400 to-transparent" /></section>;
}
