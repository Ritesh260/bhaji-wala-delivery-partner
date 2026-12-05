
"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

import {
  ArrowLeft,
  MapPin,
  Phone,
  Package,
  IndianRupee,
  CheckCircle2,
  Loader2,
  Truck,
  CreditCard,
  Wallet,
  X,
  ShieldCheck,
  Clock3,
} from "lucide-react";

import {
  getAssignedOrder,
  updatePartnerOrderStatus,
  reportDeliveryIssue,
} from "@/api/delivery_apis";

// ============================================
// ORDER STATUS FLOW
// ============================================

const statusFlow = {
  Confirmed: {
    next: "Preparing",
    button: "Start Preparing",
  },
  Preparing: {
    next: "Ready for Pickup",
    button: "Mark Ready for Pickup",
  },
  "Ready for Pickup": {
    next: "Picked Up",
    button: "Mark as Picked Up",
  },
  "Picked Up": {
    next: "Out for Delivery",
    button: "Start Delivery",
  },
  "Out for Delivery": {
    next: "Delivered",
    button: "Complete Delivery",
  },
};

// ============================================
// RESPONSE HELPER
// ============================================

const getOrderFromResponse = (response) => {
  const data = response?.data;

  return (
    data?.data?.order ||
    data?.data ||
    data?.order ||
    data?.assignedOrder ||
    null
  );
};

// ============================================
// DATE FORMATTER
// ============================================

const formatDate = (date) => {
  if (!date) return "N/A";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "N/A";
  }

  return parsedDate.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// ============================================
// CURRENCY FORMATTER
// ============================================

const formatAmount = (amount) => {
  return Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

// ============================================
// PAYMENT STATUS COLORS
// ============================================

const getPaymentStatusStyle = (status) => {
  switch (status) {
    case "Paid":
      return "bg-green-100 text-green-700";

    case "Pending":
      return "bg-yellow-100 text-yellow-700";

    case "Failed":
      return "bg-red-100 text-red-700";

    case "Refunded":
      return "bg-purple-100 text-purple-700";

    default:
      return "bg-gray-100 text-gray-700";
  }
};

// ============================================
// MAIN COMPONENT
// ============================================

export default function OrderDetailsPage() {
  const params = useParams();

  const orderId = params?.id;

  // ========================================
  // STATES
  // ========================================

  const [order, setOrder] = useState(null);

  const [loading, setLoading] = useState(true);

  const [actionLoading, setActionLoading] = useState(false);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");

  const [showCashConfirmation, setShowCashConfirmation] =
    useState(false);
  const [showIssueForm, setShowIssueForm] = useState(false);
  const [issueType, setIssueType] = useState("Customer unavailable");
  const [issueDetails, setIssueDetails] = useState("");

  // ========================================
  // FETCH ORDER
  // ========================================

  const fetchOrder = useCallback(async () => {
    if (!orderId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await getAssignedOrder();

      const assignedOrder = getOrderFromResponse(response);

      if (!assignedOrder) {
        setOrder(null);
        setError("No active assigned order found.");
        return;
      }

      const actualId = String(
        assignedOrder._id || assignedOrder.id || ""
      );

      const actualOrderNumber = String(
        assignedOrder.orderNumber || ""
      );

      const requestedId = String(orderId);

      if (
        requestedId !== actualId &&
        requestedId !== actualOrderNumber
      ) {
        setOrder(null);
        setError(
          "The requested order does not match your assigned order."
        );
        return;
      }

      setOrder(assignedOrder);
    } catch (err) {
      console.error("Order Details Error:", err);

      setError(
        err?.response?.data?.message ||
          "Unable to load order details."
      );
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  // ========================================
  // UPDATE ORDER STATUS
  // ========================================

  const performStatusUpdate = async (cashCollected = false) => {
    if (!order?._id || !statusFlow[order.orderStatus]) {
      return;
    }

    if (actionLoading) return;

    const nextStatus = statusFlow[order.orderStatus].next;

    // ========================================
    // FRONTEND PAYMENT SAFETY CHECK
    // ========================================

    if (nextStatus === "Delivered") {
      // COD pending: confirmation required
      if (
        order.paymentMethod === "COD" &&
        order.paymentStatus === "Pending" &&
        cashCollected !== true
      ) {
        setShowCashConfirmation(true);
        return;
      }

      // COD failed/refunded: block delivery
      if (
        order.paymentMethod === "COD" &&
        !["Pending", "Paid"].includes(order.paymentStatus)
      ) {
        setError(
          `COD payment cannot be completed. Current status: ${order.paymentStatus}`
        );
        return;
      }

      // Online payment must already be Paid
      if (
        order.paymentMethod === "Online" &&
        order.paymentStatus !== "Paid"
      ) {
        setError(
          "Online payment is not verified yet. Delivery cannot be completed."
        );
        return;
      }
    }

    try {
      setActionLoading(true);
      setError("");
      setSuccess("");

      // ========================================
      // PAYMENT PAYLOAD
      // ========================================

      const paymentPayload =
  nextStatus === "Delivered" &&
  order.paymentMethod === "COD"
    ? { cashCollected: cashCollected === true }
    : {};

console.log("DELIVERY STATUS PAYLOAD:", {
  status: nextStatus,
  ...paymentPayload,
});

      // ========================================
      // API CALL
      // ========================================

      const response = await updatePartnerOrderStatus(
        order._id,
        nextStatus,
        paymentPayload
      );

      const updatedOrder = getOrderFromResponse(response);

      // ========================================
      // UPDATE LOCAL ORDER
      // ========================================

      if (updatedOrder) {
        setOrder(updatedOrder);
      } else {
        setOrder((current) => ({
          ...current,
          orderStatus: nextStatus,

          ...(nextStatus === "Delivered"
            ? {
                deliveredAt: new Date().toISOString(),

                paymentStatus:
                  current.paymentMethod === "COD" &&
                  current.paymentStatus === "Pending" &&
                  cashCollected
                    ? "Paid"
                    : current.paymentStatus,
              }
            : {}),
        }));
      }

      setSuccess(
        nextStatus === "Delivered"
          ? "Order delivered successfully!"
          : `Order status updated to ${nextStatus}.`
      );

      setShowCashConfirmation(false);

      // ========================================
      // REFRESH ACTIVE ORDER
      // ========================================

      // Delivered orders are excluded from assigned-order API.
      if (nextStatus !== "Delivered") {
        const latestResponse = await getAssignedOrder();

        const latestOrder = getOrderFromResponse(latestResponse);

        if (latestOrder) {
          setOrder(latestOrder);
        }
      }
    } catch (err) {
      console.error("Status Update Error:", err);

      setError(
        err?.response?.data?.message ||
          "Unable to update order status."
      );
    } finally {
      setActionLoading(false);
    }
  };

  const submitIssue = async (event) => {
    event.preventDefault();
    if (!order?._id || actionLoading) return;
    try {
      setActionLoading(true); setError(""); setSuccess("");
      const { data } = await reportDeliveryIssue(order._id, { issue: issueType, details: issueDetails });
      setSuccess(data.message || "Issue sent to the admin."); setShowIssueForm(false); setIssueDetails("");
    } catch (err) { setError(err.response?.data?.message || "Unable to report issue"); }
    finally { setActionLoading(false); }
  };

  // ========================================
  // STATUS BUTTON CLICK
  // ========================================

  const handleStatusUpdate = () => {
    if (!order?._id || !statusFlow[order.orderStatus]) {
      return;
    }

    const nextStatus = statusFlow[order.orderStatus].next;

    if (nextStatus === "Delivered") {
      // COD pending: open cash confirmation modal
      if (
        order.paymentMethod === "COD" &&
        order.paymentStatus === "Pending"
      ) {
        setError("");
        setShowCashConfirmation(true);
        return;
      }

      // COD failed/refunded
      if (
        order.paymentMethod === "COD" &&
        !["Pending", "Paid"].includes(order.paymentStatus)
      ) {
        setError(
          `COD payment cannot be completed. Current status: ${order.paymentStatus}`
        );
        return;
      }

      // Online pending/failed/refunded
      if (
        order.paymentMethod === "Online" &&
        order.paymentStatus !== "Paid"
      ) {
        setError(
          "Online payment is not verified yet. Delivery cannot be completed."
        );
        return;
      }
    }

    performStatusUpdate(false);
  };

  // ========================================
  // LOADING SCREEN
  // ========================================

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-green-600" />
      </div>
    );
  }

  // ========================================
  // ORDER NOT FOUND
  // ========================================

  if (!order) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
        <Package className="mx-auto mb-3 h-12 w-12 text-gray-400" />

        <h2 className="text-lg font-bold text-gray-900">
          Order Not Found
        </h2>

        <p className="mt-2 text-sm text-gray-500">
          {error || "This order is not available."}
        </p>

        <Link
          href="/dashboard/orders"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-green-600 px-5 py-3 text-sm font-semibold text-white"
        >
          <ArrowLeft size={17} />
          Back to Orders
        </Link>
      </div>
    );
  }

  // ========================================
  // ORDER DATA
  // ========================================

  const currentStatus = order.orderStatus;

  const nextAction = statusFlow[currentStatus];

  const customer = order.user || order.customer || {};

  const address = order.deliveryAddress || order.address || {};

  const items = order.items || order.orderItems || [];

  const paymentMethod = order.paymentMethod || "COD";

  const paymentStatus = order.paymentStatus || "Pending";

  const isCOD = paymentMethod === "COD";

  const paymentDetails = order.paymentDetails || {};

  const addressText =
    typeof address === "string"
      ? address
      : [
          address.houseNo,
          address.fullAddress,
          address.addressLine,
          address.area,
          address.landmark,
          address.city,
          address.state,
          address.pincode,
        ]
          .filter(Boolean)
          .join(", ");

  const totalAmount = order.totalAmount ?? order.amount ?? 0;

  // ========================================
  // UI
  // ========================================

  return (
    <>
      <div className="space-y-6 pb-10">

        {/* HEADER */}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/dashboard/orders"
              className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-green-600"
            >
              <ArrowLeft size={17} />
              Back to Orders
            </Link>

            <h1 className="text-2xl font-bold text-gray-900">
              Order Details
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Order #{order.orderNumber || order._id}
            </p>
          </div>

          <span className="rounded-full bg-green-50 px-4 py-2 text-sm font-semibold text-green-700">
            {currentStatus}
          </span>
        </div>

        {/* ALERTS */}

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <X size={18} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">

          {/* LEFT SIDE */}

          <div className="space-y-6 lg:col-span-2">

            {/* CUSTOMER DETAILS */}

            <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="mb-5 text-lg font-bold text-gray-900">
                Customer Details
              </h2>

              <div className="space-y-4">

                <div>
                  <p className="text-xs text-gray-500">
                    Customer Name
                  </p>

                  <p className="mt-1 font-semibold text-gray-900">
                    {address.fullName ||
                      customer.name ||
                      order.customerName ||
                      "Customer"}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <Phone className="text-green-600" size={19} />

                  <div>
                    <p className="text-xs text-gray-500">
                      Phone Number
                    </p>

                    <p className="font-medium text-gray-900">
                      {address.phone ||
                        customer.phone ||
                        order.phone ||
                        "Not available"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin
                    className="mt-1 shrink-0 text-green-600"
                    size={19}
                  />

                  <div>
                    <p className="text-xs text-gray-500">
                      Delivery Address
                    </p>

                    <p className="mt-1 text-sm leading-6 text-gray-800">
                      {addressText || "Address not available"}
                    </p>
                  </div>
                </div>

              </div>
            </section>

            {!["Delivered", "Cancelled"].includes(currentStatus) && <section className="rounded-2xl border border-orange-100 bg-white p-5 shadow-sm"><h2 className="text-base font-bold">Delivery issue?</h2><p className="mt-1 text-sm text-gray-500">Report a problem to the admin. Only an admin can decide whether the order should be cancelled.</p><button type="button" onClick={() => setShowIssueForm(true)} className="mt-4 rounded-xl border border-orange-200 px-4 py-2.5 text-sm font-bold text-orange-700 hover:bg-orange-50">Report delivery issue</button></section>}

            {/* ORDER ITEMS */}

            <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="mb-5 flex items-center gap-2 text-lg font-bold text-gray-900">
                <Package className="text-green-600" size={21} />
                Order Items
              </h2>

              <div className="divide-y divide-gray-100">

                {items.map((item, index) => {
                  const product =
                    item.product || item.productId || {};

                  return (
                    <div
                      key={item._id || index}
                      className="flex items-center justify-between gap-4 py-4"
                    >
                      <div>
                        <p className="font-semibold text-gray-900">
                          {item.productName ||
                            product.name ||
                            item.name ||
                            "Product"}
                        </p>

                        <p className="mt-1 text-sm text-gray-500">
                          Quantity: {item.quantity || 1}{" "}
                          {item.unit || ""}
                        </p>
                      </div>

                      <p className="shrink-0 font-semibold text-gray-900">
                        ₹
                        {formatAmount(
                          item.lineTotal ??
                            item.total ??
                            item.price ??
                            0
                        )}
                      </p>
                    </div>
                  );
                })}

                {items.length === 0 && (
                  <p className="py-4 text-sm text-gray-500">
                    No items found.
                  </p>
                )}

              </div>

              <div className="mt-4 flex items-center justify-between border-t border-gray-200 pt-4">
                <span className="font-semibold text-gray-700">
                  Total Amount
                </span>

                <span className="flex items-center font-bold text-green-700">
                  <IndianRupee size={17} />
                  {formatAmount(totalAmount)}
                </span>
              </div>
            </section>

            {/* PAYMENT DETAILS */}

            <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="mb-5 flex items-center gap-2 text-lg font-bold text-gray-900">
                <CreditCard className="text-green-600" size={21} />
                Payment Details
              </h2>

              <div className="space-y-4">

                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-gray-500">
                    Payment Method
                  </span>

                  <span className="flex items-center gap-2 font-semibold text-gray-900">
                    {isCOD ? (
                      <Wallet size={17} className="text-green-600" />
                    ) : (
                      <CreditCard size={17} className="text-green-600" />
                    )}

                    {paymentMethod}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-gray-500">
                    Payment Status
                  </span>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${getPaymentStatusStyle(
                      paymentStatus
                    )}`}
                  >
                    {paymentStatus}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-gray-500">
                    Payment Amount
                  </span>

                  <span className="font-bold text-gray-900">
                    ₹{formatAmount(totalAmount)}
                  </span>
                </div>

                {paymentDetails.provider && (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm text-gray-500">
                      Payment Provider
                    </span>

                    <span className="text-sm font-medium text-gray-900">
                      {paymentDetails.provider}
                    </span>
                  </div>
                )}

                {paymentDetails.transactionId && (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm text-gray-500">
                      Transaction ID
                    </span>

                    <span className="max-w-[170px] truncate text-sm font-medium text-gray-900">
                      {paymentDetails.transactionId}
                    </span>
                  </div>
                )}

                {paymentDetails.paidAt && (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm text-gray-500">
                      Paid At
                    </span>

                    <span className="text-right text-sm font-medium text-gray-900">
                      {formatDate(paymentDetails.paidAt)}
                    </span>
                  </div>
                )}

                {/* COD PENDING */}

                {isCOD && paymentStatus === "Pending" && (
                  <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-3">
                    <p className="text-sm font-semibold text-yellow-800">
                      Cash on Delivery
                    </p>

                    <p className="mt-1 text-xs leading-5 text-yellow-700">
                      Collect ₹{formatAmount(totalAmount)} from the
                      customer. Confirm cash collection before
                      completing delivery.
                    </p>
                  </div>
                )}

                {/* ONLINE NOT PAID */}

                {!isCOD && paymentStatus !== "Paid" && (
                  <div className="rounded-xl border border-orange-200 bg-orange-50 p-3">
                    <p className="text-sm font-semibold text-orange-800">
                      Online payment is not confirmed
                    </p>

                    <p className="mt-1 text-xs leading-5 text-orange-700">
                      Delivery can only be completed after the
                      backend verifies the online payment.
                    </p>
                  </div>
                )}

                {/* COD FAILED / REFUNDED */}

                {isCOD &&
                  ["Failed", "Refunded"].includes(paymentStatus) && (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-3">
                      <p className="text-sm font-semibold text-red-800">
                        Payment cannot be collected
                      </p>

                      <p className="mt-1 text-xs leading-5 text-red-700">
                        Current payment status is {paymentStatus}.
                        Please contact the admin.
                      </p>
                    </div>
                  )}

                {/* PAYMENT PAID */}

                {paymentStatus === "Paid" && (
                  <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-3">
                    <ShieldCheck
                      size={19}
                      className="shrink-0 text-green-600"
                    />

                    <p className="text-sm font-semibold text-green-700">
                      Payment completed successfully
                    </p>
                  </div>
                )}

              </div>
            </section>

            {/* ORDER STATUS HISTORY */}

            <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="mb-5 text-lg font-bold text-gray-900">
                Order Status History
              </h2>

              <div className="space-y-5">

                {(order.statusHistory || []).map(
                  (history, index) => (
                    <div
                      key={history._id || index}
                      className="flex gap-3"
                    >
                      <CheckCircle2
                        size={20}
                        className="mt-0.5 shrink-0 text-green-600"
                      />

                      <div>
                        <p className="font-semibold text-gray-900">
                          {history.status}
                        </p>

                        {history.note && (
                          <p className="mt-1 text-sm text-gray-500">
                            {history.note}
                          </p>
                        )}

                        <p className="mt-1 flex items-center gap-1 text-xs text-gray-400">
                          <Clock3 size={12} />
                          {formatDate(
                            history.updatedAt ||
                              history.timestamp ||
                              history.createdAt
                          )}
                        </p>
                      </div>
                    </div>
                  )
                )}

                {(!order.statusHistory ||
                  order.statusHistory.length === 0) && (
                  <p className="text-sm text-gray-500">
                    No status history available.
                  </p>
                )}

              </div>
            </section>

          </div>

          {/* RIGHT SIDE */}

          <div className="space-y-6">

            {/* ORDER INFORMATION */}

            <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="mb-5 text-lg font-bold text-gray-900">
                Order Information
              </h2>

              <div className="space-y-4 text-sm">

                <div className="flex items-center justify-between gap-3">
                  <span className="text-gray-500">
                    Order ID
                  </span>

                  <span className="max-w-[160px] truncate font-medium text-gray-900">
                    {order.orderNumber || order._id}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-gray-500">
                    Order Status
                  </span>

                  <span className="font-semibold text-green-700">
                    {currentStatus}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-gray-500">
                    Order Date
                  </span>

                  <span className="text-right font-medium text-gray-900">
                    {formatDate(order.createdAt)}
                  </span>
                </div>

                {order.deliveredAt && (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-gray-500">
                      Delivered At
                    </span>

                    <span className="text-right font-medium text-green-700">
                      {formatDate(order.deliveredAt)}
                    </span>
                  </div>
                )}

              </div>
            </section>

            {/* STATUS ACTION */}

            <section className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
              <h2 className="mb-2 text-lg font-bold text-gray-900">
                Update Order Status
              </h2>

              <p className="mb-5 text-sm leading-6 text-gray-500">
                Update the order progress after completing each
                delivery step.
              </p>

              {nextAction ? (
                <>
                  <button
                    type="button"
                    onClick={handleStatusUpdate}
                    disabled={actionLoading}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-3.5 font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {actionLoading ? (
                      <>
                        <Loader2
                          size={19}
                          className="animate-spin"
                        />
                        Updating...
                      </>
                    ) : (
                      <>
                        <Truck size={19} />
                        {nextAction.button}
                      </>
                    )}
                  </button>

                  {currentStatus === "Out for Delivery" &&
                    isCOD &&
                    paymentStatus === "Pending" && (
                      <p className="mt-3 text-center text-xs leading-5 text-gray-500">
                        Cash collection confirmation is required
                        before completing delivery.
                      </p>
                    )}

                  {currentStatus === "Out for Delivery" &&
                    !isCOD &&
                    paymentStatus !== "Paid" && (
                      <p className="mt-3 text-center text-xs leading-5 text-red-600">
                        Online payment must be verified before
                        completing delivery.
                      </p>
                    )}
                </>
              ) : (
                <div className="rounded-xl bg-green-50 p-4 text-center">
                  <CheckCircle2
                    className="mx-auto mb-2 text-green-600"
                    size={28}
                  />

                  <p className="font-semibold text-green-700">
                    Order Completed
                  </p>

                  <p className="mt-1 text-sm text-green-600">
                    This order has been delivered successfully.
                  </p>
                </div>
              )}
            </section>

          </div>
        </div>
      </div>

      {/* =================================== */}
      {/* COD CASH CONFIRMATION MODAL */}
      {/* =================================== */}

      {showCashConfirmation && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">

          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">

            {/* MODAL HEADER */}

            <div className="flex items-center justify-between border-b border-gray-100 p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-100">
                  <Wallet className="text-green-700" size={23} />
                </div>

                <div>
                  <h3 className="font-bold text-gray-900">
                    Confirm Cash Collection
                  </h3>

                  <p className="text-xs text-gray-500">
                    Cash on Delivery
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowCashConfirmation(false)}
                disabled={actionLoading}
                className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            {/* MODAL BODY */}

            <div className="p-5">

              <div className="rounded-xl bg-green-50 p-5 text-center">
                <p className="text-sm font-medium text-green-700">
                  Amount to Collect
                </p>

                <p className="mt-2 flex items-center justify-center text-3xl font-extrabold text-green-800">
                  <IndianRupee size={25} />
                  {formatAmount(totalAmount)}
                </p>
              </div>

              <div className="mt-5">
                <p className="text-sm leading-6 text-gray-700">
                  Have you received the full payment of{" "}
                  <strong>
                    ₹{formatAmount(totalAmount)}
                  </strong>{" "}
                  from the customer?
                </p>

                <p className="mt-2 text-xs leading-5 text-gray-500">
                  Confirm only after receiving the complete cash
                  amount. Once confirmed, payment status will be
                  updated to Paid and the order will be marked
                  Delivered.
                </p>
              </div>

              {/* MODAL ACTIONS */}

              <div className="mt-6 space-y-3">

                <button
                  type="button"
                  onClick={() => performStatusUpdate(true)}
                  disabled={actionLoading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-3.5 font-bold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {actionLoading ? (
                    <>
                      <Loader2
                        size={19}
                        className="animate-spin"
                      />
                      Confirming...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={19} />
                      Yes, Cash Received
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setShowCashConfirmation(false)}
                  disabled={actionLoading}
                  className="w-full rounded-xl border border-gray-200 px-5 py-3 font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                >
                  Not Yet
                </button>

              </div>
            </div>
          </div>
        </div>
      )}

      {showIssueForm && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"><form onSubmit={submitIssue} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><h2 className="text-lg font-bold">Report delivery issue</h2><p className="mt-1 text-sm text-gray-500">Your report goes to the BhajiWala admin team.</p><label className="mt-5 block text-sm font-semibold">Issue type<select value={issueType} onChange={(event) => setIssueType(event.target.value)} className="mt-2 w-full rounded-xl border px-3 py-3">{["Customer unavailable", "Wrong address", "Vehicle issue", "Unable to deliver", "Other"].map((item) => <option key={item}>{item}</option>)}</select></label><label className="mt-4 block text-sm font-semibold">Details<textarea value={issueDetails} onChange={(event) => setIssueDetails(event.target.value)} maxLength={1000} rows={4} className="mt-2 w-full rounded-xl border px-3 py-3" placeholder="Add useful details for the admin" /></label><div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setShowIssueForm(false)} className="rounded-xl border px-4 py-2 text-sm">Close</button><button disabled={actionLoading} className="rounded-xl bg-orange-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{actionLoading ? "Sending…" : "Send report"}</button></div></form></div>}
    </>
  );
}
