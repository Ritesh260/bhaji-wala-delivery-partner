
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Power,
  ShieldCheck,
  Loader2,
  AlertCircle,
  MapPin,
} from "lucide-react";

import {
  getDeliveryPartnerProfile,
  updateDeliveryPartnerAvailability,
  updatePartnerLocation,
} from "@/api/delivery_apis";

export default function AvailabilityToggle() {
  const [isOnline, setIsOnline] = useState(false);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");

  const watchIdRef = useRef(null);
  const lastSentAtRef = useRef(0);
  const locationRequestRef = useRef(false);
  const mountedRef = useRef(true);

  // Get current browser GPS location
  const getCurrentPosition = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("Your browser does not support GPS location."));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        resolve,
        (err) => {
          if (err.code === 1) {
            reject(new Error("Location permission denied. Please allow location access."));
          } else if (err.code === 2) {
            reject(new Error("Unable to detect your location. Please try again."));
          } else if (err.code === 3) {
            reject(new Error("Location request timed out. Please try again."));
          } else {
            reject(new Error("Unable to access your GPS location."));
          }
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0,
        }
      );
    });
  };

  // Send GPS coordinates to backend
  const sendLocationToBackend = useCallback(async (position) => {
  if (locationRequestRef.current) return false;

  locationRequestRef.current = true;

  const coords = position.coords;

  try {
    await updatePartnerLocation({
      latitude: coords.latitude,
      longitude: coords.longitude,
      heading: coords.heading,
      speed: coords.speed,
      accuracy: coords.accuracy,
    });

    lastSentAtRef.current = Date.now();

    return true;
  } catch (err) {
    console.error("GPS Update Error:", err);

    if (mountedRef.current) {
      setError(
        err.response?.data?.message ||
          "Unable to update your live location."
      );
    }

    return false;
  } finally {
    locationRequestRef.current = false;
  }
}, []);

  // Start continuous GPS tracking
  const startLocationTracking = useCallback(async () => {
    try {
      // First get accurate location
      const position = await getCurrentPosition();

      // Save location before going online
      const locationSaved = await sendLocationToBackend(position);

if (!locationSaved) {
  throw new Error("GPS location could not be saved. Please try again.");
}

      if (!mountedRef.current) return;

      // Prevent duplicate GPS watchers
      if (watchIdRef.current !== null) return;

      watchIdRef.current = navigator.geolocation.watchPosition(
        (newPosition) => {
          const now = Date.now();

          // Send location approximately every 10 seconds
          if (now - lastSentAtRef.current >= 10000) {
            sendLocationToBackend(newPosition);
          }
        },
        (err) => {
          console.error("GPS Watch Error:", err);

          if (mountedRef.current) {
            setError(
              err.code === 1
                ? "Location permission was denied. Please allow GPS access."
                : "Live location tracking has a problem."
            );
          }
        },
        {
          enableHighAccuracy: true,
          timeout: 20000,
          maximumAge: 10000,
        }
      );

      return true;
    } catch (err) {
      throw err;
    }
  }, [sendLocationToBackend]);

  // Stop GPS tracking
  const stopLocationTracking = useCallback(() => {
    if (
      watchIdRef.current !== null &&
      navigator.geolocation
    ) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  // Fetch current partner availability
  useEffect(() => {
    mountedRef.current = true;

    const fetchAvailability = async () => {
      try {
        const response = await getDeliveryPartnerProfile();

        const partner =
          response.data?.data?.partner ||
          response.data?.data ||
          response.data?.partner ||
          {};

        const online = Boolean(partner.isOnline);

        if (!mountedRef.current) return;

        setIsOnline(online);

        // Resume GPS tracking if partner was already online
        if (online) {
          try {
            await startLocationTracking();
          } catch (err) {
            if (mountedRef.current) {
              setError(err.message || "Unable to start GPS tracking.");
            }
          }
        }
      } catch (err) {
        if (mountedRef.current) {
          setError(
            err.response?.data?.message ||
              "Unable to fetch availability status."
          );
        }
      } finally {
        if (mountedRef.current) {
          setLoading(false);
        }
      }
    };

    fetchAvailability();

    return () => {
      mountedRef.current = false;
      stopLocationTracking();
    };
  }, [startLocationTracking, stopLocationTracking]);

  // Online / Offline toggle
  const handleToggle = async () => {
    if (updating || loading) return;

    const nextStatus = !isOnline;

    setUpdating(true);
    setError("");

    try {
      if (nextStatus) {
        // GPS must be saved before partner goes online
        await startLocationTracking();

        const response =
          await updateDeliveryPartnerAvailability(true);

        if (response.data?.success === false) {
          throw new Error(
            response.data?.message || "Unable to go online."
          );
        }

        setIsOnline(true);
      } else {
        // Backend first checks whether an active order exists
        const response =
          await updateDeliveryPartnerAvailability(false);

        if (response.data?.success === false) {
          throw new Error(
            response.data?.message || "Unable to go offline."
          );
        }

        setIsOnline(false);
        stopLocationTracking();
      }
    } catch (err) {
      // If online request failed, stop the GPS watcher
      if (nextStatus) {
        stopLocationTracking();
      }

      setError(
        err.message ||
          err.response?.data?.message ||
          "Something went wrong. Please try again."
      );
    } finally {
      if (mountedRef.current) {
        setUpdating(false);
      }
    }
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-gray-900">
            Delivery Availability
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Manage your delivery availability.
          </p>
        </div>

        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl ${
            isOnline
              ? "bg-green-100 text-green-600"
              : "bg-gray-100 text-gray-500"
          }`}
        >
          <Power size={23} />
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between rounded-xl bg-gray-50 p-4">
        <div>
          <p className="text-sm font-semibold text-gray-800">
            Current Status
          </p>

          <div className="mt-1 flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                isOnline ? "bg-green-500" : "bg-gray-400"
              }`}
            />

            <span
              className={`text-sm font-bold ${
                isOnline ? "text-green-600" : "text-gray-500"
              }`}
            >
              {loading
                ? "Checking..."
                : isOnline
                ? "Online"
                : "Offline"}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggle}
          disabled={loading || updating}
          className={`flex min-w-32 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${
            isOnline
              ? "bg-red-500 hover:bg-red-600"
              : "bg-green-600 hover:bg-green-700"
          }`}
        >
          {updating ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <Power size={18} />
          )}

          {updating
            ? "Updating..."
            : isOnline
            ? "Go Offline"
            : "Go Online"}
        </button>
      </div>

      {isOnline && (
        <div className="mt-4 flex items-center gap-2 rounded-xl bg-green-50 p-3 text-sm text-green-700">
          <MapPin size={17} />
          <span>Live GPS tracking is active.</span>
        </div>
      )}

      {!isOnline && (
        <div className="mt-4 flex items-center gap-2 text-sm text-gray-500">
          <ShieldCheck size={17} />
          <span>You won&apos;t receive new delivery offers while offline.</span>
        </div>
      )}

      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-600">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
