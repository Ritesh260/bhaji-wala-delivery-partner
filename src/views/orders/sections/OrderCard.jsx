
import Link from "next/link";
import {
  MapPin,
  Package,
  Clock3,
  ChevronRight,
  Phone,
  CheckCircle2,
  XCircle,
  IndianRupee,
  Loader2,
} from "lucide-react";

const statusStyles = {
  New: "bg-orange-50 text-orange-700",
  Accepted: "bg-blue-50 text-blue-700",
  "Picked Up": "bg-purple-50 text-purple-700",
  "Out for Delivery": "bg-indigo-50 text-indigo-700",
  Delivered: "bg-green-50 text-green-700",
};

export default function OrderCard({
  order,
  onAccept,
  onReject,
  actionLoading,
}) {
  const isNew = order.status === "New";
  const isAccepting = actionLoading === "accept";
  const isRejecting = actionLoading === "reject";
  const isLoading = Boolean(actionLoading);

  return (
    <article className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm transition hover:shadow-md sm:p-5">
      {/* Order Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
        <div>
          <p className="text-[11px] font-medium text-gray-400">
            ORDER ID
          </p>
          <h3 className="mt-1 text-sm font-extrabold text-gray-900">
            {order.id}
          </h3>
        </div>

        <span
          className={`rounded-full px-3 py-1.5 text-[10px] font-bold ${
            statusStyles[order.status] || "bg-gray-100 text-gray-600"
          }`}
        >
          {order.status}
        </span>
      </div>

      {/* Order Information */}
      <div className="py-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eaf7ee] text-[#16833b]">
            <Package size={19} />
          </div>

          <div className="min-w-0 flex-1">
            <h4 className="text-sm font-bold text-gray-900">
              {order.customer}
            </h4>

            <p className="mt-1 text-xs text-gray-500">
              {order.items} items in this order
            </p>
          </div>

          <p className="flex items-center text-sm font-extrabold text-gray-900">
            <IndianRupee size={14} />
            {order.amount}
          </p>
        </div>

        <div className="mt-4 space-y-2.5">
          <p className="flex items-start gap-2 text-xs leading-5 text-gray-500">
            <MapPin
              size={15}
              className="mt-0.5 shrink-0 text-[#16833b]"
            />
            <span>{order.address}</span>
          </p>

          <p className="flex items-center gap-2 text-xs text-gray-500">
            <Clock3 size={15} className="text-[#16833b]" />
            {order.time}
          </p>

          {order.phone && (
            <p className="flex items-center gap-2 text-xs text-gray-500">
              <Phone size={15} className="text-[#16833b]" />
              {order.phone}
            </p>
          )}
        </div>
      </div>

      {/* Accept / Reject Actions */}
      {isNew && (
        <div className="grid grid-cols-2 gap-3 border-t border-gray-100 py-4">
          <button
            type="button"
            onClick={() => onReject?.(order)}
            disabled={isLoading}
            className="flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-3 py-3 text-xs font-bold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isRejecting ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <XCircle size={16} />
            )}
            {isRejecting ? "Rejecting..." : "Reject Order"}
          </button>

          <button
            type="button"
            onClick={() => onAccept?.(order)}
            disabled={isLoading}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#16833b] px-3 py-3 text-xs font-bold text-white transition hover:bg-[#116b30] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isAccepting ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <CheckCircle2 size={16} />
            )}
            {isAccepting ? "Accepting..." : "Accept Order"}
          </button>
        </div>
      )}

      {/* Delivery Details */}
      <div className="flex items-center justify-between border-t border-gray-100 pt-4">
        <span className="text-xs font-medium text-gray-400">
          Delivery details
        </span>

        <Link
          href={`/dashboard/orders/${order.id}`}
          className="flex items-center gap-1 rounded-lg bg-[#eaf7ee] px-3 py-2 text-xs font-bold text-[#16833b] hover:bg-[#dff1e5]"
        >
          View Details
          <ChevronRight size={15} />
        </Link>
      </div>
    </article>
  );
}
