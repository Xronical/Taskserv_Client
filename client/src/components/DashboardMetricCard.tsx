import React from 'react';
import { LucideIcon } from 'lucide-react';

interface DashboardMetricCardProps {
  title: string;
  value: React.ReactNode;
  colorClass?: string;
  icon?: LucideIcon;
  trend?: {
    value: string;
    isPositive: boolean;
  };
  description?: string;
}

const DashboardMetricCard: React.FC<DashboardMetricCardProps> = ({ 
  title, 
  value, 
  colorClass, 
  icon: Icon,
  trend,
  description 
}) => (
  <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-lg transition-all duration-300 group">
    <div className="flex items-center justify-between mb-4">
      {Icon && (
        <div className="p-3 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg group-hover:scale-105 transition-transform duration-200">
          <Icon className="w-6 h-6 text-blue-600" />
        </div>
      )}
      {trend && (
        <span className={`text-sm font-semibold px-2 py-1 rounded-full ${
          trend.isPositive 
            ? 'text-green-700 bg-green-100' 
            : 'text-red-700 bg-red-100'
        }`}>
          {trend.isPositive ? '+' : ''}{trend.value}
        </span>
      )}
    </div>
    
    <div className="space-y-1">
      <h3 className="text-sm font-medium text-gray-600 uppercase tracking-wide">{title}</h3>
      <div className={`text-3xl font-bold transition-colors duration-200 ${colorClass || 'text-gray-900'}`}>
        {value}
      </div>
      {description && (
        <p className="text-sm text-gray-500 mt-2">{description}</p>
      )}
    </div>
  </div>
);

export default DashboardMetricCard;
