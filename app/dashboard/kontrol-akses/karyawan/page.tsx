"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { Users, UserCheck, Clock, History, Search, Download, Wifi, WifiOff, AlertTriangle, Eye, CheckCircle2, XCircle, Info, ArrowUpRight, TrendingUp } from "lucide-react";
import { io } from "socket.io-client";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

// --- Types ---
interface GateStatus {
  id: string;
  name: string;
  isOnline: boolean;
  displayStatus: string;
  lastSyncedAt: string;
}

interface LogEntry {
  serialNo: string;
  name: string;
  person_id: string;
  time: string;
  gate?: { name: string } | null;
  statusLabel: string;
  isSuccess: boolean;
  isLate?: boolean;
  snapshot_path: string | null;
  person?: { photo_path: string | null };
}

interface KaryawanStats {
  totalEmployees: number;
  presentToday: number;
  lateCount: number;
  anomalies: number;
  hourlyGraph: Array<{ hour: string; success: number; anomaly: number }>;
  details: {
    present: Array<{ id: string; name: string; time: string; gate: string }>;
    late: Array<{ id: string; name: string; time: string; gate: string }>;
    anomalies: Array<{ id: string; name: string; time: string; gate: string; type: string; method: string }>;
  }
}

// --- Helpers for WIB Formatting ---
const formatWIB = (dateStr: string | Date): string => {
  return new Date(dateStr).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZone: "Asia/Jakarta",
  });
};

const formatWIBFull = (dateStr: string | Date): { time: string; date: string } => {
  const date = new Date(dateStr);
  return {
    time: date.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      timeZone: "Asia/Jakarta",
    }),
    date: date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: "Asia/Jakarta",
    }),
  };
};

// --- Live Clock Component ---
function LiveClockWIB() {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const wib = formatWIBFull(time);

  return (
    <div className="flex flex-col items-end px-4 py-2 bg-blue-500/10 border border-blue-500/20 rounded-xl">
      <p className="text-xl font-mono font-bold text-blue-400 leading-none">{wib.time} <span className="text-[10px] font-sans opacity-70">WIB</span></p>
      <p className="text-[10px] text-blue-500/70 font-medium tracking-wider uppercase mt-1">{wib.date}</p>
    </div>
  );
}

export default function KaryawanPage() {
  const [stats, setStats] = useState<KaryawanStats | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [gateStatuses, setGateStatuses] = useState<GateStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, page: 1, lastPage: 1 });

  const getAuthToken = () => {
    return document.cookie
      .split("; ")
      .find((row) => row.startsWith("token="))
      ?.split("=")[1];
  };

  const fetchStats = useCallback(async () => {
    try {
      const token = getAuthToken();
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      const res = await fetch(`${apiUrl}/statistics/karyawan`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Gagal mengambil statistik");
      const data = await res.json();
      setStats(data);
    } catch (err: any) {
      console.error(err);
    }
  }, []);

  const fetchLogs = useCallback(async () => {
    try {
      const token = getAuthToken();
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      const query = new URLSearchParams({
        search,
        startDate,
        page: page.toString(),
        limit: "10"
      });
      const res = await fetch(`${apiUrl}/statistics/karyawan/logs?${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Gagal mengambil log");
      const result = await res.json();
      setLogs(result.data);
      setMeta(result.meta);
    } catch (err: any) {
      console.error(err);
    }
  }, [search, startDate, page]);

  const fetchGateStatuses = useCallback(async () => {
    try {
      const token = getAuthToken();
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      const res = await fetch(`${apiUrl}/gate-monitor/status`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Gagal mengambil status gerbang");
      const data = await res.json();
      setGateStatuses(data);
    } catch (err: any) {
      console.error(err);
    }
  }, []);

  const handleExport = () => {
    const token = getAuthToken();
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    const query = new URLSearchParams({ search, startDate });
    window.open(`${apiUrl}/statistics/karyawan/export?${query}&token=${token}`, '_blank');
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([fetchStats(), fetchLogs(), fetchGateStatuses()]);
      setLoading(false);
    };
    init();

    const token = getAuthToken();
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
    const socket = io(apiUrl, { auth: { token: `Bearer ${token}` } });

    socket.on("events_updated", () => {
      fetchStats();
      fetchLogs();
    });

    socket.on("gate_status_updated", (data) => {
      setGateStatuses(data);
    });

    return () => { socket.disconnect(); };
  }, [fetchStats, fetchLogs, fetchGateStatuses]);

  const maxActivity = useMemo(() => {
    if (!stats?.hourlyGraph) return 0;
    return Math.max(...stats.hourlyGraph.map(h => h.success + h.anomaly), 1);
  }, [stats]);

  if (loading && !stats) return <div className="p-6 text-white animate-pulse">Memuat dashboard harian...</div>;

  return (
    <div className="space-y-6">
      {/* ─── Header ─── */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">KONTROL AKSES KARYAWAN</h2>
          <p className="text-zinc-400 text-sm">Pemantauan akses dan kehadiran real-time.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-4">
          {/* Detailed Gate Status Cards */}
          <div className="flex flex-wrap gap-3">
            {gateStatuses.map((gate) => (
              <div key={gate.id} className="flex items-center gap-3 bg-zinc-900/50 border border-zinc-800 p-3 rounded-xl min-w-[160px]">
                <div className={`p-2 rounded-lg ${gate.isOnline ? 'bg-emerald-500/10' : 'bg-red-500/10'}`}>
                  {gate.isOnline ? <Wifi className="h-4 w-4 text-emerald-500" /> : <WifiOff className="h-4 w-4 text-red-500" />}
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold leading-none mb-1">{gate.name}</p>
                  <div className="flex items-center gap-1.5">
                    <span className={`h-1.5 w-1.5 rounded-full ${gate.isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
                    <p className={`text-xs font-medium ${gate.isOnline ? 'text-emerald-400' : 'text-red-400'}`}>{gate.displayStatus}</p>
                  </div>
                  {gate.lastSyncedAt && (
                    <p className="text-[9px] text-zinc-600 mt-0.5">Aktif: {formatWIB(gate.lastSyncedAt)}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
          <LiveClockWIB />
        </div>
      </div>

      {/* ─── Stats Cards ─── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#1a2233] p-6 border border-zinc-800 shadow-lg">
          <p className="text-zinc-400 text-sm font-medium mb-1">Total Karyawan</p>
          <p className="text-3xl font-bold text-white">{stats?.totalEmployees || 0}</p>
        </div>
        <div className="rounded-2xl bg-[#1a2233] p-6 border border-zinc-800 shadow-lg border-b-2 border-b-emerald-500/30">
          <p className="text-zinc-400 text-sm font-medium mb-1">Hadir Hari Ini</p>
          <p className="text-3xl font-bold text-white">{stats?.presentToday || 0}</p>
        </div>
        <div className="rounded-2xl bg-[#1a2233] p-6 border border-zinc-800 shadow-lg border-b-2 border-b-amber-500/30">
          <p className="text-zinc-400 text-sm font-medium mb-1 flex items-center gap-1.5">
            Terlambat <Badge variant="outline" className="text-[9px] py-0 border-zinc-700 text-zinc-500"> {">"} 09:00</Badge>
          </p>
          <p className="text-3xl font-bold text-white">{stats?.lateCount || 0}</p>
        </div>
        <div className="rounded-2xl bg-[#1a2233] p-6 border border-zinc-800 shadow-lg border-b-2 border-b-red-500/30">
          <p className="text-zinc-400 text-sm font-medium mb-1">Anomali</p>
          <p className="text-3xl font-bold text-white">{stats?.anomalies || 0}</p>
        </div>
      </div>

      {/* ─── Activity Graph (Success vs Anomaly) ─── */}
      <div className="rounded-2xl bg-[#1a2233] p-6 border border-zinc-800 shadow-lg">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2">
            <TrendingUp className="text-blue-400 h-4 w-4" />
            <h3 className="text-white font-semibold text-xs uppercase tracking-wider">Tren Aktivitas Per Jam</h3>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <div className="h-2 w-2 rounded-full bg-emerald-500" />
              <p className="text-[10px] text-zinc-400 font-bold uppercase">Sukses</p>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="h-2 w-2 rounded-full bg-red-500" />
              <p className="text-[10px] text-zinc-400 font-bold uppercase">Anomali</p>
            </div>
          </div>
        </div>

        <div className="h-48 flex items-end justify-between gap-1 sm:gap-2 px-2">
          {stats?.hourlyGraph.map((h, idx) => {
            const successHeight = (h.success / maxActivity) * 100;
            const anomalyHeight = (h.anomaly / maxActivity) * 100;
            const isActive = new Date().getHours() === idx;

            return (
              <div key={idx} className="flex-1 flex flex-col items-center group relative h-full">
                {/* Bar */}
                <div className="w-full flex flex-col justify-end gap-0.5 h-full max-w-[24px]">
                  {/* Anomaly Bar (Stacked Top) */}
                  <div 
                    className="w-full bg-red-500 rounded-t-sm transition-all duration-500 group-hover:bg-red-400" 
                    style={{ height: `${anomalyHeight}%` }}
                  />
                  {/* Success Bar (Stacked Bottom) */}
                  <div 
                    className={`w-full bg-emerald-500 rounded-sm transition-all duration-500 group-hover:bg-emerald-400 ${!h.anomaly ? 'rounded-t-sm' : ''}`} 
                    style={{ height: `${successHeight}%` }}
                  />
                </div>
                
                {/* Hour Label */}
                <p className={`text-[8px] mt-2 font-mono ${isActive ? 'text-blue-400 font-bold' : 'text-zinc-600'}`}>
                  {h.hour.split(':')[0]}
                </p>

                {/* Tooltip */}
                <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-zinc-900 border border-zinc-800 p-2 rounded-lg shadow-2xl opacity-0 group-hover:opacity-100 transition-opacity z-10 pointer-events-none min-w-[80px]">
                  <p className="text-[10px] text-zinc-300 font-bold border-b border-zinc-800 pb-1 mb-1">{h.hour}</p>
                  <p className="text-[9px] text-emerald-400 flex justify-between"><span>Sukses:</span> <span>{h.success}</span></p>
                  <p className="text-[9px] text-red-400 flex justify-between"><span>Anomali:</span> <span>{h.anomaly}</span></p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ─── Detail Lists Boxes ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Box Hadir */}
        <div className="rounded-2xl bg-[#1a2233] border border-zinc-800 shadow-lg overflow-hidden flex flex-col h-[400px]">
          <div className="p-4 border-b border-zinc-800 bg-zinc-900/30 flex items-center justify-between">
            <h3 className="text-xs font-bold text-emerald-500 uppercase tracking-wider">Hadir Hari Ini</h3>
            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 text-[10px]">{stats?.presentToday || 0}</Badge>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
            {stats?.details?.present && stats.details.present.length > 0 ? (
              stats.details.present.map((p, idx) => (
                <div key={`${p.id}-${idx}`} className="flex items-center justify-between p-3 bg-zinc-900/50 border border-zinc-800 rounded-xl hover:bg-zinc-800/50 transition-colors group">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-zinc-200 truncate">{p.name}</p>
                    <p className="text-[10px] text-zinc-500 font-mono truncate">ID: {p.id} • {p.gate}</p>
                  </div>
                  <p className="text-[10px] font-mono text-zinc-400 bg-zinc-800 px-2 py-1 rounded-md ml-2">
                    {formatWIB(p.time)}
                  </p>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-zinc-600 space-y-2 py-20">
                <p className="text-xs italic">Belum ada data hadir</p>
              </div>
            )}
          </div>
        </div>

        {/* Box Terlambat */}
        <div className="rounded-2xl bg-[#1a2233] border border-zinc-800 shadow-lg overflow-hidden flex flex-col h-[400px]">
          <div className="p-4 border-b border-zinc-800 bg-zinc-900/30 flex items-center justify-between">
            <h3 className="text-xs font-bold text-amber-500 uppercase tracking-wider">Daftar Terlambat</h3>
            <Badge variant="outline" className="bg-amber-500/10 text-amber-500 border-amber-500/20 text-[10px]">{stats?.lateCount || 0}</Badge>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
            {stats?.details?.late && stats.details.late.length > 0 ? (
              stats.details.late.map((l, idx) => (
                <div key={`${l.id}-${idx}`} className="flex items-center justify-between p-3 bg-amber-500/5 border border-amber-500/10 rounded-xl hover:bg-amber-500/10 transition-colors">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-zinc-200 truncate">{l.name}</p>
                    <p className="text-[10px] text-zinc-500 font-mono truncate">ID: {l.id} • {l.gate}</p>
                  </div>
                  <p className="text-[10px] font-mono text-amber-400 bg-amber-500/10 px-2 py-1 rounded-md ml-2">
                    {formatWIB(l.time)}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-center text-zinc-600 text-xs py-20 italic">Tidak ada keterlambatan</p>
            )}
          </div>
        </div>

        {/* Box Anomali */}
        <div className="rounded-2xl bg-[#1a2233] border border-zinc-800 shadow-lg overflow-hidden flex flex-col h-[400px]">
          <div className="p-4 border-b border-zinc-800 bg-zinc-900/30 flex items-center justify-between">
            <h3 className="text-xs font-bold text-red-500 uppercase tracking-wider">Log Anomali</h3>
            <Badge variant="outline" className="bg-red-500/10 text-red-500 border-red-500/20 text-[10px]">{stats?.anomalies || 0}</Badge>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
            {stats?.details?.anomalies && stats.details.anomalies.length > 0 ? (
              stats.details.anomalies.map((a, idx) => (
                <div key={idx} className="p-3 bg-red-500/5 border border-red-500/10 rounded-xl hover:bg-red-500/10 transition-colors">
                  <div className="flex items-start justify-between mb-1">
                    <p className="text-[10px] font-bold text-red-400 uppercase">{a.type}</p>
                    <p className="text-[9px] font-mono text-zinc-500">
                      {formatWIB(a.time)}
                    </p>
                  </div>
                  <p className="text-sm font-bold text-zinc-200 truncate">{a.name}</p>
                  <div className="flex items-center justify-between mt-1">
                    <p className="text-[10px] text-zinc-500 font-mono">ID: {a.id}</p>
                    <p className="text-[9px] text-zinc-400 uppercase font-bold">{a.gate}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-center text-zinc-600 text-xs py-20 italic">Tidak ada anomali</p>
            )}
          </div>
        </div>
      </div>

      {/* ─── Main Table ─── */}
      <div className="rounded-2xl bg-[#1a2233] p-6 border border-zinc-800 shadow-lg overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2">
            <History className="text-zinc-400 h-5 w-5" />
            <h3 className="text-white font-semibold uppercase tracking-tight text-sm">Log Aktivitas Terbaru</h3>
          </div>
          
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 group-focus-within:text-blue-400 transition-colors" />
              <Input 
                placeholder="Cari Nama / ID..." 
                className="pl-9 bg-zinc-900 border-zinc-800 text-sm w-48 focus:ring-blue-500"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              />
            </div>
            <Input 
              type="date" 
              className="bg-zinc-900 border-zinc-800 text-sm w-40 text-zinc-400"
              value={startDate}
              onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
            />
            <Button variant="outline" size="sm" className="bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white" onClick={handleExport}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        <div className="space-y-2 overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-zinc-500 text-[11px] uppercase tracking-wider border-b border-zinc-800/50">
                <th className="pb-3 pl-2">Waktu</th>
                <th className="pb-3">Karyawan</th>
                <th className="pb-3">Gerbang</th>
                <th className="pb-3 text-center">Status</th>
                <th className="pb-3 text-right pr-2">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/30">
              {logs.map((log) => {
                const wib = formatWIBFull(log.time);
                return (
                  <tr key={log.serialNo} className="group hover:bg-zinc-800/20 transition-colors">
                    <td className="py-4 pl-2">
                      <p className="text-xs text-white font-medium">{wib.time}</p>
                      <p className="text-[10px] text-zinc-500">{wib.date}</p>
                    </td>
                    <td className="py-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8 border border-zinc-800">
                          <AvatarImage src={log.person?.photo_path ? `${process.env.NEXT_PUBLIC_API_URL}${log.person.photo_path}` : ""} />
                          <AvatarFallback className="bg-zinc-800 text-[10px]">{log.name?.substring(0, 1)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium text-zinc-200">{log.name || 'Unknown'}</p>
                          <p className="text-[10px] text-zinc-500 font-mono">ID: {log.person_id || '-'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 text-xs text-zinc-400">
                      {log.gate?.name || 'Gate'}
                    </td>
                    <td className="py-4 text-center">
                      <div className="flex flex-col items-center gap-1">
                        <div className="flex items-center gap-1.5">
                          {log.isSuccess ? <CheckCircle2 size={12} className="text-emerald-500" /> : <XCircle size={12} className="text-red-500" />}
                          <span className={`text-xs font-bold ${log.isSuccess ? 'text-emerald-500' : 'text-red-400'}`}>
                            {log.statusLabel}
                          </span>
                        </div>
                        {log.isLate && <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/20 text-[8px] px-1 py-0">TERLAMBAT</Badge>}
                      </div>
                    </td>
                    <td className="py-4 text-right pr-2">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-500 hover:text-white hover:bg-zinc-800">
                            <Eye size={16} />
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="bg-[#1a2233] border-zinc-800 text-white max-w-2xl">
                          <DialogHeader><DialogTitle>Verifikasi Visual - {log.name}</DialogTitle></DialogHeader>
                          <div className="grid grid-cols-2 gap-4 mt-4">
                            <div className="space-y-2">
                              <p className="text-[10px] text-zinc-500 uppercase font-bold text-center">Profil Database</p>
                              <div className="aspect-square rounded-xl overflow-hidden bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                                {log.person?.photo_path ? (
                                  <img src={`${process.env.NEXT_PUBLIC_API_URL}${log.person.photo_path}`} className="object-cover w-full h-full" />
                                ) : <Info className="text-zinc-700 h-12 w-12" />}
                              </div>
                            </div>
                            <div className="space-y-2">
                              <p className="text-[10px] text-zinc-500 uppercase font-bold text-center">Tangkapan Kamera</p>
                              <div className="aspect-square rounded-xl overflow-hidden bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                                {log.snapshot_path ? (
                                  <img src={`${process.env.NEXT_PUBLIC_API_URL}${log.snapshot_path}`} className="object-cover w-full h-full" />
                                ) : <AlertTriangle className="text-zinc-700 h-12 w-12" />}
                              </div>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {logs.length === 0 && (
             <div className="py-20 text-center text-zinc-500 text-sm italic font-medium">Tidak ada data log yang ditemukan</div>
          )}
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between mt-6 pt-6 border-t border-zinc-800/50">
          <p className="text-xs text-zinc-500">Total: <span className="text-zinc-300 font-bold">{meta.total}</span> data</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="bg-zinc-900 border-zinc-800 text-zinc-400 h-8" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}><Info className="rotate-180" size={14} /></Button>
            <div className="flex items-center px-4 bg-zinc-900 border border-zinc-800 rounded-md text-xs text-zinc-300 font-bold h-8">{page} / {meta.lastPage}</div>
            <Button variant="outline" size="sm" className="bg-zinc-900 border-zinc-800 text-zinc-400 h-8" onClick={() => setPage(p => Math.min(meta.lastPage, p + 1))} disabled={page === meta.lastPage}><Info size={14} /></Button>
          </div>
        </div>
      </div>
    </div>
  );
}
