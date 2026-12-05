
"use client";

import PdfDownloadButton from "@/components/common/PdfDownloadButton";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Package,
  RefreshCw,
  AlertCircle,
  Bike,
} from "lucide-react";

import PageHeader from "@/components/common/PageHeader";
import OrderTabs from "./sections/OrderTabs";
import OrderCard from "./sections/OrderCard";

import {
  getAssignedOrder,
  acceptAssignedOrder,
  rejectAssignedOrder,
} from "@/api/delivery_apis";

const formatDate = (date) => {
  if (!date) return "Recently assigned";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Recently assigned";
  }

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getOrderStatus = (order) => {
  if (order?.deliveryPartner?.assignmentStatus === "Assigned") {
    return "New";
  }

  if (order?.deliveryPartner?.assignmentStatus === "Accepted") {
    const status = order.orderStatus;

    if (status === "Picked Up") return "Picked Up";
    if (status === "Out for Delivery") return "Out for Delivery";
    if (status === "Delivered") return "Delivered";

    return "Accepted";
  }

  const status = order?.orderStatus;

  if (status === "Picked Up") return "Picked Up";
  if (status === "Out for Delivery") return "Out for Delivery";
  if (status === "Delivered") return "Delivered";
  if (status === "Confirmed" || status === "Preparing" || status === "Ready for Pickup") {
    return "Accepted";
  }

  return status || "New";
};

const formatOrder = (order) => {
  if (!order) return null;

  const address = order.deliveryAddress || {};

  const addressParts = [
    address.houseNo,
    address.area,
    address.landmark,
    address.city,
    address.state,
    address.pincode,
  ].filter(Boolean);

  const itemCount = Array.isArray(order.items)
    ? order.items.reduce(
        (total, item) => total + Number(item.quantity || 1),
        0
      )
    : 0;

  return {
    id: order._id,
    orderNumber: order.orderNumber || order._id,
    customer:
      address.fullName ||
      order.customer?.name ||
      order.user?.name ||
      "Customer",
    phone: address.phone || order.customer?.phone || "",
    address: addressParts.join(", ") || "Delivery address not available",
    items: itemCount,
    amount: Number(order.totalAmount || 0),
    status: getOrderStatus(order),
    time: formatDate(order.createdAt || order.deliveryPartner?.assignedAt),
    paymentMethod: order.paymentMethod || "COD",
    raw: order,
  };
};

export default function OrdersPage() {
  const [activeTab, setActiveTab] = useState("All");
  const [search, setSearch] = useState("");

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState("");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Fetch currently assigned order
  const fetchAssignedOrder = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");
      setSuccessMessage("");

      const response = await getAssignedOrder();

      const assignedOrder =
        response?.data?.order ??
        response?.data?.data?.order ??
        response?.data?.data ??
        null;

      setOrder(assignedOrder ? formatOrder(assignedOrder) : null);
    } catch (err) {
      console.error("Assigned order fetch error:", err);

      setError(
        err?.response?.data?.message ||
          "Unable to load your assigned order. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAssignedOrder();
  }, [fetchAssignedOrder]);

  // Accept order
  const handleAcceptOrder = async (selectedOrder) => {
    if (!selectedOrder?.id || actionLoading) return;

    try {
      setActionLoading("accept");
      setError("");
      setSuccessMessage("");

      const response = await acceptAssignedOrder(selectedOrder.id);

      if (response?.data?.success === false) {
        throw new Error(response.data.message || "Unable to accept order");
      }

      setOrder((current) =>
        current
          ? {
              ...current,
              status: "Accepted",
            }
          : current
      );

      setSuccessMessage(
        response?.data?.message || "Order accepted successfully!"
      );

      // Get the latest order status from backend
      await fetchAssignedOrder(true);
    } catch (err) {
      console.error("Accept order error:", err);

      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to accept this order."
      );
    } finally {
      setActionLoading("");
    }
  };

  // Reject order
  const handleRejectOrder = async (selectedOrder) => {
    if (!selectedOrder?.id || actionLoading) return;

    const confirmed = window.confirm(
      "Are you sure you want to reject this delivery order?"
    );

    if (!confirmed) return;

    try {
      setActionLoading("reject");
      setError("");
      setSuccessMessage("");

      const response = await rejectAssignedOrder(selectedOrder.id);

      if (response?.data?.success === false) {
        throw new Error(response.data.message || "Unable to reject order");
      }

      setOrder(null);
      setActiveTab("All");
      setSearch("");

      setSuccessMessage(
        response?.data?.message || "Order rejected successfully."
      );
    } catch (err) {
      console.error("Reject order error:", err);

      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to reject this order."
      );
    } finally {
      setActionLoading("");
    }
  };

  // Dynamic order counts
  const counts = useMemo(() => {
    const currentStatus = order?.status;

    return {
      All: order ? 1 : 0,
      New: currentStatus === "New" ? 1 : 0,
      Accepted: currentStatus === "Accepted" ? 1 : 0,
      "Picked Up": currentStatus === "Picked Up" ? 1 : 0,
      Delivered: currentStatus === "Delivered" ? 1 : 0,
    };
  }, [order]);

  // Search and tab filtering
  const filteredOrders = useMemo(() => {
    if (!order) return [];

    const matchesTab =
      activeTab === "All" || order.status === activeTab;

    const searchValue = search.trim().toLowerCase();

    const matchesSearch =
      !searchValue ||
      order.id?.toLowerCase().includes(searchValue) ||
      order.orderNumber?.toLowerCase().includes(searchValue) ||
      order.customer?.toLowerCase().includes(searchValue) ||
      order.phone?.includes(searchValue);

    return matchesTab && matchesSearch ? [order] : [];
  }, [order, activeTab, search]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Orders"
        description="View and manage your assigned delivery orders."
        action={
          <div className="flex flex-wrap gap-2"><PdfDownloadButton title="Assigned orders" columns={[{label:"Order",key:"orderNumber"},{label:"Customer",key:"customer"},{label:"Phone",key:"phone"},{label:"Items",key:"itemCount"},{label:"Total",key:"total"},{label:"Status",key:"status"},{label:"Address",key:"address"}]} rows={filteredOrders} filename="assigned-orders" /><button
            type="button"
            onClick={() => fetchAssignedOrder(true)}
            disabled={refreshing || loading || Boolean(actionLoading)}
            className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-bold text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={refreshing ? "animate-spin" : ""}
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button></div>
        }
      />

      {/* Success Message */}
      {successMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
          <Package size={17} />
          {successMessage}
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Search */}
      <div className="relative">
        <Search
          size={18}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
        />

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by order ID, customer or phone..."
          className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-11 pr-4 text-sm text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-[#16833b] focus:ring-2 focus:ring-[#16833b]/10"
        />
      </div>

      {/* Order Tabs */}
      <OrderTabs
        activeTab={activeTab}
        onChange={setActiveTab}
        counts={counts}
      />

      {/* Loading State */}
      {loading ? (
        <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-gray-100 bg-white">
          <RefreshCw
            size={28}
            className="animate-spin text-[#16833b]"
          />
          <p className="mt-3 text-sm font-semibold text-gray-700">
            Loading your orders...
          </p>
          <p className="mt-1 text-xs text-gray-400">
            Please wait a moment
          </p>
        </div>
      ) : filteredOrders.length > 0 ? (
        <div className="space-y-4">
          {filteredOrders.map((item) => (
            <OrderCard
              key={item.id}
              order={item}
              onAccept={handleAcceptOrder}
              onReject={handleRejectOrder}
              actionLoading={actionLoading}
            />
          ))}
        </div>
      ) : (
        /* Empty State */
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-white px-5 py-10 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#eaf7ee] text-[#16833b]">
            {order ? (
              <Search size={27} />
            ) : (
              <Bike size={29} />
            )}
          </div>

          <h3 className="mt-4 text-base font-extrabold text-gray-900">
            {order
              ? "No matching orders"
              : "No order assigned yet"}
          </h3>

          <p className="mt-2 max-w-sm text-sm leading-6 text-gray-500">
            {order
              ? "Try changing your search text or selecting another status tab."
              : "When a delivery order is assigned to you, it will appear here. Make sure your availability is online."}
          </p>

          <button
            type="button"
            onClick={() => {
              setActiveTab("All");
              setSearch("");
              fetchAssignedOrder(true);
            }}
            disabled={refreshing}
            className="mt-5 flex items-center gap-2 rounded-xl bg-[#16833b] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#116b30] disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              className={refreshing ? "animate-spin" : ""}
            />
            Check for Orders
          </button>
        </div>
      )}
    </div>
  );
}
