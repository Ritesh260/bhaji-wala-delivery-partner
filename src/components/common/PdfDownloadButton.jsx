"use client";
import { Download } from "lucide-react";
import { downloadPdf } from "@/utils/exportPdf";
export default function PdfDownloadButton({ title, columns, rows, filename, label = "Download PDF", onClick }) {
  return <button type="button" onClick={onClick || (() => downloadPdf(title, columns, rows, filename))} disabled={!onClick && !rows?.length} className="inline-flex items-center justify-center gap-2 rounded-xl border border-green-200 bg-white px-4 py-2.5 text-xs font-bold text-[#16833b] transition hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-50"><Download size={16} />{label}</button>;
}
