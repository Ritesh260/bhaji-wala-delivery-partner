
"use client";

import PdfDownloadButton from "@/components/common/PdfDownloadButton";

import { useCallback, useEffect, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import EarningsSummary from "./sections/EarningsSummary";
import EarningsChart from "./sections/EarningsChart";
import EarningsHistory from "./sections/EarningsHistory";
import { getPartnerFinanceSummary, getPartnerEarnings, getPartnerPayouts, getPartnerCOD, requestPartnerPayout } from "@/api/delivery_apis";
import { IndianRupee, RefreshCw } from "lucide-react";
import { downloadPdf } from "@/utils/exportPdf";

export default function EarningsPage() {
  const [summary, setSummary] = useState({});
  const [earnings, setEarnings] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [cod, setCod] = useState({ totals: {}, settlements: [] });
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [summaryResponse, earningsResponse, payoutResponse, codResponse] = await Promise.all([
        getPartnerFinanceSummary(), getPartnerEarnings({ limit: 20, page }), getPartnerPayouts(), getPartnerCOD(),
      ]);
      setSummary(summaryResponse.data.summary || {});
      setEarnings(earningsResponse.data.earnings || []);
      setPages(earningsResponse.data.pages || 1);
      setPayouts(payoutResponse.data.payouts || []);
      setCod(codResponse.data || { totals: {}, settlements: [] });
    } catch (loadError) { setError(loadError.response?.data?.message || "Unable to load earnings data."); }
    finally { setLoading(false); }
  }, [page]);
  useEffect(() => { const timer = window.setTimeout(load, 0); window.addEventListener("partnerFinanceUpdated", load); return () => { window.clearTimeout(timer); window.removeEventListener("partnerFinanceUpdated", load); }; }, [load]);
  const exportEarnings = async () => { const collected=[]; let pageNumber=1; let totalPages=pages; do { const {data}=await getPartnerEarnings({limit:100,page:pageNumber}); collected.push(...(data.earnings||[])); totalPages=data.pages||1; pageNumber+=1; } while(pageNumber<=totalPages); downloadPdf("Delivery earnings",[{label:"Order",value:(e)=>e.order?.orderNumber||e.orderNumber},{label:"Date",value:(e)=>new Date(e.earningDate||e.createdAt).toLocaleDateString("en-IN")},{label:"Base",key:"baseEarning"},{label:"Distance",key:"distanceBonus"},{label:"Bonuses",value:(e)=>(e.weightBonus||0)+(e.peakHourBonus||0)+(e.incentiveBonus||0)},{label:"Net",key:"netEarning"},{label:"Paid",key:"paidAmount"},{label:"Status",key:"earningStatus"}],collected,"delivery-earnings"); };
  const submitPayout = async (event) => {
    event.preventDefault(); setBusy(true); setMessage(""); setError("");
    try { const result = await requestPartnerPayout(Number(amount)); setMessage(result.data.message || "Payout request sent for review."); setAmount(""); await load(); }
    catch (submitError) { setError(submitError.response?.data?.message || "Unable to request payout."); }
    finally { setBusy(false); }
  };
  return (
    <div className="space-y-6">
      <PageHeader
        title="My Earnings"
        description="Track your income, incentives and payouts."
        action={<PdfDownloadButton title="Delivery earnings" columns={[]} rows={earnings} onClick={exportEarnings} label="Download all earnings PDF" />}
      />
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {message && <p role="status" className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">{message}</p>}
      <EarningsSummary summary={summary} loading={loading} />
      <EarningsChart earnings={earnings} />
      <EarningsHistory earnings={earnings} loading={loading} page={page} pages={pages} onPageChange={setPage} />
      <section className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between"><div><h2 className="font-bold">Request a payout</h2><p className="mt-1 text-xs text-gray-500">Available balance: ₹{Number(summary.availableBalance || 0).toLocaleString("en-IN")}</p></div><button onClick={load} aria-label="Refresh financial data" className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"><RefreshCw size={17} /></button></div>
          <form onSubmit={submitPayout} className="mt-4 flex flex-col gap-3 sm:flex-row"><label className="flex flex-1 items-center gap-2 rounded-xl border border-gray-200 px-3"><IndianRupee size={16} /><input required type="number" min="1" step="1" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="Amount" className="w-full py-3 outline-none" /></label><button disabled={busy || loading} className="rounded-xl bg-green-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? "Sending…" : "Request payout"}</button></form>
          <p className="mt-2 text-xs text-gray-400">The request is reviewed by BhajiWala. A request does not initiate a bank transfer.</p>
        </div>
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"><h2 className="font-bold">COD cash settlement</h2><div className="mt-4 grid grid-cols-3 gap-3 text-xs"><p>Collected<b className="mt-1 block text-base text-gray-900">₹{Number(cod.totals?.collected || 0).toLocaleString("en-IN")}</b></p><p>Remitted<b className="mt-1 block text-base text-gray-900">₹{Number(cod.totals?.remitted || 0).toLocaleString("en-IN")}</b></p><p>Outstanding<b className="mt-1 block text-base text-orange-600">₹{Number(cod.totals?.outstanding || 0).toLocaleString("en-IN")}</b></p></div><p className="mt-3 text-xs text-gray-400">COD cash is accounted separately from delivery earnings.</p></div>
      </section>
      <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"><div className="flex items-center justify-between gap-3"><h2 className="font-bold">Payout history</h2><PdfDownloadButton title="Payout history" columns={[{label:"Date",value:(p)=>new Date(p.createdAt).toLocaleDateString("en-IN")},{label:"Amount",key:"amount"},{label:"Status",key:"status"},{label:"UTR",key:"utr"}]} rows={payouts} filename="payout-history" /></div>{payouts.length ? <div className="mt-3 divide-y">{payouts.map((payout) => <div key={payout._id} className="flex justify-between gap-3 py-3 text-sm"><span>{new Date(payout.createdAt).toLocaleDateString("en-IN")} · {payout.status}{payout.utr ? ` · ${payout.utr}` : ""}</span><b>₹{Number(payout.amount).toLocaleString("en-IN")}</b></div>)}</div> : <p className="mt-3 text-sm text-gray-500">No payout requests yet.</p>}</section>
    </div>
  );
}
