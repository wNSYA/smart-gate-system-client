"use client";

import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Building2, ChevronDown, Filter, Search, Users } from "lucide-react";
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
  id: string;
  person_id: string;
  person: { name: string };
  status: VisitStatus;
  entry_time: string | null;
  exit_time: string | null;
}

interface Gate {
  id: string;
  device_id: string;
  name: string;
  isOnline: boolean;
  displayStatus: string;
  lastSyncedAt: string | null;
  direction: string;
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
    case "EMERGENCY":
      return "bg-red-500 text-white hover:bg-red-600";
    case "EVACUATED":
      return "bg-emerald-500 text-white hover:bg-emerald-600";
    default:
      return "bg-[#475569] text-white";
  }
}

function getStatusLabel(status: VisitStatus) {
  switch (status) {
    case "EMERGENCY": return "Belum Ditemukan";
    case "EVACUATED": return "Evakuasi Aman";
    default: return status;
  }
}

// ─── Components ──────────────────────────────────────────────────────────────
function OccupantRow({ 
  visit, 
  onStatusChange,
  isEmergency
}: { 
  visit: Visit; 
  onStatusChange: (id: string, newStatus: VisitStatus) => void;
  isEmergency: boolean;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl bg-[#1e2a3b] px-5 py-4 h-full">
      <span className="text-sm font-semibold text-white">{visit.person?.name || "Unknown"}</span>
      
      {isEmergency && (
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
              onClick={() => onStatusChange(visit.id, "EVACUATED")}
            >
              Tandai: Evakuasi Aman
            </DropdownMenuItem>
            <DropdownMenuItem 
              className="hover:bg-white/10 focus:bg-white/10 focus:text-red-400 cursor-pointer font-semibold"
              onClick={() => onStatusChange(visit.id, "EMERGENCY")}
            >
              Tandai: Belum Ditemukan
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────
export default function KondisiDaruratPage() {
  const [isEmergency, setIsEmergency] = useState(false);
  const [visitList, setVisitList] = useState<Visit[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [activeFilters, setActiveFilters] = useState({
    Missing: false,
    Safe: false,
  });
  const parentRef = useRef<HTMLDivElement>(null);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || "";

  // ─── Gate Control ───
  const controlAllGates = useCallback(async (action: "alwaysOpen" | "close") => {
    const token = getCookie("token");
    try {
      const res = await fetch(`${API_URL}/gate-monitor/status`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const gates: Gate[] = await res.json();

      await Promise.allSettled(
        gates.map((gate) =>
          fetch(`${API_URL}/gate-control/${gate.device_id}/command`, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ action }),
          })
        )
      );
    } catch (error) {
      console.error("Failed to control gates:", error);
    }
  }, [API_URL]);

  // ─── API Methods ───
  const fetchVisits = useCallback(async () => {
    try {
      const token = getCookie("token");
      const res = await fetch(`${API_URL}/visits/scroll?limit=500`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const json = await res.json();
      
      if (json.data) {
        const activeOccupants = json.data.filter((v: Visit) => 
          v.status === "ACTIVE" || v.status === "EMERGENCY" || v.status === "EVACUATED"
        );
        
        setVisitList(activeOccupants);
        
        const hasEmergencies = activeOccupants.some((v: Visit) => v.status === "EMERGENCY");
        setIsEmergency(hasEmergencies);
      }
    } catch (error) {
      console.error("Failed to fetch visits:", error);
    } finally {
      setIsLoading(false);
    }
  }, [API_URL]);

  const toggleEmergencyState = async () => {
    const token = getCookie("token");
    const isResolving = isEmergency;
    const endpoint = isResolving ? "/visits/emergency/resolve" : "/visits/emergency/trigger-all";
    const gateAction = isResolving ? "close" : "alwaysOpen";

    try {
      await Promise.all([
        fetch(`${API_URL}${endpoint}`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }),
        controlAllGates(gateAction),
      ]);
      // State updates automatically via WebSockets
    } catch (error) {
      console.error("Failed to toggle emergency:", error);
    }
  };

  const handleStatusChange = async (id: string, newStatus: VisitStatus) => {
    const token = getCookie("token");
    try {
      // Optimistic update
      setVisitList((prev) => prev.map((v) => v.id === id ? { ...v, status: newStatus } : v));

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
      fetchVisits();
    }
  };

  // ─── WebSocket Setup ───
  useEffect(() => {
    fetchVisits();

    const token = getCookie("token");
    if (!token) return;

    const socket: Socket = io(API_URL, {
      auth: { token: `Bearer ${token}` }
    });

    socket.on("new_visit", (newVisit: Visit) => {
      if (newVisit.status === "ACTIVE") {
        setVisitList((prev) => [newVisit, ...prev]);
      }
    });

    socket.on("visit_status_changed", (updatedVisit: Visit) => {
      setVisitList((prev) =>
        prev.map((v) => (v.id === updatedVisit.id ? updatedVisit : v))
      );
    });

    socket.on("bulk_visits_updated", (emergencyVisits: Visit[]) => {
      setIsEmergency(true);
      setVisitList((prev) =>
        prev.map((v) => {
          const updated = emergencyVisits.find((ev) => ev.id === v.id);
          return updated ? updated : v;
        })
      );
    });

    socket.on("emergency_resolved", () => {
      setIsEmergency(false);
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
    estimateSize: () => 68,
    overscan: 5,
  });

  return (
    <div className="max-w-5xl">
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
            {isEmergency ? "DARURAT" : "Aman"}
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
        <h2 className="text-base font-semibold text-zinc-400 mb-6">Daftar Penghuni Saat Ini</h2>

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
              Evakuasi Aman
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
                    />
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-10 text-center text-zinc-500 text-sm">
              Gedung kosong.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}