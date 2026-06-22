"use client";

import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Building2, ChevronDown, Filter, Search, Users, Camera, X, Loader2 } from "lucide-react";
import { io, Socket } from "socket.io-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// ─── Types & Data ────────────────────────────────────────────────────────────
type VisitStatus = "ACTIVE" | "COMPLETED" | "EXPIRED_SYSTEM" | "EMERGENCY" | "EVACUATED";

interface Visit {
  id: string | number; // Accepting number here just in case backend sends integers
  person_id: string;
  person: { name: string };
  status: VisitStatus;
  entry_time: string | null;
  exit_time: string | null;
  entry_snapshot_path: string | null;
  exit_snapshot_path: string | null;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function getCookie(name: string) {
  if (typeof document === "undefined") return null;
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(";").shift();
  return null;
}

function occupantBadgeClass(status: VisitStatus) {
  switch (status) {
    case "EMERGENCY": return "bg-red-500 text-white hover:bg-red-600";
    case "EVACUATED": return "bg-emerald-500 text-white hover:bg-emerald-600";
    case "ACTIVE": return "bg-blue-500 text-white hover:bg-blue-600";
    case "COMPLETED": return "bg-zinc-600 text-white hover:bg-zinc-700";
    default: return "bg-[#475569] text-white";
  }
}

function getStatusLabel(status: VisitStatus) {
  switch (status) {
    case "EMERGENCY": return "Belum Ditemukan";
    case "EVACUATED": return "Evakuasi";
    case "EXPIRED_SYSTEM": return "Expired (Sistem)";
    case "ACTIVE": return "Di Dalam";
    case "COMPLETED": return "Selesai";
    default: return status;
  }
}

function formatTime(dateString: string | null) {
  if (!dateString) return "-";
  return new Date(dateString).toLocaleString("id-ID", {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
  });
}

// ─── Components ──────────────────────────────────────────────────────────────

// Secure Modal to fetch protected images with JWT Token
function ImagePreviewModal({ path, onClose }: { path: string, onClose: () => void }) {
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getCookie("token");
    const API_URL = process.env.NEXT_PUBLIC_API_URL || "";
    
    fetch(`${API_URL}/visits/image?path=${encodeURIComponent(path)}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.blob())
      .then(blob => {
        setImgSrc(URL.createObjectURL(blob));
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to load image", err);
        setLoading(false);
      });
  }, [path]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="relative max-w-3xl w-full bg-[#1e2a3b] rounded-xl overflow-hidden shadow-2xl border border-zinc-700">
        <div className="flex justify-between items-center p-4 border-b border-zinc-700">
          <h3 className="text-white font-semibold">Verifikasi Visual</h3>
          <Button variant="ghost" size="icon" onClick={onClose} className="text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </Button>
        </div>
        <div className="p-4 flex justify-center items-center min-h-[300px] bg-black/50">
          {loading ? (
            <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
          ) : imgSrc ? (
            <img src={imgSrc} alt="Snapshot" className="max-h-[60vh] object-contain rounded-md" />
          ) : (
            <p className="text-zinc-400">Gagal memuat gambar</p>
          )}
        </div>
      </div>
    </div>
  );
}

function OccupantRow({ 
  visit, 
  onStatusChange,
  isEmergency,
  onPreviewImage
}: { 
  visit: Visit; 
  onStatusChange: (id: string, newStatus: VisitStatus) => void;
  isEmergency: boolean;
  onPreviewImage: (path: string) => void;
}) {
  const isResolved = visit.status === "COMPLETED" || visit.status === "EVACUATED" || visit.status === "EXPIRED_SYSTEM";
  
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between rounded-xl bg-[#1e2a3b] px-5 py-4 h-full gap-4">
      <div className="flex flex-col">
        <span className="text-sm font-semibold text-white">{visit.person?.name || "Unknown"}</span>
        <span className="text-xs text-zinc-400 mt-1">
          {isResolved 
            ? `Keluar: ${formatTime(visit.exit_time || visit.entry_time)}`
            : `Masuk: ${formatTime(visit.entry_time)}`
          }
        </span>
      </div>
      
      <div className="flex flex-wrap items-center gap-2">
        {/* Photo Buttons */}
        {visit.entry_snapshot_path && (
          <Button 
            variant="secondary" 
            size="sm" 
            className="h-7 text-xs bg-[#2a3547] hover:bg-[#334155] text-zinc-300 border-none"
            onClick={() => onPreviewImage(visit.entry_snapshot_path!)}
          >
            <Camera className="w-3 h-3 mr-1.5" /> Masuk
          </Button>
        )}
        
        {isResolved && visit.exit_snapshot_path && (
          <Button 
            variant="secondary" 
            size="sm" 
            className="h-7 text-xs bg-[#2a3547] hover:bg-[#334155] text-zinc-300 border-none"
            onClick={() => onPreviewImage(visit.exit_snapshot_path!)}
          >
            <Camera className="w-3 h-3 mr-1.5" /> Keluar
          </Button>
        )}

        {/* Status Badge / Dropdown */}
        {isEmergency ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Badge 
                className={`flex items-center gap-1 rounded-md px-3 py-1 text-xs font-bold cursor-pointer transition-colors border-none ${occupantBadgeClass(visit.status)}`}
              >
                {getStatusLabel(visit.status)}
                <ChevronDown className="h-3 w-3 ml-1" />
              </Badge>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="border-[#2a3547] bg-[#1e2636] text-white">
              <DropdownMenuItem 
                className="hover:bg-white/10 focus:bg-white/10 focus:text-emerald-400 cursor-pointer font-semibold"
                onClick={() => onStatusChange(String(visit.id), "EVACUATED")}
              >
                Tandai: Evakuasi
              </DropdownMenuItem>
              <DropdownMenuItem 
                className="hover:bg-white/10 focus:bg-white/10 focus:text-red-400 cursor-pointer font-semibold"
                onClick={() => onStatusChange(String(visit.id), "EMERGENCY")}
              >
                Tandai: Belum Ditemukan
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <Badge className={`rounded-md px-3 py-1 text-xs font-bold border-none ${occupantBadgeClass(visit.status)}`}>
            {getStatusLabel(visit.status)}
          </Badge>
        )}
      </div>
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────
export default function KondisiDaruratPage() {
  const [isEmergency, setIsEmergency] = useState(false);
  const [visitList, setVisitList] = useState<Visit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [activeFilters, setActiveFilters] = useState({
    Missing: false,
    Safe: false,
  });
  const parentRef = useRef<HTMLDivElement>(null);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || "";

  // ─── API Methods ───
  const fetchVisits = useCallback(async () => {
    try {
      const token = getCookie("token");
      const res = await fetch(`${API_URL}/visits/scroll?limit=500`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const json = await res.json();
      
      if (json.data) {
        setVisitList(json.data);
      }
    } catch (error) {
      console.error("Failed to fetch visits:", error);
    } finally {
      setIsLoading(false);
    }
  }, [API_URL]);

  const toggleEmergencyState = async () => {
    const token = getCookie("token");
    // Only target a single endpoint based on the current state.
    // The backend now handles all the physical gate logic.
    const endpoint = isEmergency ? "/visits/emergency/resolve" : "/visits/emergency/trigger-all";

    try {
      await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      // State updates automatically via WebSockets so we don't need to manually refetch here
    } catch (error) {
      console.error("Failed to toggle emergency:", error);
    }
  };

  const handleStatusChange = async (id: string, newStatus: VisitStatus) => {
    const token = getCookie("token");
    try {
      // Optimistic update - Safe string casting
      setVisitList((prev) => prev.map((v) => String(v.id) === String(id) ? { ...v, status: newStatus } : v));

      await fetch(`${API_URL}/visits/${id}/status`, {
        method: "PATCH",
        headers: { 
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ status: newStatus })
      });
    } catch (error) {
      console.error("Failed to update status:", error);
      fetchVisits(); // Revert on failure
    }
  };

  // ─── Silent Auto-Sync ───
  useEffect(() => {
    // Silently re-sync the list every 60 seconds. 
    // This catches background system expirations or dropped WebSocket packets.
    const interval = setInterval(() => {
      fetchVisits();
    }, 60000);

    return () => clearInterval(interval);
  }, [fetchVisits]);

  // ─── WebSocket Setup ───
  useEffect(() => {
    fetchVisits();

    const token = getCookie("token");
    if (!token) return;

    const socket: Socket = io(API_URL, {
      auth: { token: `Bearer ${token}` }
    });

    // 1. Listen to the global source of truth for the building state
    socket.on("system_state", (data: { isEmergency: boolean }) => {
      setIsEmergency(data.isEmergency);
    });

    // 2. Individual visit updates
    socket.on("new_visit", (newVisit: Visit) => {
      setVisitList((prev) => [newVisit, ...prev]);
    });

    socket.on("visit_status_changed", (updatedVisit: Visit) => {
      setVisitList((prev) => {
        const exists = prev.some((v) => String(v.id) === String(updatedVisit.id));
        if (exists) {
          // Safely map and merge the updated data using String casting
          return prev.map((v) =>
            String(v.id) === String(updatedVisit.id) ? { ...v, ...updatedVisit } : v
          );
        }
        // If we receive an update for a visit that isn't in our local array, add it to the top
        return [updatedVisit, ...prev];
      });
    });

    // 3. Bulk status updates (e.g., when emergency is triggered)
    socket.on("bulk_visits_updated", (emergencyVisits: Visit[]) => {
      setVisitList((prev) => {
        // Create a quick lookup map
        const updateMap = new Map(emergencyVisits.map((ev) => [String(ev.id), ev]));
        
        const updatedList = prev.map((v) =>
          updateMap.has(String(v.id)) ? { ...v, ...updateMap.get(String(v.id))! } : v
        );

        // Add any missing visits from the bulk update that we didn't have loaded
        const missingVisits = emergencyVisits.filter(
          (ev) => !prev.some((v) => String(v.id) === String(ev.id))
        );

        return [...missingVisits, ...updatedList];
      });
    });

    // 4. Emergency resolved (refetch to ensure all completed/active statuses are perfectly in sync)
    socket.on("emergency_resolved", () => {
      fetchVisits();
    });

    return () => {
      socket.disconnect();
    };
  }, [API_URL, fetchVisits]);
  
// ─── Calculations & Filtering ───
  const totalDiDalam = visitList.filter(
    (v) => v.status === "ACTIVE" || v.status === "EMERGENCY"
  ).length;

  const filteredVisits = useMemo(() => {
    return visitList.filter((visit) => {
      if (visit.status === "EXPIRED_SYSTEM") return false;

      const name = visit.person?.name || "";
      const matchesSearch = name.toLowerCase().includes(searchQuery.toLowerCase());
      
      let matchesFilter = true;
      
      if (isEmergency && (activeFilters.Missing || activeFilters.Safe)) {
        const isMissing = visit.status === "EMERGENCY";
        const isSafe = visit.status === "EVACUATED";
        
        if (isMissing && !activeFilters.Missing) matchesFilter = false;
        if (isSafe && !activeFilters.Safe) matchesFilter = false;
      }

      return matchesSearch && matchesFilter;
    });
  }, [visitList, searchQuery, activeFilters, isEmergency]);

  const toggleFilter = (key: keyof typeof activeFilters) => {
    setActiveFilters((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // ─── Virtualizer Setup ───
  const rowVirtualizer = useVirtualizer({
    count: filteredVisits.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 90,
    overscan: 5,
  });

  return (
    <div className="max-w-5xl">
      {previewImage && (
        <ImagePreviewModal path={previewImage} onClose={() => setPreviewImage(null)} />
      )}

      {/* ACTION CONTROLS */}
      <div className="mb-6 flex items-center justify-between rounded-lg border border-dashed border-zinc-600 p-4">
        <p className="text-sm text-zinc-400">Security Dashboard Controls:</p>
        <Button 
          variant={isEmergency ? "outline" : "destructive"}
          className={isEmergency ? "text-emerald-500 border-emerald-500 hover:bg-emerald-500/10" : ""}
          onClick={toggleEmergencyState}
        >
          {isEmergency ? "Resolusi Darurat (All Clear)" : "Tandai Darurat Gedung"}
        </Button>
      </div>

      {/* Stat cards */}
      <div className="mb-4 grid grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[#1a2233] p-6">
          <div className="mb-6 flex items-start justify-between">
            <p className={`text-base font-semibold ${isEmergency ? "text-red-400" : "text-emerald-400"}`}>
              Status Gedung
            </p>
            <Building2 className={`h-6 w-6 ${isEmergency ? "text-red-500" : "text-emerald-400"}`} strokeWidth={1.5} />
          </div>
          <p className={`text-5xl font-bold ${isEmergency ? "text-red-500" : "text-emerald-400"}`}>
            {isEmergency ? "Darurat" : "Normal"}
          </p>
        </div>

        <div className="rounded-2xl bg-[#1a2233] p-6">
          <div className="mb-6 flex items-start justify-between">
            <p className="text-base font-semibold text-zinc-400">
              {isEmergency ? "Belum Dievakuasi" : "Total Okupansi"}
            </p>
            <Users className={`h-6 w-6 ${isEmergency ? "text-red-500" : "text-blue-400"}`} strokeWidth={1.5} />
          </div>
          <p className={`text-5xl font-bold ${isEmergency ? "text-red-500" : "text-white"}`}>
            {totalDiDalam}
          </p>
        </div>
      </div>

      {/* List Penghuni */}
      <div className="mb-4 rounded-2xl bg-[#1a2233] p-6">
        <h2 className="text-base font-semibold text-zinc-400 mb-6">Log Akses & Okupansi</h2>

        {/* Search & Filter Bar */}
        <div className="flex items-center gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama penghuni/visitor..."
              className="h-10 w-full rounded-lg border-transparent bg-[#1e2a3b] pl-10 text-sm text-white placeholder:text-zinc-500 focus-visible:ring-1 focus-visible:ring-zinc-600"
            />
          </div>
          
          {isEmergency && (
            <Button 
              variant="secondary" 
              onClick={() => setShowFilters(!showFilters)}
              className={`h-10 px-4 transition-colors ${showFilters ? "bg-[#334155] text-white" : "bg-[#1e2a3b] text-white hover:bg-[#2a3547]"}`}
            >
              <Filter className="h-4 w-4 mr-2" />
              Filter
            </Button>
          )}
        </div>

        {/* Expandable Filter Tray (Emergency Only) */}
        {showFilters && isEmergency && (
          <div className="flex items-center gap-6 rounded-lg bg-[#1e2a3b] px-4 py-3 mb-6">
            <label className="flex items-center gap-2 cursor-pointer text-sm text-white font-medium">
              <Checkbox 
                checked={activeFilters.Missing} 
                onCheckedChange={() => toggleFilter("Missing")}
                className="border-zinc-500 data-[state=checked]:bg-red-500 data-[state=checked]:border-red-500" 
              />
              Belum Ditemukan
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-sm text-white font-medium">
              <Checkbox 
                checked={activeFilters.Safe} 
                onCheckedChange={() => toggleFilter("Safe")}
                className="border-zinc-500 data-[state=checked]:bg-emerald-500 data-[state=checked]:border-emerald-500" 
              />
              Evakuasi
            </label>
          </div>
        )}

        {/* Virtualized Filtered Results List */}
        <div 
          ref={parentRef} 
          className="max-h-[450px] overflow-y-auto pr-2"
        >
          {isLoading ? (
            <div className="py-10 text-center text-zinc-500 text-sm">Loading data...</div>
          ) : filteredVisits.length > 0 ? (
            <div
              style={{
                height: `${rowVirtualizer.getTotalSize()}px`,
                width: '100%',
                position: 'relative',
              }}
            >
              {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                const visit = filteredVisits[virtualRow.index];
                
                return (
                  <div
                    key={virtualRow.key}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: `${virtualRow.size}px`,
                      transform: `translateY(${virtualRow.start}px)`,
                      paddingBottom: '12px', 
                    }}
                  >
                    <OccupantRow 
                      visit={visit} 
                      onStatusChange={handleStatusChange} 
                      isEmergency={isEmergency} 
                      onPreviewImage={setPreviewImage} 
                    />
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-10 text-center text-zinc-500 text-sm">
              Tidak ada data.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

