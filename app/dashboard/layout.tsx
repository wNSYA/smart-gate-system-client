// app/dashboard/layout.tsx
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider
      style={{
        "--sidebar-background": "#131c2b",
        "--sidebar-foreground": "#94a3b8",
        "--sidebar-accent": "rgba(255,255,255,0.05)",
        "--sidebar-accent-foreground": "#ffffff",
        "--sidebar-border": "transparent",
        "--sidebar-width": "256px",
      } as React.CSSProperties}
    >
      <div className="flex h-screen w-full overflow-hidden bg-[#0f1623] font-sans text-white">
        <AppSidebar />
        <div className="flex flex-1 flex-col overflow-hidden">
          <SiteHeader />
          <main className="flex-1 overflow-y-auto p-6">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}