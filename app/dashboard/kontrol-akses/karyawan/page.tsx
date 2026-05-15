import { Building2, Shield, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";

// ─── Types & Data ────────────────────────────────────────────────────────────
type GateStatus = "Normal" | "Darurat" | "Offline";

interface Gate {
  id: number;
  name: string;
  status: GateStatus;
}

const gates: Gate[] = [
  { id: 1, name: "Gerbang 1", status: "Normal" },
  { id: 2, name: "Gerbang 2", status: "Normal" },
  { id: 3, name: "Gerbang 3", status: "Normal" },
  { id: 4, name: "Gerbang 4", status: "Normal" },
];

function statusDotClass(status: GateStatus) { /* ... keep your existing logic */ }
function statusBadgeClass(status: GateStatus) { /* ... keep your existing logic */ }

function GateRow({ gate }: { gate: Gate }) {
  return (
    <div className="flex items-center justify-between rounded-xl bg-[#1e2a3b] px-5 py-4">
      <div className="flex items-center gap-3">
        <span className={`h-3 w-3 flex-shrink-0 rounded-full ${statusDotClass(gate.status)}`} />
        <span className="text-sm font-semibold text-white">{gate.name}</span>
      </div>
      <Badge className={`rounded-md px-4 py-1 text-xs font-bold ${statusBadgeClass(gate.status)}`}>
        {gate.status}
      </Badge>
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────
export default function KondisiDaruratPage() {
  return (
    <>
      {/* Stat cards */}
      <div className="mb-4 grid grid-cols-2 gap-4">
        {/* Status Gedung */}
        <div className="rounded-2xl bg-[#1a2233] p-6">
          <div className="mb-6 flex items-start justify-between">
            <p className="text-base font-semibold text-emerald-400">Status Gedung</p>
            <Building2 className="h-6 w-6 text-emerald-400" strokeWidth={1.5} />
          </div>
          <p className="text-5xl font-bold text-emerald-400">Normal</p>
        </div>

        {/* Okupansi */}
        <div className="rounded-2xl bg-[#1a2233] p-6">
          <div className="mb-6 flex items-start justify-between">
            <p className="text-base font-semibold text-zinc-400">Okupansi</p>
            <Users className="h-6 w-6 text-zinc-400" strokeWidth={1.5} />
          </div>
          <p className="text-5xl font-bold text-white">42</p>
        </div>
      </div>

      {/* Status Gerbang */}
      <div className="rounded-2xl bg-[#1a2233] p-6">
        <div className="mb-6 flex items-start justify-between">
          <p className="text-base font-semibold text-zinc-400">Status Gerbang</p>
          <Shield className="h-6 w-6 text-emerald-400" strokeWidth={1.5} />
        </div>

        <div className="flex flex-col gap-3">
          {gates.map((gate) => (
            <GateRow key={gate.id} gate={gate} />
          ))}
        </div>
      </div>
    </>
  );
}