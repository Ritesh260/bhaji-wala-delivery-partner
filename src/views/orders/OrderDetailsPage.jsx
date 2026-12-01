
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  MapPin,
  Phone,
  Package,
  Clock3,
  IndianRupee,
  CheckCircle2,
  Loader2,
  Truck,
} from "lucide-react";

import {
  getAssignedOrder,
  updatePartnerOrderStatus,
} from "@/api/delivery_apis";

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

const formatDate = (date) => {
  if (!date) return "N/A";

  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function OrderDetailsPage() {
  const params = useParams();
  const router = useRouter();

  const orderId = params?.id;

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  
const fetchOrder = async () => {
  try {
    setLoading(true);
    setError("");

    const response = await getAssignedOrder();

    console.log("DETAILS PAGE PARAM:", orderId);
    console.log("ASSIGNED ORDER RESPONSE:", response.data);

    const assignedOrder = getOrderFromResponse(response);

    console.log("EXTRACTED ASSIGNED ORDER:", assignedOrder);

    if (!assignedOrder) {
      setOrder(null);
      setError("Assigned order API returned no order.");
      return;
    }

    const actualId = String(
      assignedOrder._id || assignedOrder.id || ""
    );

    const actualOrderNumber = String(
      assignedOrder.orderNumber || ""
    );

    const requestedId = String(orderId || "");

    if (
      requestedId !== actualId &&
      requestedId !== actualOrderNumber
    ) {
      setOrder(null);
      setError(
        `Order mismatch. Requested: ${requestedId}, Assigned: ${actualId}`
      );
      return;
    }

    setOrder(assignedOrder);
  } catch (err) {
    console.error("Order Details Error:", err);

    setError(
      err.response?.data?.message ||
        "Unable to load order details."
    );
  } finally {
    setLoading(false);
  }
};


 useEffect(() => {
  console.log("ORDER DETAILS COMPONENT LOADED");
  console.log("PARAMS:", params);
  console.log("ORDER ID:", orderId);

  if (orderId) {
    console.log("FETCHING ASSIGNED ORDER...");
    fetchOrder();
  }
}, [orderId]);

  const handleStatusUpdate = async () => {
    if (!order?._id || !statusFlow[order.orderStatus]) return;

    const nextStatus = statusFlow[order.orderStatus].next;

    try {
      setActionLoading(true);
      setError("");
      setSuccess("");

      await updatePartnerOrderStatus(order._id, nextStatus);

      setSuccess(`Order status updated to ${nextStatus}.`);

      // Fetch the latest order from backend
      const response = await getAssignedOrder();
      const updatedOrder = getOrderFromResponse(response);

      if (updatedOrder) {
        setOrder(updatedOrder);
      }
    } catch (err) {
      console.error("Status Update Error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to update order status."
      );
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-green-600" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
        <Package className="mx-auto mb-3 h-12 w-12 text-gray-400" />
        <h2 className="text-lg font-bold text-gray-900">
          Order Not Found
        </h2>
        <p className="mt-2 text-sm text-gray-500">{error}</p>

        <Link
          href="/dashboard/orders"
          className="mt-5 inline-flex rounded-xl bg-green-600 px-5 py-3 text-sm font-semibold text-white"
        >
          Back to Orders
        </Link>
      </div>
    );
  }

  const currentStatus = order.orderStatus;
  const nextAction = statusFlow[currentStatus];

  const customer = order.user || order.customer || {};
  const address = order.deliveryAddress || order.address || {};

  const addressText =
    typeof address === "string"
      ? address
      : [
          address.fullAddress,
          address.addressLine,
          address.house,
          address.area,
          address.landmark,
          address.city,
          address.state,
          address.pincode,
        ]
          .filter(Boolean)
          .join(", ");

  const items = order.items || order.orderItems || [];

  return (
    <div className="space-y-6 pb-10">
      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/dashboard/orders"
            className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-green-600"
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
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* LEFT */}
        <div className="space-y-6 lg:col-span-2">
          {/* CUSTOMER */}
          <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="mb-5 text-lg font-bold text-gray-900">
              Customer Details
            </h2>

            <div className="space-y-4">
              <div>
                <p className="text-xs text-gray-500">Customer Name</p>
                <p className="mt-1 font-semibold text-gray-900">
                  {customer.name || order.customerName || "Customer"}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <Phone className="text-green-600" size={19} />
                <div>
                  <p className="text-xs text-gray-500">Phone Number</p>
                  <p className="font-medium text-gray-900">
                    {customer.phone || order.phone || "Not available"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="mt-1 text-green-600" size={19} />
                <div>
                  <p className="text-xs text-gray-500">
                    Delivery Address
                  </p>
                  <p className="mt-1 text-sm text-gray-800">
                    {addressText || "Address not available"}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* ITEMS */}
          <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="mb-5 flex items-center gap-2 text-lg font-bold text-gray-900">
              <Package className="text-green-600" />
              Order Items
            </h2>

            <div className="divide-y divide-gray-100">
              {items.map((item, index) => {
                const product = item.product || item.productId || {};

                return (
                  <div
                    key={item._id || index}
                    className="flex items-center justify-between gap-4 py-4"
                  >
                    <div>
                      <p className="font-semibold text-gray-900">
                        {product.name || item.name || "Product"}
                      </p>

                      <p className="mt-1 text-sm text-gray-500">
                        Quantity: {item.quantity || 1}{" "}
                        {item.unit || ""}
                      </p>
                    </div>

                    <p className="font-semibold text-gray-900">
                      ₹
                      {item.lineTotal ??
                        item.total ??
                        item.price ??
                        0}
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
                {order.totalAmount ?? order.amount ?? 0}
              </span>
            </div>
          </section>

          {/* STATUS HISTORY */}
          <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="mb-5 text-lg font-bold text-gray-900">
              Order Status History
            </h2>

            <div className="space-y-5">
              {(order.statusHistory || []).map((history, index) => (
                <div key={history._id || index} className="flex gap-3">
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

                    <p className="mt-1 text-xs text-gray-400">
                      {formatDate(history.timestamp || history.createdAt)}
                    </p>
                  </div>
                </div>
              ))}

              {(!order.statusHistory ||
                order.statusHistory.length === 0) && (
                <p className="text-sm text-gray-500">
                  No status history available.
                </p>
              )}
            </div>
          </section>
        </div>

        {/* RIGHT */}
        <div className="space-y-6">
          {/* ORDER INFO */}
          <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="mb-5 text-lg font-bold text-gray-900">
              Order Information
            </h2>

            <div className="space-y-4 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-gray-500">Order ID</span>
                <span className="max-w-[160px] truncate font-medium text-gray-900">
                  {order.orderNumber || order._id}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-gray-500">Payment</span>
                <span className="font-medium text-gray-900">
                  {order.paymentMethod || "N/A"}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-gray-500">Payment Status</span>
                <span className="font-medium text-gray-900">
                  {order.paymentStatus || "N/A"}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-gray-500">Order Date</span>
                <span className="font-medium text-gray-900">
                  {formatDate(order.createdAt)}
                </span>
              </div>
            </div>
          </section>

          {/* STATUS ACTION */}
          <section className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
            <h2 className="mb-2 text-lg font-bold text-gray-900">
              Update Order Status
            </h2>

            <p className="mb-5 text-sm text-gray-500">
              Update the order progress after completing each delivery step.
            </p>

            {nextAction ? (
              <button
                type="button"
                onClick={handleStatusUpdate}
                disabled={actionLoading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-3.5 font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {actionLoading ? (
                  <>
                    <Loader2 size={19} className="animate-spin" />
                    Updating...
                  </>
                ) : (
                  <>
                    <Truck size={19} />
                    {nextAction.button}
                  </>
                )}
              </button>
            ) : (
              <div className="rounded-xl bg-green-50 p-4 text-center">
                <CheckCircle2 className="mx-auto mb-2 text-green-600" size={28} />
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
  );
}
