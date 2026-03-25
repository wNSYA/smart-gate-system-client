import { 
  LayoutGrid, 
  AlertTriangle, 
  Camera, 
  ShieldCheck, 
  Monitor, 
  Volume2, 
  Wifi, 
  Zap, 
  FileText,
  ChevronDown,
  ChevronRight
} from "lucide-react";
import { useState } from "react";

export function Sidebar() {
  const [isAccessControlOpen, setIsAccessControlOpen] = useState(true);

  return (
    <div className="w-[280px] h-full bg-[#1e2a3a] flex flex-col">
      {/* Logo */}
      <div className="p-4 flex items-center gap-2">
        <div className="w-8 h-8 bg-red-600 rounded-lg flex items-center justify-center">
          <div className="w-4 h-4 bg-white rounded"></div>
        </div>
        <span className="text-red-500 text-xl font-bold">SPOT</span>
      </div>

      {/* User Profile */}
      <div className="px-4 py-3 flex items-center gap-2">
        <div className="w-10 h-10 bg-slate-600 rounded-full flex items-center justify-center text-white text-sm font-semibold">
          AS
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-white text-sm font-semibold truncate">Admin SPOT</div>
          <div className="text-slate-400 text-xs">Admin</div>
        </div>
        <button className="px-3 py-1 border border-red-500 text-red-500 rounded text-xs hover:bg-red-500/10">
          Keluar
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <a
          href="#"
          className="flex items-center gap-2 px-3 py-2 text-slate-300 hover:bg-slate-700/50 rounded-lg transition-colors text-sm"
        >
          <LayoutGrid className="w-4 h-4 flex-shrink-0" />
          <span>Dashboard</span>
        </a>
        
        <a
          href="#"
          className="flex items-center gap-2 px-3 py-2 text-slate-300 hover:bg-slate-700/50 rounded-lg transition-colors text-xs"
        >
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>Sistem Alarm Kebencanaan & Pemberitahuan Massal</span>
        </a>

        <a
          href="#"
          className="flex items-center gap-2 px-3 py-2 text-slate-300 hover:bg-slate-700/50 rounded-lg transition-colors text-sm"
        >
          <Camera className="w-4 h-4 flex-shrink-0" />
          <span>Sistem Kamera Pengawas</span>
        </a>

        {/* Sistem Kontrol Akses with submenu */}
        <div>
          <button
            onClick={() => setIsAccessControlOpen(!isAccessControlOpen)}
            className="w-full flex items-center gap-2 px-3 py-2 text-slate-300 hover:bg-slate-700/50 rounded-lg transition-colors text-sm"
          >
            <ShieldCheck className="w-4 h-4 flex-shrink-0" />
            <span className="flex-1 text-left">Sistem Kontrol Akses</span>
            {isAccessControlOpen ? (
              <ChevronDown className="w-4 h-4 flex-shrink-0" />
            ) : (
              <ChevronRight className="w-4 h-4 flex-shrink-0" />
            )}
          </button>
          
          {/* Submenu */}
          {isAccessControlOpen && (
            <div className="ml-4 mt-1 space-y-1">
              <a
                href="#"
                className="flex items-center gap-2 px-3 py-2 bg-red-600 text-white rounded-lg text-sm"
              >
                <div className="w-1.5 h-1.5 bg-white rounded-full flex-shrink-0"></div>
                <span>Kondisi Darurat</span>
              </a>
            </div>
          )}
        </div>

        <a
          href="#"
          className="flex items-center gap-2 px-3 py-2 text-slate-300 hover:bg-slate-700/50 rounded-lg transition-colors text-xs"
        >
          <Monitor className="w-4 h-4 flex-shrink-0" />
          <span>Sistem Distribusi Video dan Papan Informasi Digital</span>
        </a>

        <a
          href="#"
          className="flex items-center gap-2 px-3 py-2 text-slate-300 hover:bg-slate-700/50 rounded-lg transition-colors text-sm"
        >
          <Volume2 className="w-4 h-4 flex-shrink-0" />
          <span>Sistem Audio Visual</span>
        </a>

        <a
          href="#"
          className="flex items-center gap-2 px-3 py-2 text-slate-300 hover:bg-slate-700/50 rounded-lg transition-colors text-xs"
        >
          <Wifi className="w-4 h-4 flex-shrink-0" />
          <span>Sistem Jaringan Akses Kabel dan Antena Terdistribusi</span>
        </a>

        <a
          href="#"
          className="flex items-center gap-2 px-3 py-2 text-slate-300 hover:bg-slate-700/50 rounded-lg transition-colors text-sm"
        >
          <Zap className="w-4 h-4 flex-shrink-0" />
          <span>Sistem Kelistrikan</span>
        </a>

        <a
          href="#"
          className="flex items-center gap-2 px-3 py-2 text-slate-300 hover:bg-slate-700/50 rounded-lg transition-colors text-sm"
        >
          <FileText className="w-4 h-4 flex-shrink-0" />
          <span>Sistem Persyaratan</span>
        </a>
      </nav>
    </div>
  );
}