"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, MapPin } from "lucide-react";
import Link from "next/link";
import { getDeliveryPartnerProfile, getPartnerNotifications } from "@/api/delivery_apis";

export default function Header() {
  const [partner, setPartner] = useState(null);
  const [notificationCount, setNotificationCount] = useState(0);
  const refreshNotifications = useCallback(async () => { try { const { data } = await getPartnerNotifications(); setNotificationCount(data.notifications?.length || 0); } catch { setNotificationCount(0); } }, []);
  useEffect(() => {
    let active = true;
    getDeliveryPartnerProfile().then(({ data }) => { if (active) setPartner(data?.data || {}); }).catch(() => { if (active) setPartner({}); });
    const initialTimer = window.setTimeout(refreshNotifications, 0);
    window.addEventListener("partnerFinanceUpdated", refreshNotifications);
    const timer = window.setInterval(refreshNotifications, 60000);
    return () => { active = false; window.clearTimeout(initialTimer); window.clearInterval(timer); window.removeEventListener("partnerFinanceUpdated", refreshNotifications); };
  }, [refreshNotifications]);
  const name = partner?.fullName || "Delivery Partner";
  const initials = name.split(/\s+/).map((word) => word[0]).join("").slice(0, 2).toUpperCase();
  return <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-gray-100 bg-white/95 px-4 backdrop-blur sm:px-7 lg:px-9"><div><div className="flex items-center gap-2 text-sm font-semibold text-gray-800"><MapPin size={17} className="text-[#16833b]" />{partner ? [partner.city, partner.pincode].filter(Boolean).join(" · ") || "Delivery Partner" : "Loading profile…"}</div><p className="mt-0.5 text-[11px] text-gray-400">BhajiWala Partner Panel</p></div><div className="flex items-center gap-3 sm:gap-5"><Link href="/dashboard/notifications" aria-label="Notifications" className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gray-50 text-gray-600 hover:bg-green-50 hover:text-[#16833b]"><Bell size={19} />{notificationCount > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-bold text-white">{notificationCount > 9 ? "9+" : notificationCount}</span>}</Link><div className="flex items-center gap-2.5"><div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#eaf7ee] text-sm font-bold text-[#16833b]">{initials || "DP"}</div><div className="hidden sm:block"><p className="text-sm font-bold text-gray-800">{partner ? name : "Loading…"}</p><p className="text-[11px] text-gray-400">Delivery Partner</p></div></div></div></header>;
}
