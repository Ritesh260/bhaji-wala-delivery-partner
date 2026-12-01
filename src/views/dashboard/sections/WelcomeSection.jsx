
"use client";

import { useEffect, useState } from "react";
import { MapPin, CalendarDays, Sparkles } from "lucide-react";

export default function WelcomeSection() {
  const [today, setToday] = useState("");

  useEffect(() => {
    setToday(
      new Date().toLocaleDateString("en-IN", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    );
  }, []);

  return (
    <section className="relative overflow-hidden rounded-2xl border border-green-100 bg-gradient-to-r from-white via-white to-green-50 p-5 shadow-sm sm:p-7">
      <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-green-100/50 blur-3xl" />

      <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-green-100 bg-green-50 px-3 py-1.5">
            <Sparkles size={14} className="text-[#16833b]" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#16833b]">
              Delivery Partner
            </span>
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">
            Welcome back, Rider! <span className="inline-block">👋</span>
          </h1>

          <p className="mt-2 max-w-lg text-sm leading-6 text-gray-500">
            Ready to deliver fresh happiness and earn more today?
            Let's make it a productive day!
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="flex min-w-[145px] items-center gap-3 rounded-xl border border-gray-100 bg-white px-3.5 py-3 shadow-sm">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-50">
              <CalendarDays size={17} className="text-[#16833b]" />
            </div>

            <div>
              <p className="text-[10px] font-medium uppercase tracking-wide text-gray-400">
                Today
              </p>
              <p className="mt-0.5 text-xs font-bold text-gray-800">
                {today || "Loading date..."}
              </p>
            </div>
          </div>

          <div className="flex min-w-[145px] items-center gap-3 rounded-xl border border-gray-100 bg-white px-3.5 py-3 shadow-sm">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-50">
              <MapPin size={17} className="text-[#16833b]" />
            </div>

            <div>
              <p className="text-[10px] font-medium uppercase tracking-wide text-gray-400">
                Service Area
              </p>
              <p className="mt-0.5 text-xs font-bold text-gray-800">
                Mumbai, India
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-[#16833b] via-green-400 to-transparent" />
    </section>
  );
}
