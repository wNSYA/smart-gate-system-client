"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import {
  Shield,
  Wifi,
  WifiOff,
  Loader2,
  TriangleAlert,
  ArrowDownToLine,
  ArrowUpFromLine,
  ChevronDown,
  DoorOpen,
  DoorClosed,
  History,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { io, Socket } from "socket.io-client";

// ─── Environment ──────────────────────────────────────────────────────────────
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

const WS_URL = (() => {
  const raw = process.env.NEXT_PUBLIC_WS_URL ?? API_URL;
  try {
    const { origin } = new URL(raw);
    return origin;
  } catch {
    return raw;
  }
})();

// ─── Auth Helper ─────────────────────────────────────────────────────────────
function getToken(): string {
  if (typeof window === "undefined") return "";
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith("token="));
  if (!match) return "";
  try {
    return decodeURIComponent(match.split("=").slice(1).join("="));
  } catch {
    return match.split("=").slice(1).join("=");
  }
}

function authHeaders(): HeadersInit {
  const token = getToken();
  if (!token) {
    console.warn("[auth] No token cookie found — request will likely 401.");
  }
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

// ─── Types ────────────────────────────────────────────────────────────────────
type GateAction = "open" | "close" | "alwaysOpen" | "alwaysClosed";

interface Gate {
  id: string;
  device_id: string;
  name: string;
  isOnline: boolean;
  displayStatus: string;
  lastSyncedAt: string | null;
  direction: "IN" | "OUT";
}

interface GateLog {
  serialNo: string;
  time: string;
  minor: number;
  person?: { name: string };
  gate?: { name: string };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function gateDotClass(gate: Gate) {
  return gate.isOnline
    ? "bg-emerald-500 shadow-[0_0_6px_2px_rgba(52,211,153,0.45)]"
    : "bg-red-500 shadow-[0_0_6px_2px_rgba(239,68,68,0.45)]";
}

function gateBadgeClass(gate: Gate) {
  return gate.isOnline
    ? "bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/20"
    : "bg-red-500/15 text-red-400 hover:bg-red-500/20";
}

function formatDisplayStatus(raw: string): string {
  return raw
    .replace("ONLINE (", "Online · ")
    .replace(")", "")
    .replace("OFFLINE", "Offline");
}

function formatTime(dateString: string) {
  return new Date(dateString).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

// ─── Components ───────────────────────────────────────────────────────────────
function WsIndicator({ connected }: { connected: boolean }) {
  return (
    <div
      className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
        connected
          ? "bg-emerald-500/10 text-emerald-400"
          : "bg-red-500/10 text-red-400"
      }`}
    >
      {connected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
      {connected ? "Live" : "Disconnected"}
    </div>
  );
}

function GateRow({
  gate,
  onCommand,
  commandLoading,
}: {
  gate: Gate;
  onCommand: (id: string, action: GateAction) => void;
  commandLoading: string | null;
}) {
  // 1. Changed command loading check to use gate.id
  const isLoading = commandLoading === gate.id;

  return (
    <div className="flex items-center justify-between rounded-xl bg-[#1e2a3b] px-5 py-4">
      <div className="flex items-center gap-3">
        <span className={`h-3 w-3 flex-shrink-0 rounded-full ${gateDotClass(gate)}`} />
        <div className="flex flex-col">
          <span className="text-sm font-semibold text-white">{gate.name}</span>
          {gate.lastSyncedAt ? (
            <span className="text-[11px] text-zinc-500">
              Sync:{" "}
              {new Date(gate.lastSyncedAt).toLocaleTimeString("id-ID", {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              })}
            </span>
          ) : (
            <span className="text-[11px] text-zinc-600">Belum tersinkronisasi</span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Badge className="flex items-center gap-1 rounded-md bg-[#2a3547] px-2 py-1 text-[11px] font-medium text-zinc-400 hover:bg-[#2a3547]">
          {gate.direction === "IN" ? (
            <ArrowDownToLine className="h-3 w-3" />
          ) : (
            <ArrowUpFromLine className="h-3 w-3" />
          )}
          {gate.direction}
        </Badge>

        <Badge className={`rounded-md px-3 py-1 text-xs font-bold ${gateBadgeClass(gate)}`}>
          {formatDisplayStatus(gate.displayStatus)}
        </Badge>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              size="sm"
              variant="ghost"
              disabled={isLoading}
              className="h-7 w-7 p-0 text-zinc-400 hover:bg-white/10 hover:text-white disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="border-[#2a3547] bg-[#1e2636] text-white">
            {/* 2. Passed gate.id instead of gate.device_id to all onCommand callbacks */}
            <DropdownMenuItem
              className="cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-white"
              onClick={() => onCommand(gate.id, "open")}
            >
              Buka Gerbang
            </DropdownMenuItem>
            <DropdownMenuItem
              className="cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-white"
              onClick={() => onCommand(gate.id, "close")}
            >
              Tutup Gerbang
            </DropdownMenuItem>
            <DropdownMenuItem
              className="cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-white"
              onClick={() => onCommand(gate.id, "alwaysOpen")}
            >
              Selalu Terbuka
            </DropdownMenuItem>
            <DropdownMenuItem
              className="cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-white"
              onClick={() => onCommand(gate.id, "alwaysClosed")}
            >
              Selalu Tertutup
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

function GateLogRow({ log }: { log: GateLog }) {
  let badgeLabel = "Unknown Event";
  let badgeColor = "bg-zinc-600/30 text-zinc-300";
  let iconBg = "bg-zinc-500/15";
  let Icon = DoorClosed;
  let iconColor = "text-zinc-400";
  
  switch (log.minor) {
    case 21:
      badgeLabel = "Gerbang Terbuka (Fisik)";
      badgeColor = "bg-blue-500/20 text-blue-400";
      iconBg = "bg-blue-500/15";
      Icon = DoorOpen;
      iconColor = "text-blue-400";
      break;
    case 22:
      badgeLabel = "Gerbang Tertutup (Fisik)";
      break;
    case 1024: // 0x400
      badgeLabel = "Buka Gerbang (Remote)";
      badgeColor = "bg-emerald-500/20 text-emerald-400";
      iconBg = "bg-emerald-500/15";
      Icon = DoorOpen;
      iconColor = "text-emerald-400";
      break;
    case 1025: // 0x401
      badgeLabel = "Tutup Gerbang (Remote)";
      badgeColor = "bg-orange-500/20 text-orange-400";
      iconBg = "bg-orange-500/15";
      Icon = DoorClosed;
      iconColor = "text-orange-400";
      break;
    case 1026: // 0x402
      badgeLabel = "Selalu Terbuka (Remote)";
      badgeColor = "bg-purple-500/20 text-purple-400";
      iconBg = "bg-purple-500/15";
      Icon = DoorOpen;
      iconColor = "text-purple-400";
      break;
    case 1027: // 0x403
      badgeLabel = "Selalu Tertutup (Remote)";
      badgeColor = "bg-red-500/20 text-red-400";
      iconBg = "bg-red-500/15";
      Icon = DoorClosed;
      iconColor = "text-red-400";
      break;
  }

  return (
    <div className="flex items-center justify-between rounded-xl bg-[#1e2a3b] px-5 py-4 h-full">
      <div className="flex items-center gap-4">
        <div className={`flex h-10 w-10 items-center justify-center rounded-full ${iconBg}`}>
          <Icon className={`h-5 w-5 ${iconColor}`} />
        </div>
          <div className="flex flex-col justify-center">
          <span className="text-sm font-semibold text-white">
            {log.gate?.name || "Unknown Gate"}
          </span>
          {/* Only render this span if a person's name actually exists */}
          {log.person?.name && (
            <span className="text-xs text-zinc-400 mt-0.5">
              Oleh: {log.person.name}
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-col items-end gap-1">
        <Badge className={`border-none ${badgeColor}`}>
          {badgeLabel}
        </Badge>
        <span className="text-xs text-zinc-500">{formatTime(log.time)}</span>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function GateStatusPage() {
  // Gate Status State
  const [gates, setGates] = useState<Gate[]>([]);
  const [gatesLoading, setGatesLoading] = useState(true);
  const [gatesError, setGatesError] = useState<string | null>(null);
  const [commandLoading, setCommandLoading] = useState<string | null>(null);
  const [commandError, setCommandError] = useState<string | null>(null);
  
  // WebSocket State
  const [wsConnected, setWsConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  // Gate Logs State
  const [logs, setLogs] = useState<GateLog[]>([]);
  const [logsLoading, setLogsLoading] = useState(true);
  const [isFetchingNextPage, setIsFetchingNextPage] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMoreLogs, setHasMoreLogs] = useState(false);
  const parentRef = useRef<HTMLDivElement>(null);

  // ── 1. Fetch initial gate statuses ──
  useEffect(() => {
    async function fetchStatuses() {
      setGatesLoading(true);
      setGatesError(null);
      try {
        const res = await fetch(`${API_URL}/gate-monitor/status`, {
          headers: authHeaders(),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: Gate[] = await res.json();
        setGates(data);
      } catch (err) {
        setGatesError(
          err instanceof Error ? err.message : "Gagal memuat status gerbang."
        );
      } finally {
        setGatesLoading(false);
      }
    }
    fetchStatuses();
  }, []);

  // ── 2. Fetch Gate Logs (Infinite Scroll) ──
  const fetchLogs = useCallback(async (cursor?: string) => {
    try {
      const url = new URL(`${API_URL}/gate-monitor/logs/scroll`);
      url.searchParams.append("limit", "20");
      if (cursor) url.searchParams.append("cursor", cursor);

      const res = await fetch(url.toString(), { headers: authHeaders() });
      if (!res.ok) throw new Error("Failed to fetch logs");
      
      const json = await res.json();
      
      if (cursor) {
        setLogs((prev) => [...prev, ...json.data]);
      } else {
        setLogs(json.data);
      }
      
      setNextCursor(json.meta.next_cursor);
      setHasMoreLogs(json.meta.has_more);
    } catch (err) {
      console.error("Fetch logs error:", err);
    } finally {
      setLogsLoading(false);
      setIsFetchingNextPage(false);
    }
  }, []);

  // Initial Logs Fetch
  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  // Handle Scroll to load more
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    // Trigger fetch if scrolled within 100px of the bottom
    if (scrollHeight - scrollTop <= clientHeight + 100 && hasMoreLogs && !isFetchingNextPage) {
      setIsFetchingNextPage(true);
      fetchLogs(nextCursor!);
    }
  };

  // ── 3. WebSocket connection ──
  useEffect(() => {
    const socket = io(WS_URL, {
      extraHeaders: { Authorization: `Bearer ${getToken()}` },
      transports: ["polling", "websocket"],
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });
    socketRef.current = socket;

    socket.on("connect", () => setWsConnected(true));
    socket.on("disconnect", () => setWsConnected(false));
    socket.on("connect_error", () => setWsConnected(false));

    socket.on("gate_status_updated", (payload: Gate[]) => {
      if (Array.isArray(payload) && payload.length > 0) {
        setGates(payload);
      }
    });

    // ── NEW: Listen for new gate logs ──
    socket.on("new_gate_log", (newLog: GateLog) => {
      setLogs((prevLogs) => {
        // Prevent duplicates in case the socket fires twice for the same event
        if (prevLogs.some((log) => log.serialNo === newLog.serialNo)) {
          return prevLogs;
        }
        // Add the new log to the top of the list
        return [newLog, ...prevLogs];
      });
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // ── 4. Send gate command ──
  // 3. Changed parameter name from deviceId to id and updated the fetch URL mapping
  const sendCommand = useCallback(async (id: string, action: GateAction) => {
    setCommandLoading(id);
    setCommandError(null);
    try {
      const res = await fetch(`${API_URL}/gate-control/${id}/command`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ action }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.message ?? `HTTP ${res.status}`);
      }
    } catch (err) {
      setCommandError(
        err instanceof Error ? err.message : "Perintah gagal dikirim."
      );
    } finally {
      setCommandLoading(null);
    }
  }, []);

  // ── 5. Virtualizer Setup ──
  const rowVirtualizer = useVirtualizer({
    count: logs.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 75,
    overscan: 5,
  });

  return (
    <div className="max-w-5xl space-y-4">
      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-white">Status Gerbang</h1>
        <WsIndicator connected={wsConnected} />
      </div>

      {/* ── Command error banner ── */}
      {commandError && (
        <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          <TriangleAlert className="h-4 w-4 flex-shrink-0" />
          {commandError}
          <button
            className="ml-auto text-red-400/60 hover:text-red-400"
            onClick={() => setCommandError(null)}
          >
            ✕
          </button>
        </div>
      )}

      {/* ── Gate list ── */}
      <div className="rounded-2xl bg-[#1a2233] p-6">
        <div className="mb-6 flex items-start justify-between">
          <p className="text-base font-semibold text-zinc-400">Kendali & Status Gerbang</p>
          <Shield className="h-6 w-6 text-emerald-400" strokeWidth={1.5} />
        </div>

        {gatesLoading ? (
          <div className="flex items-center justify-center py-10 text-zinc-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Memuat status gerbang…
          </div>
        ) : gatesError ? (
          <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
            <TriangleAlert className="h-4 w-4 flex-shrink-0" />
            {gatesError}
            <button
              className="ml-auto underline"
              onClick={() => window.location.reload()}
            >
              Coba lagi
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {gates.map((gate) => (
              <GateRow
                key={gate.id}
                gate={gate}
                onCommand={sendCommand}
                commandLoading={commandLoading}
              />
            ))}
          </div>
        )}
      </div>

      {/* ── Gate Logs List ── */}
      <div className="rounded-2xl bg-[#1a2233] p-6">
        <div className="mb-6 flex items-start justify-between">
          <p className="text-base font-semibold text-zinc-400">Log Aktivitas Gerbang</p>
          <History className="h-6 w-6 text-blue-400" strokeWidth={1.5} />
        </div>

        <div 
          ref={parentRef} 
          onScroll={handleScroll}
          className="max-h-[450px] overflow-y-auto pr-2"
        >
          {logsLoading ? (
            <div className="flex justify-center py-10 text-zinc-500">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : logs.length > 0 ? (
            <div
              style={{
                height: `${rowVirtualizer.getTotalSize()}px`,
                width: '100%',
                position: 'relative',
              }}
            >
              {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                const log = logs[virtualRow.index];
                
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
                    <GateLogRow log={log} />
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-10 text-center text-zinc-500 text-sm">
              Tidak ada log aktivitas gerbang.
            </div>
          )}
          
          {/* Bottom loading indicator for infinite scroll */}
          {isFetchingNextPage && (
            <div className="flex justify-center py-4">
              <Loader2 className="h-4 w-4 animate-spin text-zinc-500" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}