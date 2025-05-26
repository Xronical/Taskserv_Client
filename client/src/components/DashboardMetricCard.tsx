import React from 'react';

interface DashboardMetricCardProps {
  title: string;
  value: React.ReactNode;
  colorClass?: string;
}

const DashboardMetricCard: React.FC<DashboardMetricCardProps> = ({ title, value, colorClass }) => (
  <div className="bg-white p-6 rounded-lg shadow flex flex-col justify-between">
    <h3 className="text-sm font-medium text-gray-500 mb-2">{title}</h3>
    <div className={`text-3xl font-bold ${colorClass || 'text-gray-900'}`}>{value}</div>
  </div>
);

export default DashboardMetricCard;
