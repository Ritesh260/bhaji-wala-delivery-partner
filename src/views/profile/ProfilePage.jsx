"use client";

import { useEffect, useState } from "react";
import { UserRound, Phone, Mail, MapPin, Bike, FileText, ShieldCheck, CalendarDays, CreditCard, Save, Loader2 } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import { getDeliveryPartnerProfile, getPartnerBankDetails, updatePartnerBankDetails, getPartnerFinanceSummary } from "@/api/delivery_apis";

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [bank, setBank] = useState({ accountHolder: "", accountNumber: "", ifscCode: "", bankName: "" });
  const [bankStatus, setBankStatus] = useState("pending");
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    let active = true;
    Promise.all([getDeliveryPartnerProfile(), getPartnerBankDetails(), getPartnerFinanceSummary()]).then(([profileResult, bankResult, financeResult]) => {
      if (!active) return;
      setProfile(profileResult.data?.data || {});
      setBank({ accountHolder: bankResult.data?.bankDetails?.accountHolder || "", accountNumber: "", ifscCode: bankResult.data?.bankDetails?.ifscCode || "", bankName: bankResult.data?.bankDetails?.bankName || "" });
      setBankStatus(bankResult.data?.bankDetails?.verificationStatus || "pending");
      setSummary(financeResult.data?.summary || {});
    }).catch((err) => { if (active) setError(err.response?.data?.message || "Unable to load partner profile"); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const saveBank = async (event) => {
    event.preventDefault(); setSaving(true); setError(""); setMessage("");
    try { const result = await updatePartnerBankDetails(bank); setBankStatus(result.data?.bankDetails?.verificationStatus || "pending"); setBank((old) => ({ ...old, accountNumber: "" })); setMessage("Bank details saved and sent for verification."); }
    catch (err) { setError(err.response?.data?.message || "Unable to save bank details"); }
    finally { setSaving(false); }
  };
  const name = profile?.fullName || "Delivery Partner";
  const details = [
    ["Full name", name, UserRound], ["Mobile number", profile?.mobile, Phone], ["Email address", profile?.email, Mail],
    ["City", [profile?.city, profile?.pincode].filter(Boolean).join(" "), MapPin], ["Vehicle", profile?.vehicleType, Bike], ["Vehicle number", profile?.vehicleNumber, CreditCard],
  ];
  return <div className="space-y-6"><PageHeader title="My Profile" description="Your verified partner details and payout bank account." />
    {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}{message && <p role="status" className="rounded-xl bg-green-50 p-4 text-sm text-green-700">{message}</p>}
    <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"><div className="h-28 bg-gradient-to-r from-[#16833b] to-[#43ad62]" /><div className="px-5 pb-6 sm:px-7"><div className="-mt-12 flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-white bg-[#eaf7ee] text-3xl font-extrabold text-[#16833b] shadow-sm">{name.split(" ").map((part) => part[0]).join("").slice(0, 2)}</div><div className="mt-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-extrabold">{loading ? "Loading…" : name}</h2><p className="mt-1 text-xs text-gray-400">Partner ID: {profile?._id || "—"}</p></div><span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-3 py-1.5 text-[10px] font-bold text-green-700"><ShieldCheck size={13} />{profile?.applicationStatus || "—"}</span></div><div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3"><div className="rounded-xl bg-gray-50 p-3"><Bike size={17} className="text-green-700" /><b className="mt-2 block text-lg">{summary.totalDeliveries || 0}</b><p className="text-[10px] text-gray-400">Completed deliveries</p></div><div className="rounded-xl bg-gray-50 p-3"><CalendarDays size={17} className="text-blue-500" /><b className="mt-2 block text-lg">{profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : "—"}</b><p className="text-[10px] text-gray-400">Partner since</p></div><div className="col-span-2 rounded-xl bg-gray-50 p-3 sm:col-span-1"><CreditCard size={17} className="text-orange-500" /><b className="mt-2 block text-lg">₹{Number(summary.availableBalance || 0).toLocaleString("en-IN")}</b><p className="text-[10px] text-gray-400">Available earnings</p></div></div></div></section>
    <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6"><h2 className="mb-5 font-bold">Partner Information</h2><div className="grid grid-cols-1 gap-5 sm:grid-cols-2">{details.map(([label, value, Icon]) => <div key={label}><label className="mb-2 block text-xs font-semibold text-gray-500">{label}</label><div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 px-3 py-3"><Icon size={17} className="shrink-0 text-gray-400" /><p className="text-sm text-gray-800">{loading ? "Loading…" : value || "—"}</p></div></div>)}</div></section>
    <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center justify-between gap-3"><div><h2 className="font-bold">Payout Bank Details</h2><p className="mt-1 text-xs text-gray-500">Account numbers are masked in account views. Changes require verification.</p></div><span className={`rounded-full px-3 py-1 text-[10px] font-bold ${bankStatus === "verified" ? "bg-green-50 text-green-700" : "bg-orange-50 text-orange-700"}`}>{bankStatus}</span></div>
      <div className="mt-4 flex items-center gap-3 rounded-xl bg-gray-50 p-4 text-sm"><FileText size={18} className="text-gray-500" /><span>{bank.bankName || "No bank saved"} · {bank.accountHolder || ""}</span></div>
      <form onSubmit={saveBank} className="mt-5 grid gap-4 sm:grid-cols-2">{[["accountHolder", "Account holder name", "text"], ["accountNumber", "Account number", "password"], ["ifscCode", "IFSC code", "text"], ["bankName", "Bank name", "text"]].map(([key, label, type]) => <label key={key} className="text-xs font-semibold text-gray-600">{label}<input required type={type} autoComplete="off" value={bank[key]} onChange={(event) => setBank((old) => ({ ...old, [key]: event.target.value }))} className="mt-2 w-full rounded-xl border border-gray-200 px-3 py-3 text-sm" placeholder={key === "accountNumber" ? "Re-enter to replace account number" : label} /></label>)}<div className="sm:col-span-2"><button disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-[#16833b] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}{saving ? "Saving…" : "Save bank details"}</button></div></form>
    </section>
  </div>;
}
