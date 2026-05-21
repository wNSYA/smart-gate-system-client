"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { io } from "socket.io-client";

// ─── Types ──────────────────────────────────────────────────────────────────
interface ActiveVisitor {
  name: string;
  company: string;
  purpose: string;
  checkInTime: string;
  status: string;
}

interface VisitorStats {
  totalToday: number;
  currentInside: number;
  trafficGraph: { hour: string; count: number }[];
  activeVisitors: ActiveVisitor[];
}

// ─── Traffic Chart ──────────────────────────────────────────────────────────
// Fixed 6 slots for working hours: 07:00, 09:00, 11:00, 13:00, 15:00, 17:00
const WORK_SLOTS = ["07:00", "09:00", "11:00", "13:00", "15:00", "17:00"];

function TrafficChart({ data }: { data: { hour: string; count: number }[] }) {
  // Map API data to slots: match by hour prefix (e.g. "07" or "07:00")
  const slots = WORK_SLOTS.map((slot) => {
    const slotHour = slot.split(":")[0];
    // Sum counts for entries whose hour matches this slot
    const count = data
      .filter((d) => d.hour.split(":")[0].padStart(2, "0") === slotHour)
      .reduce((sum, d) => sum + d.count, 0);
    return { label: slot, count };
  });

  const maxCount = Math.max(...slots.map((s) => s.count), 1);
  const n = slots.length; // 6

  return (
    <div className="bg-[#1a2233] border border-zinc-800 rounded-2xl p-6 shadow-xl">
      <h3 className="text-sm font-bold text-zinc-400 mb-8 flex items-center gap-2 uppercase">
        <Clock className="text-blue-400" size={18} /> Traffic Tamu
      </h3>

      {/* Chart + labels wrapper — gives consistent alignment */}
      <div className="flex items-end" style={{ gap: 0 }}>
        {slots.map((slot, idx) => {
          const heightPct = (slot.count / maxCount) * 100;
          // Each column takes equal width; bar is 50% of column, centered
          return (
            <div
              key={idx}
              className="flex flex-col items-center group"
              style={{ flex: 1 }}
            >
              {/* Bar area — fixed height so labels align at bottom */}
              <div className="relative w-full flex items-end justify-center" style={{ height: "192px" }}>
                {/* Tooltip */}
                <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 bg-zinc-800 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-all pointer-events-none whitespace-nowrap z-10">
                  {slot.label} — {slot.count} tamu
                </div>
                {/* Bar */}
                <div
                  className="w-1/2 bg-cyan-400/30 group-hover:bg-cyan-400/60 rounded-t transition-all duration-300 cursor-pointer"
                  style={{
                    height: slot.count > 0 ? `${heightPct}%` : "0",
                    minHeight: slot.count > 0 ? "4px" : "0",
                  }}
                />
              </div>
              {/* X-axis label — directly below its bar column */}
              <span className="text-[9px] text-zinc-500 font-bold mt-3">
                {slot.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Page ───────────────────────────────────────────────────────────────────
export default function TamuPage() {
  const [stats, setStats] = useState<VisitorStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchVisitorStats = async () => {
    try {
      const token = document.cookie
        .split("; ")
        .find((row) => row.startsWith("token="))
        ?.split("=")[1];
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      const res = await fetch(`${apiUrl}/statistics/tamu`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Gagal mengambil data tamu");
      const data = await res.json();
      setStats(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVisitorStats();
    const token = document.cookie
      .split("; ")
      .find((row) => row.startsWith("token="))
      ?.split("=")[1];

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
    const socket = io(apiUrl, {
      auth: {
        token: `Bearer ${token}`,
      },
    });
    socket.on("events_updated", fetchVisitorStats);
    return () => {
      socket.disconnect();
    };
  }, []);

  if (loading)
    return (
      <div className="p-6 text-white animate-pulse">Memuat data tamu...</div>
    );
  if (error)
    return (
      <div className="p-6 text-red-500 font-bold bg-red-500/10 rounded-2xl border border-red-500/20 m-6">
        ERROR: {error}
      </div>
    );

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <h1 className="text-2xl font-bold text-white">Dashboard Tamu</h1>

      {/* ─── Top Cards ─── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#1a2233] border border-zinc-800 rounded-2xl p-6 shadow-lg">
          <p className="text-zinc-400 font-bold mb-4 uppercase tracking-wider text-xs">
            Total Tamu Hari Ini
          </p>
          <p className="text-5xl font-black text-white">
            {stats?.totalToday}{" "}
            <span className="text-sm text-zinc-500 font-bold uppercase">
              orang
            </span>
          </p>
        </div>
        <div className="bg-[#1a2233] border border-zinc-800 rounded-2xl p-6 shadow-lg border-emerald-500/10">
          <p className="text-zinc-400 font-bold mb-4 uppercase tracking-wider text-xs">
            Sedang di Gedung
          </p>
          <p className="text-5xl font-black text-white">
            {stats?.currentInside}{" "}
            <span className="text-sm text-zinc-500 font-bold uppercase">
              orang
            </span>
          </p>
        </div>
      </div>

      {/* ─── Traffic Chart ─── */}
      {stats?.trafficGraph && <TrafficChart data={stats.trafficGraph} />}

      {/* ─── Active Visitors Table ─── */}
      <div className="bg-[#1a2233] border border-zinc-800 rounded-2xl p-6 shadow-xl">
        <div className="flex justify-between items-center mb-8">
          <h3 className="text-sm font-bold text-zinc-400 uppercase">
            Tamu Sedang Berada di Gedung
          </h3>
          <button className="text-blue-400 text-[10px] font-black uppercase tracking-widest hover:underline">
            Lihat Semua
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-zinc-500 text-[10px] uppercase tracking-widest border-b border-zinc-800">
                <th className="pb-4 font-bold">Nama Tamu</th>
                <th className="pb-4 font-bold">Instansi</th>
                <th className="pb-4 font-bold">Tujuan</th>
                <th className="pb-4 font-bold">Waktu Masuk</th>
                <th className="pb-4 font-bold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50">
              {stats?.activeVisitors.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-10 text-center text-zinc-500 text-xs italic uppercase tracking-wider"
                  >
                    Tidak ada tamu di dalam gedung
                  </td>
                </tr>
              ) : (
                stats?.activeVisitors.map((visitor, i) => (
                  <tr key={i} className="group hover:bg-white/5 transition-all">
                    <td className="py-4 font-bold text-zinc-200 text-sm">
                      {visitor.name}
                    </td>
                    <td className="py-4 text-zinc-400 text-xs">
                      {visitor.company}
                    </td>
                    <td className="py-4 text-zinc-400 text-xs">
                      {visitor.purpose}
                    </td>
                    <td className="py-4 text-zinc-400 font-mono text-xs">
                      {new Date(visitor.checkInTime).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="py-4">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                        <span className="text-emerald-500 text-[10px] font-black uppercase tracking-tighter">
                          {visitor.status}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}