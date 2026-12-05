import { ArrowDownLeft, CalendarDays, IndianRupee } from "lucide-react";

export default function EarningsHistory({ earnings = [], loading = false, page = 1, pages = 1, onPageChange }) {
  return <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
    <div className="border-b border-gray-100 p-5 sm:p-6"><h2 className="text-lg font-bold text-gray-900">Earning History</h2><p className="mt-1 text-xs text-gray-500">Earnings from completed deliveries</p></div>
    {loading ? <p className="p-8 text-center text-sm text-gray-500">Loading earnings…</p> : earnings.length ? <div className="divide-y divide-gray-100">
      {earnings.map((item) => <details key={item._id} className="p-4 sm:px-6"><summary className="flex cursor-pointer list-none items-center justify-between gap-3">
        <span className="flex min-w-0 items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#eaf7ee] text-[#16833b]"><ArrowDownLeft size={19} /></span><span className="min-w-0"><span className="block truncate text-sm font-bold text-gray-800">{item.orderNumber}</span><span className="mt-1 flex items-center gap-1 text-[11px] text-gray-400"><CalendarDays size={12} />{new Date(item.earningDate).toLocaleString("en-IN")}</span></span></span>
        <span className="shrink-0 text-right"><span className="flex items-center justify-end text-sm font-extrabold text-gray-900"><IndianRupee size={14} />{Number(item.netEarning || 0).toLocaleString("en-IN")}</span><span className="mt-1 block text-[10px] font-bold text-green-600">{item.earningStatus}</span></span>
      </summary><div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-gray-50 p-4 text-xs sm:grid-cols-3"><p>Base <b className="block">₹{item.baseEarning}</b></p><p>Distance <b className="block">₹{item.distanceBonus}</b></p><p>Weight <b className="block">₹{item.weightBonus}</b></p><p>Peak hour <b className="block">₹{item.peakHourBonus}</b></p><p>Incentive <b className="block">₹{item.incentiveBonus}</b></p><p>Distance record <b className="block">{item.distanceKm == null ? "Unavailable" : `${item.distanceKm} km (${item.distanceMethod})`}</b></p></div></details>)}
    </div> : <p className="px-5 py-12 text-center text-sm text-gray-400">No completed delivery earnings yet.</p>}
    {!loading && pages > 1 && <div className="flex items-center justify-between border-t p-4 text-sm"><button disabled={page <= 1} onClick={() => onPageChange(page - 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Previous</button><span>Page {page} of {pages}</span><button disabled={page >= pages} onClick={() => onPageChange(page + 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Next</button></div>}
  </section>;
}
