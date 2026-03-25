import { Search, Mail, Bell, ChevronDown, Menu } from "lucide-react";

export function Header() {
  return (
    <div className="h-[70px] bg-[#1e2a3a] border-b border-slate-700 flex items-center px-6 gap-4">
      <button className="text-white hover:bg-slate-700/50 p-2 rounded">
        <Menu className="w-5 h-5" />
      </button>

      {/* Search */}
      <div className="flex-1 max-w-md">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search"
            className="w-full bg-[#2d3d52] text-white text-sm placeholder-slate-400 pl-10 pr-4 py-2 rounded-lg border border-transparent focus:border-slate-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-4 ml-auto">
        <button className="flex flex-col items-center text-white hover:text-slate-300">
          <Mail className="w-5 h-5" />
          <span className="text-[10px] mt-0.5 flex items-center gap-1">
            Message
            <ChevronDown className="w-2.5 h-2.5" />
          </span>
        </button>

        <button className="flex flex-col items-center text-white hover:text-slate-300">
          <Bell className="w-5 h-5" />
          <span className="text-[10px] mt-0.5 flex items-center gap-1">
            Notification
            <ChevronDown className="w-2.5 h-2.5" />
          </span>
        </button>

        <div className="flex items-center gap-2">
          <div className="w-9 h-9 bg-slate-600 rounded-full flex items-center justify-center text-white text-sm font-semibold">
            AS
          </div>
          <button className="flex items-center gap-1 text-white hover:text-slate-300">
            <span className="text-sm">Admin SPOT</span>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}