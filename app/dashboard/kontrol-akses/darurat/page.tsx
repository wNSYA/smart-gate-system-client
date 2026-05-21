"use client";

import { useEffect, useState, useMemo } from "react";
import { Building2, Shield, Users, Search, Filter, AlertTriangle, ChevronDown, Check, ArrowLeft } from "lucide-react";
import { io } from "socket.io-client";
import { Badge } from "@/components/ui/badge";

// ─── Types ──────────────────────────────────────────────────────────────────
interface Resident {
  id: string;
  name: string;
  status: "INSIDE" | "OUTSIDE" | "UNKNOWN";
}

interface EmergencyStats {
  buildingStatus: string;
  occupancy: number;
  residents: Resident[];
  gates: { id: string; name: string; status: "OPEN" | "CLOSED" | "OFFLINE" }[];
}

// ─── Sub-Components ─────────────────────────────────────────────────────────

function GateStatusBadge({ status }: { status: string }) {
  const configs: Record<string, { color: string }> = {
    OPEN: { color: "text-emerald-500 bg-emerald-500/10 shadow-[0_0_10px_rgba(16,185,129,0.1)]" },
    CLOSED: { color: "text-red-500 bg-red-500/10" },
    OFFLINE: { color: "text-zinc-500 bg-zinc-800" },
  };
  const config = configs[status.toUpperCase()] || configs.OFFLINE; 
  return (
    <Badge className={`border-none px-4 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${config.color}`}>
      {status}
    </Badge>
  );
}

function StatusBadge({ status }: { status: "INSIDE" | "OUTSIDE" | "UNKNOWN" }) {
  const configs = {
    INSIDE: { label: "Dalam", color: "bg-red-600 text-white" },
    OUTSIDE: { label: "Keluar", color: "bg-emerald-500 text-white" },
    UNKNOWN: { label: "Tidak Dik", color: "bg-slate-800 text-zinc-400" },
  };
  const config = configs[status];
  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-bold text-[11px] min-w-[90px] justify-between ${config.color}`}>
      <span>{config.label}</span>
      <ChevronDown size={12} className="opacity-60" />
    </div>
  );
}

// ─── Main Page ──────────────────────────────────────────────────────────────
export default function KondisiDaruratPage() {
  const [data, setData] = useState<EmergencyStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSimulatedFire, setIsSimulatedFire] = useState(false);
  const [showFullList, setShowFullList] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  
  const [filters, setFilters] = useState({
    OUTSIDE: true,
    INSIDE: true,
    UNKNOWN: true
  });

  const fetchEmergencyData = async () => {
    try {
      const token = document.cookie.split("; ").find((row) => row.startsWith("token="))?.split("=")[1];
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      if (!apiUrl) throw new Error("API URL is not defined");

      const res = await fetch(`${apiUrl}/statistics/darurat`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const errorMsg = await res.json();
        throw new Error(errorMsg.message || "Gagal mengambil data darurat");
      }

      const result = await res.json();
      setData(result);
    } catch (err: any) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmergencyData();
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
    socket.on("events_updated", fetchEmergencyData);
    return () => { socket.disconnect(); };
  }, []);

  const currentStatus = isSimulatedFire ? "Kebakaran" : (data?.buildingStatus || "Normal");
  const isEmergency = currentStatus === "Kebakaran";

  const filteredResidents = useMemo(() => {
    if (!data) return [];
    return data.residents.filter(r => {
      const matchesSearch = r.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesFilter = filters[r.status];
      return matchesSearch && matchesFilter;
    });
  }, [data, searchQuery, filters]);

  if (loading) return <div className="p-6 text-white text-center mt-10 animate-pulse font-bold text-sm tracking-widest uppercase">Connecting to system...</div>;
  if (error) return <div className="p-6 text-red-500 font-bold bg-red-500/10 rounded-2xl border border-red-500/20">ERROR: {error}</div>;

  // VIEW 3: DAFTAR LENGKAP
  if (showFullList) {
    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        <div className="bg-[#1a2233] border border-zinc-800 rounded-2xl p-6 shadow-lg">
          <h2 className="text-lg font-bold text-zinc-400 mb-6">List Penghuni</h2>
          
          <div className="flex items-center gap-3 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={16} />
              <input 
                type="text" 
                placeholder="Search" 
                className="w-full bg-[#111827] border border-zinc-800 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white focus:outline-none"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <button className="bg-[#1a2233] border border-zinc-800 px-4 py-2.5 rounded-xl text-white text-sm font-bold flex items-center gap-2 hover:bg-zinc-800">
              <Filter size={16} /> Filter
            </button>
          </div>

          <div className="flex flex-wrap gap-6 mb-6 px-1">
             {[
               { label: 'Keluar', key: 'OUTSIDE' },
               { label: 'Masuk', key: 'INSIDE' },
               { label: 'Tidak Diketahui', key: 'UNKNOWN' }
             ].map((f) => (
               <label key={f.key} className="flex items-center gap-2.5 cursor-pointer group">
                 <div className={`w-5 h-5 rounded-md border-2 border-zinc-700 flex items-center justify-center transition-all ${filters[f.key as keyof typeof filters] ? 'bg-blue-600 border-blue-600' : ''}`}>
                    {filters[f.key as keyof typeof filters] && <Check size={14} className="text-white" strokeWidth={4} />}
                 </div>
                 <input 
                   type="checkbox" className="hidden"
                   checked={filters[f.key as keyof typeof filters]}
                   onChange={() => setFilters({...filters, [f.key]: !filters[f.key as keyof typeof filters]})}
                 />
                 <span className="text-xs font-bold text-zinc-400">{f.label}</span>
               </label>
             ))}
          </div>

          <div className="space-y-2.5">
            {filteredResidents.map((r, i) => (
              <div key={i} className="flex items-center justify-between bg-[#111827]/60 p-4 rounded-xl border border-zinc-800/50 hover:border-zinc-700 transition-all">
                <span className="text-sm font-bold text-zinc-100">{r.name}</span>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </div>
          
          <button onClick={() => setShowFullList(false)} className="mt-6 flex items-center gap-2 text-xs text-zinc-500 font-bold hover:text-white transition-all">
            <ArrowLeft size={14} /> Kembali ke Dashboard
          </button>
        </div>
      </div>
    );
  }

  // VIEW 1 & 2: MAIN DASHBOARD
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-end">
        <button 
          onClick={() => setIsSimulatedFire(!isSimulatedFire)} 
          className="text-[9px] text-zinc-600 font-bold uppercase tracking-widest hover:text-zinc-400"
        >
          {isEmergency ? "Stop Simulation" : "Simulation"}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* STATUS GEDUNG */}
        <div className="bg-[#1a2233] border border-zinc-800 rounded-2xl p-6 shadow-lg transition-all">
          <div className="flex justify-between items-start mb-6">
            <h3 className={`text-sm font-bold uppercase ${isEmergency ? "text-red-500" : "text-emerald-400"}`}>Status Gedung</h3>
            <div className={`p-2 rounded-xl ${isEmergency ? "bg-red-500/10" : "bg-emerald-500/10"}`}>
              <Building2 className={isEmergency ? "text-red-500" : "text-emerald-400"} size={22} />
            </div>
          </div>
          <p className={`text-5xl font-black tracking-tight ${isEmergency ? "text-red-600" : "text-emerald-500"}`}>
            {currentStatus}
          </p>
        </div>

        {/* OKUPANSI */}
        <div className="bg-[#1a2233] border border-zinc-800 rounded-2xl p-6 shadow-lg text-white transition-all">
          <div className="flex justify-between items-start mb-6">
            <h3 className="text-sm font-bold text-zinc-400 uppercase">
              {isEmergency ? "Masih didalam gedung" : "Okupansi"}
            </h3>
            <div className="p-2 bg-zinc-800/50 rounded-xl">
              <Users className="text-zinc-400" size={22} />
            </div>
          </div>
          <p className={`text-5xl font-black ${isEmergency ? "text-red-500" : "text-white"}`}>
            {data?.occupancy}
          </p>
        </div>
      </div>

      {/* LIST PENGHUNI (Hanya saat kebakaran) */}
      {isEmergency && (
        <div className="bg-[#1a2233] border border-zinc-800 rounded-2xl p-6 shadow-lg animate-in slide-in-from-bottom-4 duration-500">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-zinc-400">List Penghuni</h3>
            <button 
              onClick={() => setShowFullList(true)}
              className="bg-[#242d42] hover:bg-zinc-700 text-zinc-200 px-5 py-2 rounded-xl font-bold text-[10px] uppercase tracking-wider"
            >
              Lihat Daftar Lengkap
            </button>
          </div>
          <div className="space-y-2.5">
            {data?.residents.filter(r => r.status === 'INSIDE').slice(0, 4).map((r, i) => (
              <div key={i} className="flex items-center justify-between bg-[#111827]/60 p-4 rounded-xl border border-zinc-800/50">
                <span className="text-sm font-bold text-zinc-100">{r.name}</span>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* STATUS GERBANG */}
      <div className="bg-[#1a2233] border border-zinc-800 rounded-2xl p-6 shadow-lg">
        <div className="flex justify-between items-start mb-6">
          <h3 className="text-sm font-bold text-zinc-400 uppercase">Status Gerbang</h3>
          <Shield className="text-emerald-500 opacity-40" size={22} />
        </div>
        <div className="space-y-2.5">
          {data?.gates.map((gate, i) => (
            <div key={i} className="flex items-center justify-between bg-[#111827]/40 p-4 rounded-xl border border-zinc-800/50 group hover:border-zinc-700 transition-all">
              <div className="flex items-center gap-4">
                <div className={`h-2.5 w-2.5 rounded-full ${
                  gate.status === "OPEN" ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : 
                  gate.status === "CLOSED" ? "bg-red-500" : "bg-zinc-600"
                }`} />
                <span className="font-bold text-zinc-100 text-sm uppercase tracking-tight">{gate.name}</span>
              </div>
              <GateStatusBadge status={gate.status} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
