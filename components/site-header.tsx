"use client";

import { Bell, ChevronDown, Mail, Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function SiteHeader() {
  return (
    <header className="flex h-16 flex-shrink-0 items-center justify-between gap-4 bg-[#131c2b] px-4 border-b border-[#2a3547]">
      {/* Left: logo + trigger + search */}
      <div className="flex items-center gap-3">
        {/* SPOT logo */}
        <div className="flex items-center gap-2 pr-1">
          <div className="flex h-7 w-7 items-center justify-center rounded bg-red-600">
            <span className="text-[10px] font-black text-white">▶</span>
          </div>
          <span className="text-lg font-black tracking-wide text-red-500">SPOT</span>
        </div>

        {/* Sidebar toggle button */}
        <SidebarTrigger className="text-zinc-400 hover:text-white" />

        {/* Search */}
        <div className="relative hidden sm:block">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <Input
            placeholder="Search"
            className="w-56 rounded-full border-0 bg-[#1e2a3b] pl-9 text-sm text-zinc-300 placeholder:text-zinc-500 focus-visible:ring-1 focus-visible:ring-zinc-600"
          />
        </div>
      </div>

      {/* Right: message, notification, avatar */}
      <div className="flex items-center gap-1">
        {/* Message */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="flex flex-col items-center gap-0.5 px-3 py-1 text-zinc-300 hover:text-white hover:bg-white/5"
            >
              <Mail className="h-5 w-5" />
              <span className="flex items-center gap-0.5 text-xs">
                Message <ChevronDown className="h-3 w-3" />
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="border-[#2a3547] bg-[#1e2636] text-white">
            <DropdownMenuItem className="hover:bg-white/10 focus:bg-white/10 focus:text-white cursor-pointer">Inbox</DropdownMenuItem>
            <DropdownMenuItem className="hover:bg-white/10 focus:bg-white/10 focus:text-white cursor-pointer">Sent</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Notification */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="flex flex-col items-center gap-0.5 px-3 py-1 text-zinc-300 hover:text-white hover:bg-white/5"
            >
              <Bell className="h-5 w-5" />
              <span className="flex items-center gap-0.5 text-xs">
                Notification <ChevronDown className="h-3 w-3" />
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="border-[#2a3547] bg-[#1e2636] text-white">
            <DropdownMenuItem className="hover:bg-white/10 focus:bg-white/10 focus:text-white cursor-pointer">All Notifications</DropdownMenuItem>
            <DropdownMenuItem className="hover:bg-white/10 focus:bg-white/10 focus:text-white cursor-pointer">Mark all as read</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Avatar */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="flex items-center gap-1 rounded-full px-2 py-1 text-zinc-300 hover:text-white hover:bg-white/5"
            >
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-[#2a3547] text-xs font-bold text-white">
                  AS
                </AvatarFallback>
              </Avatar>
              <ChevronDown className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="border-[#2a3547] bg-[#1e2636] text-white">
            <DropdownMenuItem className="hover:bg-white/10 focus:bg-white/10 focus:text-white cursor-pointer">Profile</DropdownMenuItem>
            <DropdownMenuItem className="hover:bg-white/10 focus:bg-white/10 focus:text-white cursor-pointer">Settings</DropdownMenuItem>
            <DropdownMenuItem className="text-red-400 focus:bg-white/10 focus:text-red-400 cursor-pointer">Logout</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}