import type { ReactNode } from "react";

interface DashboardCardProps {
  title: string;
  value: string | number;
  icon?: ReactNode;
  status?: 'normal' | 'warning' | 'danger' | 'success';
  subtitle?: string;
}

export function DashboardCard({ title, value, icon, status = 'normal', subtitle }: DashboardCardProps) {
  const getValueColor = () => {
    switch (status) {
      case 'success': return 'text-green-500';
      case 'danger': return 'text-red-500';
      case 'warning': return 'text-yellow-500';
      default: return 'text-white';
    }
  };

  return (
    <div className="bg-[#2d3d52] rounded-2xl p-6 border border-slate-700/50">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="text-slate-400 text-sm mb-2">{title}</div>
          <div className={`text-2xl font-bold ${getValueColor()}`}>{value}</div>
          {subtitle && (
            <div className="text-slate-500 text-xs mt-2">{subtitle}</div>
          )}
        </div>
        {icon && (
          <div className={status === 'danger' ? 'text-red-500' : status === 'success' ? 'text-green-500' : 'text-slate-400'}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}