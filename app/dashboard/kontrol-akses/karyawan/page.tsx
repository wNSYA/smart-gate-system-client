"use client";

import { useEffect, useState } from "react";
import { Users, UserCheck, Clock, History, LayoutGrid, ArrowUpCircle, ArrowDownCircle } from "lucide-react";
import { io } from "socket.io-client";
import { Badge } from "@/components/ui/badge";

// --- Types ---
interface FloorStat {
  floor: string;
  count: number;
}

interface RecentLog {
  name: string | null;
  time: string;
  gate?: { name: string } | null;
  statusLabel: string;
  isSuccess: boolean;
}

interface KaryawanStats {
  totalEmployees: number;
  presentToday: number;
  hourlyGraph: { hour: string; count: number }[];
  recentLogs: RecentLog[];
}

export default function KaryawanPage() {
  const [stats, setStats] = useState<KaryawanStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = async () => {
    try {
      const token = document.cookie
        .split("; ")
        .find((row) => row.startsWith("token="))
        ?.split("=")[1];

      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      
      if (!apiUrl) {
        throw new Error("API URL is not defined");
      }

      const res = await fetch(`${apiUrl}/statistics/karyawan`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Gagal mengambil data dari server");
      }

      const data = await res.json();
      setStats(data);
    } catch (error: any) {
      console.error("Gagal mengambil data:", error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
    const socket = io(apiUrl);

    socket.on("connect", () => {
      console.log("✅ Terhubung ke WebSocket Server: ", socket.id);
    });

    socket.on("events_updated", (data) => {
      console.log("⚡ Ada data log baru masuk! Mengupdate dashboard...", data);
      fetchStats();
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  if (loading) return <div className="p-6 text-white animate-pulse">Memuat data...</div>;
  if (error) return (
    <div className="p-6 text-white">
      <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-4">
        <p className="text-red-400 font-medium">Error: {error}</p>
        <p className="text-sm text-zinc-400 mt-1">Pastikan Anda sudah login dan server backend menyala.</p>
      </div>
    </div>
  );
  if (!stats) return <div className="p-6 text-white">Data tidak tersedia.</div>;

  const hourlyGraph = stats.hourlyGraph || [];
  const recentLogs = stats.recentLogs || [];
  const floorStats = stats.floorStats || [];
  const maxCount = Math.max(...hourlyGraph.map(g => g.count), 1);

  return (
    <div className="space-y-6">
      {/* ─── Top Cards ─── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[#1a2233] p-6 border border-zinc-800 shadow-lg">
          <div className="flex justify-between items-start mb-4">
            <p className="text-zinc-400 font-medium">Total Karyawan</p>
            <div className="p-2 bg-blue-500/10 rounded-lg">
              <Users className="text-blue-400 h-6 w-6" />
            </div>
          </div>
          <p className="text-4xl font-bold text-white">{stats.totalEmployees}</p>
        </div>

        <div className="rounded-2xl bg-[#1a2233] p-6 border border-zinc-800 shadow-lg">
          <div className="flex justify-between items-start mb-4">
            <p className="text-zinc-400 font-medium">Hadir Hari Ini</p>
            <div className="p-2 bg-emerald-500/10 rounded-lg">
              <UserCheck className="text-emerald-400 h-6 w-6" />
            </div>
          </div>
          <p className="text-4xl font-bold text-white">{stats.presentToday}</p>
        </div>
      </div>

      {/* ─── Hourly Chart (Full Width) ─── */}
      <div className="rounded-2xl bg-[#1a2233] p-6 border border-zinc-800 shadow-lg">
        <div className="flex items-center gap-2 mb-6">
          <Clock className="text-zinc-400 h-5 w-5" />
          <h3 className="text-white font-semibold">Check-in Per Jam</h3>
        </div>
        <div className="flex items-end justify-between h-48 gap-1 px-2">
          {hourlyGraph.map((item, idx) => (
            <div key={idx} className="flex-1 flex flex-col items-center group relative h-full justify-end">
              <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-zinc-700 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none">
                {item.count} orang
              </div>
              <div 
                className="w-full bg-blue-500/20 group-hover:bg-blue-500/50 rounded-t transition-all duration-300 ease-out cursor-pointer"
                style={{ height: `${(item.count / maxCount) * 100}%`, minHeight: item.count > 0 ? '4px' : '0' }}
              />
              <span className="text-[9px] text-zinc-500 mt-2 block h-4 overflow-visible">
                {idx % 3 === 0 ? item.hour.split(':')[0] : ''}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* ─── Recent Logs ─── */}
      <div className="rounded-2xl bg-[#1a2233] p-6 border border-zinc-800 shadow-lg">
        <div className="flex items-center gap-2 mb-4">
          <History className="text-zinc-400 h-5 w-5" />
          <h3 className="text-white font-semibold">Aktivitas Terakhir</h3>
        </div>
        <div className="space-y-3">
          {recentLogs.length > 0 ? (
            recentLogs.map((log, i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-zinc-900/50 rounded-lg border border-zinc-800 hover:bg-zinc-900 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-zinc-800 flex items-center justify-center text-sm font-bold text-zinc-400 border border-zinc-700">
                    {log.name ? log.name.substring(0, 1).toUpperCase() : '?'}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">{log.name || 'Tidak Dikenal'}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <p className="text-[11px] text-zinc-500">{new Date(log.time).toLocaleString('id-ID')}</p>
                      <span className="text-[10px] text-zinc-600">•</span>
                      <p className="text-[10px] text-zinc-500 uppercase tracking-tighter">{log.gate?.name || 'Gate'}</p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {log.isSuccess ? (
                    <Badge variant="outline" className="bg-emerald-500/5 text-emerald-500 border-emerald-500/20 px-3 py-0.5 flex gap-1.5 items-center">
                      <ArrowUpCircle size={12} />
                      <span className="text-[10px] font-bold">{log.statusLabel}</span>
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="bg-red-500/5 text-red-500 border-red-500/20 px-3 py-0.5 flex gap-1.5 items-center">
                      <ArrowDownCircle size={12} />
                      <span className="text-[10px] font-bold">{log.statusLabel}</span>
                    </Badge>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-6 text-zinc-500 text-sm italic">
              Belum ada aktivitas hari ini
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
