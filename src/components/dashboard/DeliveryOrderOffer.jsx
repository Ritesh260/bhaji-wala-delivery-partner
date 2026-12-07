
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

import {
  MapPin,
  Package,
  Clock3,
  CheckCircle2,
  XCircle,
  Loader2,
  IndianRupee,
} from "lucide-react";

import {
  getCurrentOrderOffer,
  acceptOrderOffer,
  rejectOrderOffer,
} from "@/api/delivery_apis";

const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/?$/, "");

export default function DeliveryOrderOffer() {
  const [offer, setOffer] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [message, setMessage] = useState("");

  const offerRef = useRef(null);
  const processingRef = useRef(false);

  // REMOVE OFFER
  const removeOffer = useCallback((orderId) => {
    setOffer((current) => {
      if (!orderId || current?.orderId === orderId) {
        offerRef.current = null;
        return null;
      }

      return current;
    });

    setSecondsLeft(0);
  }, []);

  // SOCKET CONNECTION
  useEffect(() => {
    const token = localStorage.getItem("deliveryPartnerToken");

    console.log("========== DELIVERY SOCKET DEBUG ==========");
    console.log("Socket URL:", SOCKET_URL);
    console.log("Partner token available:", Boolean(token));

    if (!token) {
      console.error("Delivery partner token not found!");
      return;
    }

    if (!SOCKET_URL) {
      console.error("Socket URL is missing!");
      return;
    }

    const socket = io(SOCKET_URL, {
      auth: {
        token,
      },
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      timeout: 20000,
    });

    // CONNECT
    socket.on("connect", () => {
      console.log(
        "Delivery partner socket connected:",
        socket.id
      );

      getCurrentOrderOffer()
        .then(({ data }) => {
          const currentOffer = data?.offer;
          if (!currentOffer?.orderId || !currentOffer?.expiresAt) return;
          offerRef.current = currentOffer;
          setOffer(currentOffer);
          setMessage("");
        })
        .catch((error) => {
          console.error("Unable to recover current delivery offer:", error.message);
        });
    });

    // CONNECTION ERROR
    socket.on("connect_error", (error) => {
      console.error(
        "Delivery partner socket connection error:",
        error.message
      );
    });

    // DISCONNECT
    socket.on("disconnect", (reason) => {
      console.warn(
        "Delivery partner socket disconnected:",
        reason
      );
    });

    // RECONNECT ATTEMPT
    socket.io.on("reconnect_attempt", (attempt) => {
      console.log("Socket reconnect attempt:", attempt);
    });

    // NEW DELIVERY OFFER
    socket.on("delivery:order-offer", (data) => {
      console.log(
        "========== NEW DELIVERY OFFER RECEIVED =========="
      );

      console.log("Offer payload:", data);

      if (!data?.orderId || !data?.expiresAt) {
        console.error("Invalid delivery offer payload:", data);
        return;
      }

      offerRef.current = data;

      setOffer(data);
      setMessage("");
      setProcessing(false);

      processingRef.current = false;

      console.log("Delivery offer displayed successfully!");
    });

    // OFFER EXPIRED
    socket.on("delivery:offer-expired", (data) => {
      console.log("Delivery offer expired:", data);

      removeOffer(data?.orderId);

      setMessage("This order offer has expired.");
    });

    // OFFER ACCEPTED
    socket.on("delivery:offer-accepted", (data) => {
      console.log("Delivery offer accepted:", data);

      removeOffer(data?.orderId);
    });

    // OFFER REJECTED
    socket.on("delivery:offer-rejected", (data) => {
      console.log("Delivery offer rejected:", data);

      removeOffer(data?.orderId);
    });

    const notifyFinancialUpdate = (eventName) => (data) => {
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("partnerFinanceUpdated", { detail: { eventName, data } }));
    };
    socket.on("partner:earning-credited", notifyFinancialUpdate("earning"));
    socket.on("partner:payout-updated", notifyFinancialUpdate("payout"));
    socket.on("partner:cod-settlement-updated", notifyFinancialUpdate("cod"));
    socket.on("partner:delivery-issue-updated", notifyFinancialUpdate("issue"));
    socket.on("partner:order-cancelled", (data) => {
      if (data?.orderId) removeOffer(data.orderId);
      notifyFinancialUpdate("order-cancelled")(data);
    });

    return () => {
      console.log("Cleaning up delivery partner socket...");

      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [removeOffer]);

  // OFFER COUNTDOWN
  useEffect(() => {
    if (!offer?.expiresAt) return;

    const updateTimer = () => {
      const remaining = Math.max(
        0,
        Math.ceil(
          (new Date(offer.expiresAt).getTime() - Date.now()) / 1000
        )
      );

      setSecondsLeft(remaining);

      if (remaining === 0) {
        removeOffer(offer.orderId);
        setMessage("This order offer has expired.");
      }
    };

    updateTimer();

    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [offer, removeOffer]);

  // ACCEPT ORDER
  const handleAccept = async () => {
    if (!offer || processingRef.current || secondsLeft <= 0) {
      return;
    }

    processingRef.current = true;
    setProcessing(true);
    setMessage("");

    try {
      console.log("Accepting delivery order:", offer.orderId);

      await acceptOrderOffer(offer.orderId);

      removeOffer(offer.orderId);

      setMessage("Order accepted successfully!");

      window.dispatchEvent(
        new Event("partner-order-updated")
      );

      console.log("Delivery order accepted successfully!");
    } catch (error) {
      console.error("Accept order error:", error);

      const errorMessage =
        error.response?.data?.message ||
        "Unable to accept this order.";

      setMessage(errorMessage);

      if (
        error.response?.status === 409 ||
        error.response?.status === 404
      ) {
        removeOffer(offer.orderId);
      }
    } finally {
      processingRef.current = false;
      setProcessing(false);
    }
  };

  // REJECT ORDER
  const handleReject = async () => {
    if (!offer || processingRef.current) {
      return;
    }

    processingRef.current = true;
    setProcessing(true);
    setMessage("");

    try {
      console.log("Rejecting delivery order:", offer.orderId);

      await rejectOrderOffer(
        offer.orderId,
        "Partner rejected the offer"
      );

      removeOffer(offer.orderId);

      setMessage("Order rejected.");

      console.log("Delivery order rejected successfully!");
    } catch (error) {
      console.error("Reject order error:", error);

      setMessage(
        error.response?.data?.message ||
        "Unable to reject this order."
      );
    } finally {
      processingRef.current = false;
      setProcessing(false);
    }
  };

  // NO ACTIVE OFFER
  if (!offer) {
    return message ? (
      <div className="mb-5 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-600">
        {message}
      </div>
    ) : null;
  }

  // DELIVERY ADDRESS
  const address = offer.deliveryAddress || {};

  const addressText = [
    address.fullName,
    address.houseNo,
    address.addressLine,
    address.area,
    address.landmark,
    address.city,
    address.state,
    address.pincode,
  ]
    .filter(Boolean)
    .join(", ");

  const items = offer.items || [];

  // OFFER UI
  return (
    <section className="mb-6 overflow-hidden rounded-2xl border-2 border-[#16833b]/20 bg-white shadow-lg">

      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#16833b] px-5 py-4 text-white">

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-white/80">
            New Delivery Request
          </p>

          <h2 className="mt-1 text-lg font-extrabold">
            Order #{offer.orderNumber || offer.orderId}
          </h2>
        </div>

        <div className="flex items-center gap-2 rounded-xl bg-white/15 px-3 py-2">
          <Clock3 size={18} />

          <span className="text-xl font-extrabold tabular-nums">
            00:{String(secondsLeft).padStart(2, "0")}
          </span>
        </div>
      </div>

      <div className="space-y-5 p-5">

        {/* ORDER AMOUNT AND DISTANCE */}
        <div className="grid grid-cols-2 gap-3">

          <div className="rounded-xl bg-gray-50 p-3">
            <p className="text-xs text-gray-500">
              Order Amount
            </p>

            <p className="mt-1 flex items-center text-lg font-extrabold text-gray-900">
              <IndianRupee size={17} />
              {offer.totalAmount ?? 0}
            </p>
          </div>

          <div className="rounded-xl bg-gray-50 p-3">
            <p className="text-xs text-gray-500">
              Your Distance
            </p>

            <p className="mt-1 text-lg font-extrabold text-gray-900">
              {offer.distanceKm ?? "—"} km
            </p>
          </div>

        </div>

        {/* ORDER ITEMS */}
        <div>
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-900">
            <Package size={17} className="text-[#16833b]" />
            Order Items
          </h3>

          <div className="space-y-2">
            {items.map((item, index) => (
              <div
                key={item._id || item.product || index}
                className="flex items-center justify-between gap-3 rounded-lg bg-gray-50 px-3 py-2"
              >
                <span className="text-sm font-medium text-gray-700">
                  {item.productName || item.name || "Product"}
                </span>

                <span className="text-sm font-bold text-gray-900">
                  {item.quantity} {item.unit || ""}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* DELIVERY ADDRESS */}
        <div className="rounded-xl border border-gray-100 p-3">

          <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-gray-900">
            <MapPin size={17} className="text-[#16833b]" />
            Delivery Address
          </h3>

          <p className="text-sm leading-6 text-gray-600">
            {addressText || "Address details unavailable"}
          </p>
        </div>

        {/* MESSAGE */}
        {message && (
          <p className="text-sm font-medium text-red-600">
            {message}
          </p>
        )}

        {/* ACTION BUTTONS */}
        <div className="grid grid-cols-2 gap-3">

          <button
            type="button"
            onClick={handleReject}
            disabled={processing}
            className="flex items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-3 text-sm font-bold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
          >
            <XCircle size={18} />
            Reject
          </button>

          <button
            type="button"
            onClick={handleAccept}
            disabled={processing || secondsLeft <= 0}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#16833b] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#116b2e] disabled:opacity-50"
          >
            {processing ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <CheckCircle2 size={18} />
            )}

            {processing ? "Please wait..." : "Accept Order"}
          </button>

        </div>
      </div>
    </section>
  );
}
