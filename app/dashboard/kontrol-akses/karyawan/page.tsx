"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { History, Search, Download, Wifi, WifiOff, AlertTriangle, Eye, CheckCircle2, XCircle, Info, TrendingUp, LogIn, LogOut, Calendar, ArrowLeftRight, UserPlus, Upload, Settings, ChevronLeft, ChevronRight } from "lucide-react";
import { io } from "socket.io-client";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Link from "next/link";
import { toast } from "sonner";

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
  gate?: { name: string; direction: string } | null;
  statusLabel: string;
  isSuccess: boolean;
  snapshot_path: string | null;
  person?: { photo_path: string | null };
}

interface KaryawanStats {
  totalEmployees: number;
  inCount: number;
  outCount: number;
  anomalies: number;
  hourlyGraph: Array<{ hour: string; in: number; out: number; anomaly: number }>;
  details: {
    movements: Array<{ id: string; name: string; events: any[]; lastActivity: string }>;
    anomalies: Array<{ id: string; name: string; time: string; gate: string; type: string; method: string; statusLabel: string; snapshot_path: string | null; person?: any }>;
  }
}

// --- Helpers ---
const getTodayWIB = () => {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
};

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
    time: date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Jakarta" }),
    date: date.toLocaleDateString("id-ID", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Jakarta" }),
  };
};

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

  // Dialog States
  const [verifOpen, setVerifOpen] = useState(false);
  const [selectedLog, setSelectedLog] = useState<any | null>(null);
  const [regOpen, setRegOpen] = useState(false);

  // Registration Form State
  const [regForm, setRegForm] = useState({ name: "", employeeNo: "", gender: "unknown" });
  const [regPhoto, setRegPhoto] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filters
  const [search, setSearch] = useState("");
  const [statsDate, setStatsDate] = useState(getTodayWIB());
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, page: 1, lastPage: 1 });

  const getAuthToken = () => {
    if (typeof document === 'undefined') return "";
    const match = document.cookie.match('(^|;)\\s*token\\s*=\\s*([^;]+)');
    return match ? match[2] : "";
  };

  const fetchStats = useCallback(async () => {
    try {
      const token = getAuthToken();
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      const res = await fetch(`${apiUrl}/statistics/karyawan?date=${statsDate}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Gagal");
      const data = await res.json();
      setStats(data);
    } catch (err) { console.error(err); }
  }, [statsDate]);

  const fetchLogs = useCallback(async () => {
    try {
      const token = getAuthToken();
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      const query = new URLSearchParams({
        search,
        startDate: statsDate,
        endDate: statsDate,
        page: page.toString(),
        limit: "10"
      });
      const res = await fetch(`${apiUrl}/statistics/karyawan/logs?${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Gagal");
      const result = await res.json();
      setLogs(result.data);
      setMeta(result.meta);
    } catch (err) { console.error(err); }
  }, [search, statsDate, page]);

  const fetchGateStatuses = useCallback(async () => {
    try {
      const token = getAuthToken();
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      const res = await fetch(`${apiUrl}/gate-monitor/status`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setGateStatuses(await res.json());
    } catch (err) { console.error(err); }
  }, []);

  const handleExport = () => {
    const token = getAuthToken();
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    window.open(`${apiUrl}/statistics/karyawan/export?startDate=${statsDate}&endDate=${statsDate}&search=${search}&token=${token}`, '_blank');
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regPhoto) return toast.error("Pilih foto terlebih dahulu");
    
    setIsSubmitting(true);
    const toastId = toast.loading("Mendaftarkan karyawan ke Database dan Hardware...");
    try {
      const token = getAuthToken();
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      const formData = new FormData();
      formData.append("name", regForm.name);
      formData.append("employeeNo", regForm.employeeNo);
      formData.append("gender", regForm.gender);
      formData.append("photo", regPhoto);

      const res = await fetch(`${apiUrl}/employees/register`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (res.ok) {
        toast.success("Karyawan berhasil didaftarkan!", { id: toastId });
        setRegOpen(false);
        setRegForm({ name: "", employeeNo: "", gender: "unknown" });
        setRegPhoto(null);
        fetchStats(); 
      } else {
        const errData = await res.json();
        toast.error(`Gagal daftar: ${errData.message}`, { id: toastId });
      }
    } catch (err) {
      console.error(err);
      toast.error("Terjadi kesalahan jaringan. Pastikan backend sudah di-restart.", { id: toastId });
    } finally {
      setIsSubmitting(false);
    }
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
    socket.on("events_updated", () => { fetchStats(); fetchLogs(); });
    socket.on("gate_status_updated", (data) => { setGateStatuses(data); });
    return () => { socket.disconnect(); };
  }, [fetchStats, fetchLogs, fetchGateStatuses]);

  const maxActivity = useMemo(() => {
    if (!stats?.hourlyGraph) return 0;
    const totals = stats.hourlyGraph.map(h => h.in + h.out + h.anomaly);
    return Math.max(...totals, 5);
  }, [stats]);

  if (loading && !stats) return <div className="p-6 text-white animate-pulse font-mono tracking-tighter">INITIALIZING SYSTEM...</div>;

  return (
    <div className="space-y-6">
      {/* ─── Header ─── */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight uppercase">Dashboard Kontrol Akses</h2>
          <div className="flex items-center gap-3 mt-1">
             <p className="text-zinc-500 text-sm font-medium">Activity Monitoring</p>
             <div 
                className="flex items-center gap-2 bg-zinc-900/80 border border-zinc-800 px-3 py-1.5 rounded-xl shadow-inner group cursor-pointer relative"
                onClick={() => {
                  const input = document.getElementById('stats-date-input');
                  if (input) (input as any).showPicker();
                }}
             >
                <Calendar size={14} className="text-blue-500 group-hover:scale-110 transition-transform" />
                <input 
                  id="stats-date-input"
                  type="date" 
                  value={statsDate}
                  onChange={(e) => { setStatsDate(e.target.value); setPage(1); }}
                  className="bg-transparent text-xs text-zinc-300 outline-none cursor-pointer font-bold [color-scheme:dark] absolute inset-0 opacity-0 w-full h-full"
                />
                <span className="text-xs text-zinc-300 font-bold pointer-events-none">{statsDate}</span>
             </div>
             <div className="flex gap-2 ml-4">
                <Button 
                  size="sm" 
                  className="bg-blue-600 hover:bg-blue-500 text-white rounded-xl gap-2 shadow-lg shadow-blue-900/20"
                  onClick={() => setRegOpen(true)}
                >
                  <UserPlus size={14} /> Pendaftaran
                </Button>
                <Link href="/dashboard/management/karyawan">
                  <Button variant="outline" size="sm" className="bg-zinc-900 border-zinc-800 text-zinc-300 rounded-xl gap-2">
                    <Settings size={14} /> Kelola Database
                  </Button>
                </Link>
             </div>
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-4">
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
                  {gate.lastSyncedAt && <p className="text-[9px] text-zinc-600 mt-0.5 uppercase">Sync: {formatWIB(gate.lastSyncedAt)}</p>}
                </div>
              </div>
            ))}
          </div>
          <LiveClockWIB />
        </div>
      </div>

      {/* ─── Stats Cards ─── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#1a2233] p-6 border border-zinc-800 shadow-lg group hover:border-zinc-700 transition-all">
          <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest mb-1">Total Karyawan</p>
          <p className="text-3xl font-bold text-white group-hover:text-blue-400 transition-colors">{stats?.totalEmployees || 0}</p>
        </div>
        <div className="rounded-2xl bg-[#1a2233] p-6 border border-zinc-800 shadow-lg border-b-2 border-b-emerald-500/50">
          <p className="text-emerald-500 text-[10px] font-bold uppercase tracking-widest mb-1 flex items-center gap-2"><LogIn size={12} /> Total Masuk</p>
          <p className="text-3xl font-bold text-white">{stats?.inCount || 0}</p>
        </div>
        <div className="rounded-2xl bg-[#1a2233] p-6 border border-zinc-800 shadow-lg border-b-2 border-b-blue-500/50">
          <p className="text-blue-500 text-[10px] font-bold uppercase tracking-widest mb-1 flex items-center gap-2"><LogOut size={12} /> Total Keluar</p>
          <p className="text-3xl font-bold text-white">{stats?.outCount || 0}</p>
        </div>
        <div className="rounded-2xl bg-[#1a2233] p-6 border border-zinc-800 shadow-lg border-b-2 border-b-red-500/50">
          <p className="text-red-500 text-[10px] font-bold uppercase tracking-widest mb-1">Anomali Terdeteksi</p>
          <p className="text-3xl font-bold text-white">{stats?.anomalies || 0}</p>
        </div>
      </div>

      {/* ─── Activity Graph ─── */}
      <div className="rounded-2xl bg-[#1a2233] p-6 border border-zinc-800 shadow-lg">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2">
            <TrendingUp className="text-blue-400 h-4 w-4" />
            <h3 className="text-white font-semibold text-xs uppercase tracking-wider">Tren Aktivitas Per Jam ({statsDate})</h3>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5"><div className="h-2 w-2 rounded-full bg-emerald-500" /><p className="text-[10px] text-zinc-400 font-bold uppercase">Masuk</p></div>
            <div className="flex items-center gap-1.5"><div className="h-2 w-2 rounded-full bg-blue-500" /><p className="text-[10px] text-zinc-400 font-bold uppercase">Keluar</p></div>
            <div className="flex items-center gap-1.5"><div className="h-2 w-2 rounded-full bg-red-500" /><p className="text-[10px] text-zinc-400 font-bold uppercase">Anomali</p></div>
          </div>
        </div>

        <div className="h-48 flex items-end justify-between gap-1 sm:gap-2 px-2">
          {stats?.hourlyGraph.map((h, idx) => {
            const inH = (h.in / maxActivity) * 100;
            const outH = (h.out / maxActivity) * 100;
            const anoH = (h.anomaly / maxActivity) * 100;
            
            // Fix: Strict matching for active hour based on WIB strings
            const nowWIB = new Date();
            const currentHourStr = nowWIB.toLocaleTimeString('en-GB', { hour: '2-digit', timeZone: 'Asia/Jakarta' }) + ':00';
            const todayWIB = getTodayWIB();
            
            const isActive = (h.hour === currentHourStr && statsDate === todayWIB);

            return (
              <div key={idx} className="flex-1 flex flex-col items-center group relative h-full">
                <div className="w-full flex flex-col justify-end gap-0.5 h-full max-w-[24px]">
                  <div className="w-full bg-red-500 rounded-t-sm transition-all duration-500 group-hover:bg-red-400" style={{ height: `${anoH}%` }} />
                  <div className="w-full bg-blue-500 transition-all duration-500" style={{ height: `${outH}%` }} />
                  <div className={`w-full bg-emerald-500 rounded-sm transition-all duration-500 group-hover:bg-emerald-400 ${(!h.out && !h.anomaly) ? 'rounded-t-sm' : ''}`} style={{ height: `${inH}%` }} />
                </div>
                <p className={`text-[8px] mt-2 font-mono ${isActive ? 'text-blue-400 font-bold' : 'text-zinc-600'}`}>{h.hour.split(':')[0]}</p>
                <div className="absolute -top-16 left-1/2 -translate-x-1/2 bg-zinc-900 border border-zinc-800 p-2 rounded-lg shadow-2xl opacity-0 group-hover:opacity-100 transition-opacity z-10 pointer-events-none min-w-[90px]">
                  <p className="text-[10px] text-zinc-300 font-bold border-b border-zinc-800 pb-1 mb-1">{h.hour}</p>
                  <p className="text-[9px] text-emerald-400 flex justify-between"><span>Masuk:</span> <span>{h.in}</span></p>
                  <p className="text-[9px] text-blue-400 flex justify-between"><span>Keluar:</span> <span>{h.out}</span></p>
                  <p className="text-[9px] text-red-400 flex justify-between"><span>Anomali:</span> <span>{h.anomaly}</span></p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ─── Detail Lists Boxes ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Box Pergerakan Gabungan (IN & OUT) */}
        <div className="rounded-2xl bg-[#1a2233] border border-zinc-800 shadow-lg overflow-hidden flex flex-col h-[450px]">
          <div className="p-4 border-b border-zinc-800 bg-zinc-900/30 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ArrowLeftRight size={14} className="text-blue-400" />
              <h3 className="text-xs font-bold text-zinc-200 uppercase tracking-wider">Log Pergerakan Karyawan</h3>
            </div>
            <Badge variant="outline" className="bg-blue-500/10 text-blue-400 border-blue-500/20 text-[10px] font-mono">{(stats?.inCount || 0) + (stats?.outCount || 0)}</Badge>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
            {stats?.details?.movements && stats.details.movements.length > 0 ? (
              stats.details.movements.map((p, idx) => (
                <div key={`${p.id}-${idx}`} className="flex flex-col p-3 bg-zinc-900/80 border border-zinc-800 rounded-xl hover:bg-zinc-800 transition-all group">
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-zinc-800/50">
                    <div className="flex items-center gap-3 min-w-0">
                       <div className="h-8 w-8 rounded-full bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
                          <p className="text-[10px] font-bold text-blue-400">{p.name?.substring(0,1)}</p>
                       </div>
                       <div className="min-w-0">
                          <p className="text-sm font-bold text-zinc-200 truncate group-hover:text-white">{p.name}</p>
                       </div>
                    </div>
                    <Badge variant="outline" className="bg-zinc-900 text-[9px] text-zinc-400 border-zinc-800">{p.events.length} Aktifitas</Badge>
                  </div>
                  
                  {/* Timeline of events for this person */}
                  <div className="flex flex-wrap gap-2">
                    {p.events.map((ev: any, evIdx: number) => (
                      <div key={evIdx} className="flex items-center gap-1.5 px-2 py-1 bg-zinc-950 border border-zinc-800 rounded-md">
                        {ev.direction === 'IN' ? <LogIn size={10} className="text-emerald-500" /> : <LogOut size={10} className="text-blue-500" />}
                        <span className="text-[10px] font-mono text-zinc-300">{formatWIB(ev.time)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-zinc-600 py-20 font-mono text-[10px]"><p className="italic uppercase tracking-widest">No movement logs</p></div>
            )}
          </div>
        </div>

        {/* Box Anomali */}
        <div className="rounded-2xl bg-[#1a2233] border border-zinc-800 shadow-lg overflow-hidden flex flex-col h-[450px]">
          <div className="p-4 border-b border-zinc-800 bg-zinc-900/30 flex items-center justify-between">
            <div className="flex items-center gap-2">
               <AlertTriangle size={14} className="text-red-500" />
               <h3 className="text-xs font-bold text-red-500 uppercase tracking-wider">Keamanan & Anomali</h3>
            </div>
            <Badge variant="outline" className="bg-red-500/10 text-red-500 border-red-500/20 text-[10px] font-mono">{stats?.anomalies || 0}</Badge>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar bg-red-950/5">
            {stats?.details?.anomalies && stats.details.anomalies.length > 0 ? (
              stats.details.anomalies.map((a, idx) => (
                <div key={idx} className="p-3 bg-red-500/5 border border-red-500/10 rounded-xl hover:bg-red-500/10 transition-all flex items-center justify-between group">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold text-red-400 uppercase tracking-tighter mb-0.5">{a.type}</p>
                    <p className="text-sm font-bold text-zinc-200 truncate group-hover:text-red-100">{a.name}</p>
                    <p className="text-[9px] font-mono text-zinc-500 mt-1 uppercase tracking-tight">{formatWIB(a.time)} • {a.gate}</p>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 text-zinc-500 hover:text-white hover:bg-red-500/20"
                    onClick={() => { setSelectedLog(a); setVerifOpen(true); }}
                  >
                    <Eye size={16} />
                  </Button>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-zinc-600 py-20 font-mono text-[10px]"><p className="italic uppercase tracking-widest">System secure - No anomalies</p></div>
            )}
          </div>
        </div>
      </div>

      {/* ─── Main Table ─── */}
      <div className="rounded-2xl bg-[#1a2233] p-6 border border-zinc-800 shadow-lg overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2">
            <History className="text-zinc-400 h-5 w-5" />
            <h3 className="text-white font-bold uppercase tracking-tight text-sm">Arsip Aktivitas Harian</h3>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 group-focus-within:text-blue-400 transition-colors" />
              <Input 
                placeholder="Cari Nama..." 
                className="pl-9 bg-zinc-900 border-zinc-800 text-sm w-48 focus:ring-blue-500 text-white"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              />
            </div>
            <Button variant="outline" size="sm" className="bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white" onClick={handleExport}>
              <Download className="h-4 w-4 mr-2" /> Export Report ({statsDate})
            </Button>
          </div>
        </div>

        <div className="space-y-2 overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-zinc-500 text-[11px] uppercase tracking-wider border-b border-zinc-800/50 font-bold">
                <th className="pb-3 pl-2 text-center w-20">Arah</th>
                <th className="pb-3">Waktu (WIB)</th>
                <th className="pb-3">Karyawan</th>
                <th className="pb-3">Lokasi Gate</th>
                <th className="pb-3 text-center">Status Akses</th>
                <th className="pb-3 text-right pr-2 w-16">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/30">
              {logs.map((log) => {
                const wib = formatWIBFull(log.time);
                return (
                  <tr key={log.serialNo} className="group hover:bg-zinc-800/20 transition-colors border-l-2 border-l-transparent hover:border-l-blue-500">
                    <td className="py-4 text-center">
                       {log.gate?.direction === 'IN' ? <LogIn className="mx-auto text-emerald-500" size={16} /> : <LogOut className="mx-auto text-blue-500" size={16} />}
                    </td>
                    <td className="py-4">
                      <p className="text-xs text-white font-bold">{wib.time}</p>
                      <p className="text-[10px] text-zinc-600 font-mono tracking-tighter">{wib.date}</p>
                    </td>
                    <td className="py-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8 border-2 border-zinc-800 shadow-sm">
                          <AvatarImage src={log.person?.photo_path ? `${process.env.NEXT_PUBLIC_API_URL}/employees${log.person.photo_path}?token=${getAuthToken()}` : ""} />
                          <AvatarFallback className="bg-zinc-800 text-[10px] font-bold">{log.name?.substring(0, 1)}</AvatarFallback>
                        </Avatar>
                        <p className="text-sm font-bold text-zinc-200 group-hover:text-white transition-colors">{log.name || 'Unknown'}</p>
                      </div>
                    </td>
                    <td className="py-4 text-xs text-zinc-400 font-medium">{log.gate?.name || 'Gate'}</td>
                    <td className="py-4 text-center">
                       <span className={`text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-tight ${log.isSuccess ? 'text-emerald-500 bg-emerald-500/5' : 'text-red-400 bg-red-500/5 border border-red-500/10 shadow-[0_0_15px_rgba(239,68,68,0.05)]'}`}>
                         {log.statusLabel}
                       </span>
                    </td>
                    <td className="py-4 text-right pr-2">
                      {!log.isSuccess && (
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-500 hover:text-white hover:bg-red-500/20" onClick={() => { setSelectedLog(log); setVerifOpen(true); }}><Eye size={16} /></Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {logs.length === 0 && ( <div className="py-20 text-center text-zinc-500 text-sm italic font-medium font-mono uppercase tracking-widest opacity-30">NO HISTORICAL LOGS FOUND</div> )}
        </div>

        <div className="flex items-center justify-between mt-6 pt-6 border-t border-zinc-800/50">
          <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">Showing {logs.length} records</p>
          <div className="flex gap-2 font-mono">
            <Button variant="outline" size="sm" className="bg-zinc-900 border-zinc-800 text-zinc-400 h-8" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}><ChevronLeft size={14} /></Button>
            <div className="flex items-center px-4 bg-zinc-900 border border-zinc-800 rounded-md text-xs text-zinc-300 font-bold h-8">{page} / {meta.lastPage}</div>
            <Button variant="outline" size="sm" className="bg-zinc-900 border-zinc-800 text-zinc-400 h-8" onClick={() => setPage(p => Math.min(meta.lastPage, p + 1))} disabled={page === meta.lastPage}><ChevronRight size={14} /></Button>
          </div>

        </div>
      </div>

      {/* --- Registration Dialog --- */}
      <Dialog open={regOpen} onOpenChange={setRegOpen}>
        <DialogContent className="bg-[#1a2233] border-zinc-800 text-white max-w-md shadow-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 uppercase tracking-tighter font-black">
              <UserPlus className="text-blue-500" size={20} /> Pendaftaran Karyawan
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleRegister} className="space-y-4 mt-6">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase text-zinc-500 tracking-widest ml-1">Nama Lengkap</label>
              <Input 
                value={regForm.name}
                onChange={(e) => setRegForm({...regForm, name: e.target.value})}
                placeholder="Nama sesuai KTP"
                className="bg-zinc-950 border-zinc-800 focus:ring-blue-500 py-6 rounded-xl"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase text-zinc-500 tracking-widest ml-1">Employee ID</label>
                <Input 
                  value={regForm.employeeNo}
                  onChange={(e) => setRegForm({...regForm, employeeNo: e.target.value})}
                  placeholder="ID Unik"
                  className="bg-zinc-950 border-zinc-800 focus:ring-blue-500 py-6 rounded-xl"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase text-zinc-500 tracking-widest ml-1">Jenis Kelamin</label>
                <select 
                  value={regForm.gender}
                  onChange={(e) => setRegForm({...regForm, gender: e.target.value})}
                  className="w-full bg-zinc-950 border border-zinc-800 text-sm rounded-xl py-3 px-3 outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                >
                  <option value="unknown">Pilih...</option>
                  <option value="male">Laki-laki</option>
                  <option value="female">Perempuan</option>
                </select>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase text-zinc-500 tracking-widest ml-1">Foto Biometrik (Wajah)</label>
              <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-zinc-800 rounded-2xl cursor-pointer hover:bg-zinc-900/50 hover:border-blue-500/50 transition-all group">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  {regPhoto ? (
                    <div className="text-center">
                      <CheckCircle2 className="w-10 h-10 mb-2 text-emerald-500 mx-auto" />
                      <p className="text-xs text-zinc-300 font-bold">{regPhoto.name}</p>
                      <p className="text-[10px] text-zinc-500 mt-1 uppercase">Klik untuk mengganti</p>
                    </div>
                  ) : (
                    <>
                      <Upload className="w-10 h-10 mb-3 text-zinc-700 group-hover:text-blue-500 transition-colors" />
                      <p className="text-xs text-zinc-500 font-medium">Klik untuk upload foto JPG/PNG</p>
                      <p className="text-[9px] text-zinc-600 mt-1 uppercase">Pastikan wajah tegak & pencahayaan cukup</p>
                    </>
                  )}
                </div>
                <input type="file" className="hidden" accept="image/*" onChange={(e) => setRegPhoto(e.target.files?.[0] || null)} />
              </label>
            </div>
            <Button 
              type="submit" 
              disabled={isSubmitting}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-7 rounded-2xl mt-4 shadow-xl shadow-blue-950/20 active:scale-95 transition-all"
            >
              {isSubmitting ? "MENYINKRONKAN KE HARDWARE..." : "DAFTARKAN KARYAWAN"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Global Verification Dialog */}
      <Dialog open={verifOpen} onOpenChange={setVerifOpen}>
        <DialogContent className="bg-[#1a2233] border-zinc-800 text-white max-w-lg shadow-2xl">
          <DialogHeader><DialogTitle className="uppercase tracking-tight text-red-500 font-black">Security Verification</DialogTitle></DialogHeader>
          <div className="flex flex-col items-center gap-6 mt-4">
            <div className="w-full space-y-3">
              <p className="text-[11px] text-red-500/80 uppercase font-bold text-center tracking-[0.2em] animate-pulse">Snapshot Capture</p>
              <div className="aspect-square w-full max-w-[320px] mx-auto rounded-3xl overflow-hidden bg-zinc-950 border-2 border-red-900/40 shadow-[0_0_50px_rgba(220,38,38,0.15)] ring-4 ring-red-500/5">
                {selectedLog?.snapshot_path ? ( 
                  <img src={`${process.env.NEXT_PUBLIC_API_URL}/employees${selectedLog.snapshot_path}?token=${getAuthToken()}`} className="object-cover w-full h-full" alt="Bukti Anomali" /> 
                ) : (
                  <div className="h-full flex flex-col items-center justify-center gap-3 text-zinc-800">
                    <AlertTriangle size={64} className="opacity-20" />
                    <p className="text-[10px] font-bold uppercase tracking-widest">Image Unavailable</p>
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="mt-6 p-5 bg-gradient-to-br from-red-500/10 to-transparent border border-red-500/20 rounded-2xl flex items-start gap-4">
             <div className="p-3 bg-red-500/20 rounded-xl mt-1 shadow-inner"><AlertTriangle className="text-red-500" size={20}/></div>
             <div className="flex-1">
                <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-[0.1em] mb-1">Violation Detail:</p>
                <p className="text-xl font-black text-white tracking-tight leading-none mb-2">{selectedLog?.statusLabel || selectedLog?.type}</p>
                <div className="grid grid-cols-2 gap-y-2 mt-4 border-t border-red-500/10 pt-4">
                   <div><p className="text-[9px] text-zinc-500 uppercase font-bold">Subject</p><p className="text-xs text-zinc-200 font-bold">{selectedLog?.name}</p></div>
                   <div><p className="text-[9px] text-zinc-500 uppercase font-bold">Gate Location</p><p className="text-xs text-zinc-200 font-bold uppercase">{selectedLog?.gate?.name || selectedLog?.gate || 'Unknown'}</p></div>
                   <div><p className="text-[9px] text-zinc-500 uppercase font-bold">Waktu Kejadian</p><p className="text-xs text-zinc-200 font-bold">{selectedLog && formatWIB(selectedLog.time)} WIB</p></div>
                   <div><p className="text-[9px] text-zinc-500 uppercase font-bold">Method</p><p className="text-xs text-zinc-200 font-bold uppercase">{selectedLog?.method || 'N/A'}</p></div>
                </div>
             </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
