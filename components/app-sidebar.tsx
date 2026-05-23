"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  ChevronDown,
  LayoutDashboard,
  Shield,
  TriangleAlert,
} from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";

export function AppSidebar() {
  const pathname = usePathname();
  
  const isAccessRoute = pathname.startsWith("/dashboard/kontrol-akses");

  return (
    <Sidebar className="border-r-0 [&>[data-sidebar=sidebar]]:bg-[#131c2b]">
      {/* User profile */}
      <SidebarHeader className="bg-[#131c2b] px-4 py-5">
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10">
            <AvatarFallback className="bg-[#2a3547] text-sm font-bold text-white">
              AS
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-bold text-white">Admin SPOT</p>
            <p className="text-xs text-zinc-400">Admin</p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="bg-[#131c2b]">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {/* Dashboard */}
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={pathname === "/dashboard"}
                  className="text-slate-400 hover:bg-white/5 hover:text-white data-[active=true]:bg-white/10 data-[active=true]:text-white"
                >
                  <Link href="/dashboard">
                    <LayoutDashboard className="h-4 w-4" />
                    <span>Dashboard</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>

              {/* Sistem Alarm */}
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={pathname === "/dashboard/alarm"}
                  className="h-auto items-start py-2 text-slate-400 hover:bg-white/5 hover:text-white data-[active=true]:bg-white/10 data-[active=true]:text-white"
                >
                  <Link href="/dashboard/alarm">
                    <TriangleAlert className="mt-0.5 h-4 w-4 flex-shrink-0" />
                    <span className="leading-snug">
                      Sistem Alarm Kebencanaan
                      <br />& Pemberitahuan Massal
                    </span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>

              {/* Sistem Kontrol Akses – collapsible */}
              <Collapsible defaultOpen={isAccessRoute} className="group/collapsible">
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton className="text-slate-400 hover:bg-white/5 hover:text-white">
                      <Shield className="h-4 w-4" />
                      <span>Sistem Kontrol Akses</span>
                      <ChevronDown className="ml-auto h-4 w-4 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-180" />
                    </SidebarMenuButton>
                  </CollapsibleTrigger>

                  <CollapsibleContent>
                    <SidebarMenuSub className="border-l-[#2a3547]">
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton
                          asChild
                          isActive={pathname === "/dashboard/kontrol-akses/karyawan"}
                          className="text-slate-400 hover:bg-white/5 hover:text-white data-[active=true]:text-white data-[active=true]:font-semibold"
                        >
                          <Link href="/dashboard/kontrol-akses/karyawan">Karyawan</Link>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>

                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton
                          asChild
                          isActive={pathname === "/dashboard/kontrol-akses/tamu"}
                          className="text-slate-400 hover:bg-white/5 hover:text-white data-[active=true]:text-white data-[active=true]:font-semibold"
                        >
                          <Link href="/dashboard/kontrol-akses/tamu">Tamu</Link>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>

                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton
                          asChild
                          isActive={pathname === "/dashboard/kontrol-akses/darurat"}
                          className="text-slate-400 hover:bg-white/5 hover:text-white data-[active=true]:bg-red-600 data-[active=true]:text-white data-[active=true]:font-semibold hover:data-[active=true]:bg-red-700"
                        >
                          <Link href="/dashboard/kontrol-akses/darurat">Kondisi Darurat</Link>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>

                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton
                          asChild
                          isActive={pathname === "/dashboard/kontrol-akses/kontrol-gerbang"}
                          className="text-slate-400 hover:bg-white/5 hover:text-white data-[active=true]:text-white data-[active=true]:font-semibold"
                        >
                          <Link href="/dashboard/kontrol-akses/kontrol-gerbang">Kontrol Gerbang</Link>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    </SidebarMenuSub>
                  </CollapsibleContent>
                </SidebarMenuItem>
              </Collapsible>

            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}