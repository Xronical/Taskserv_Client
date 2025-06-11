import React from 'react';
import { Card } from '../components/Card';
import { useHistory } from 'react-router-dom';

interface ReportCardProps {
  title: string;
  icon: string;
  onClick: () => void;
}

const ReportCard: React.FC<ReportCardProps> = ({ title, icon, onClick }) => {
  return (
    <div 
      className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200 cursor-pointer border border-gray-100" 
      onClick={onClick}
    >
      <div className="flex items-center justify-between p-4">
        <h3 className="text-base font-medium text-gray-700">{title}</h3>
        <div className="text-gray-400 text-xl">{icon}</div>
      </div>
    </div>
  );
};

const Reports: React.FC = () => {
  const history = useHistory();
  // Reports data based on the reference image
  const reportsData = [
    // First column
    { id: 'jobs', title: 'Jobs', icon: '🔧', path: '/reports/jobs' },
    { id: 'job-statistics', title: 'Job Statistics', icon: '📊', path: '/reports/job-statistics' },
    { id: 'activity', title: 'Activity', icon: '👤', path: '/reports/activity' },
    { id: 'timesheets', title: 'Timesheets', icon: '⏱️', path: '/reports/timesheets' },
    { id: 'tax', title: 'Tax', icon: '%', path: '/reports/tax' },
    { id: 'equipment', title: 'Equipment', icon: '🔌', path: '/reports/equipment' },
    
    // Second column
    { id: 'sales', title: 'Sales', icon: '📃', path: '/reports/sales' },
    { id: 'leads', title: 'Leads Report', icon: '📋', path: '/reports/leads' },
    { id: 'estimates', title: 'Estimates', icon: '📎', path: '/reports/estimates' },
    { id: 'items', title: 'Items and services', icon: '⋮', path: '/reports/items' },
    { id: 'call-tracking', title: 'Call Tracking', icon: '📞', path: '/reports/call-tracking' },
    { id: 'commissions', title: 'Commissions (Legacy)', icon: '📊', path: '/reports/commissions' },
      // Third column
    { id: 'tips', title: 'Tips', icon: '💰', path: '/reports/tips' },
    { id: 'payments', title: 'Payments', icon: '💳', path: '/reports/payment' },
    { id: 'invoices', title: 'Invoices', icon: '📄', path: '/reports/invoices' },
    { id: 'website-requests', title: 'Website requests', icon: '🌐', path: '/reports/website-requests' },
    { id: 'tasks', title: 'Tasks', icon: '✓', path: '/reports/tasks' },
<<<<<<< HEAD
  ];  const handleReportClick = (path: string) => {
    // Check if it's one of the implemented report paths
    if (path === '/reports/tax' || path === '/reports/payment' || path === '/reports/sales' || path === '/reports/items' || path === '/reports/activity') {
=======
  ];  const handleReportClick = (path: string) => {    // Check if it's one of the implemented report paths
    if (path === '/reports/tax' || path === '/reports/payment' || path === '/reports/sales' || path === '/reports/items') {
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
      history.push(path);
    } else {
      // For other reports that aren't yet implemented
      alert(`Navigating to ${path} - This feature is coming soon!`);
    }
  };return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6">
<<<<<<< HEAD
        <h1 className="text-xl font-medium text-gray-700">TaskServ reports</h1>
=======
        <h1 className="text-xl font-medium text-gray-700">Workiz reports</h1>
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {reportsData.map((report) => (
          <ReportCard
            key={report.id}
            title={report.title}
            icon={report.icon}
            onClick={() => handleReportClick(report.path)}
          />
        ))}
      </div>
    </div>
  );
};

export default Reports;