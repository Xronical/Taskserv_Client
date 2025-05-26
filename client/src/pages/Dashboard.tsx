import React, { useEffect, useState } from 'react';
import DashboardMetricCard from '../components/DashboardMetricCard';
import { api } from '../utils/apiConfig';
import { Button } from '../components/Button';

const DashboardPage: React.FC = () => {  interface Metrics {
    totalClients: number;
    openJobs: number;
    overdueInvoices: number;
    estimatesPending: number;
    details?: {
      inProgress: number;
      pending: number;
      waitingOnParts: number;
      awaitingApproval: number;
      unscheduled: number;
    };
  }

  const [metrics, setMetrics] = useState<Metrics>({
    totalClients: 0,
    openJobs: 0,
    overdueInvoices: 0,
    estimatesPending: 0,
  });
  const [recentJobs, setRecentJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const fetchMetrics = async () => {
      setLoading(true);
      setError(null);
      try {        const [clientsRes, jobsRes, recentJobsRes] = await Promise.all([
          api.get('/clients'),
          api.get('/jobs/metrics'),
          api.get('/jobs?limit=10&sort=-createdAt&include=client'),
        ]);        
        
        // Access the data correctly from the response
        const jobMetrics = jobsRes.data.data || {};
        const clientsData = clientsRes.data.data || [];

        setMetrics({
          totalClients: clientsData.length,
          openJobs: jobMetrics.openJobs || 0,
          overdueInvoices: jobMetrics.overdueInvoices || 0,
          estimatesPending: jobMetrics.estimatesPending || 0,
          details: jobMetrics.details || {
            inProgress: 0,
            pending: 0,
            waitingOnParts: 0,
            awaitingApproval: 0,
            unscheduled: 0
          }
        });
        setRecentJobs(recentJobsRes.data.data?.slice(0, 10) || []);
      } catch (err: any) {
        setError('Failed to load dashboard metrics.');
      } finally {
        setLoading(false);
      }
    };
    fetchMetrics();
  }, []);

  return (
    <div className="p-4 md:p-8">
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>
      {error && (
        <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md">{error}</div>
      )}      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <DashboardMetricCard title="Total Clients" value={metrics.totalClients} colorClass="text-blue-600" />
        <DashboardMetricCard title="Open Jobs" value={metrics.openJobs} colorClass="text-green-600" />
        <DashboardMetricCard title="Overdue Invoices" value={metrics.overdueInvoices} colorClass="text-red-600" />
        <DashboardMetricCard title="Estimates Pending" value={metrics.estimatesPending} colorClass="text-yellow-600" />
      </div>

      {/* Job Status Breakdown */}
      <div className="bg-white rounded-lg shadow p-4 mb-8">
        <h2 className="text-lg font-semibold mb-4">Job Status Breakdown</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="text-2xl font-bold text-blue-600">{metrics.details?.inProgress || 0}</div>
            <div className="text-sm text-gray-600">In Progress</div>
          </div>
          <div className="bg-yellow-50 p-4 rounded-lg">
            <div className="text-2xl font-bold text-yellow-600">{metrics.details?.pending || 0}</div>
            <div className="text-sm text-gray-600">Pending</div>
          </div>
          <div className="bg-purple-50 p-4 rounded-lg">
            <div className="text-2xl font-bold text-purple-600">{metrics.details?.waitingOnParts || 0}</div>
            <div className="text-sm text-gray-600">Waiting on Parts</div>
          </div>
          <div className="bg-orange-50 p-4 rounded-lg">
            <div className="text-2xl font-bold text-orange-600">{metrics.details?.awaitingApproval || 0}</div>
            <div className="text-sm text-gray-600">Awaiting Approval</div>
          </div>
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="text-2xl font-bold text-gray-600">{metrics.details?.unscheduled || 0}</div>
            <div className="text-sm text-gray-600">Unscheduled</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="md:col-span-2 bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Recent Activity</h2>
            <Button size="sm" variant="secondary" onClick={() => window.location.href = '/jobs'}>View All Jobs</Button>
          </div>
          {loading ? (
            <div className="text-center text-gray-500 py-8">Loading recent jobs...</div>
          ) : recentJobs.length === 0 ? (
            <div className="text-center text-gray-500 py-8">No recent jobs found.</div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {recentJobs.map((job) => (
                <li key={job.id} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <span className="font-medium text-blue-700">{job.title}</span>
                    <span className="ml-2 text-xs text-gray-500">{job.client?.name ? `for ${job.client.name}` : ''}</span>
                  </div>
                  <div className="text-xs text-gray-500 mt-1 sm:mt-0">
                    {job.createdAt ? new Date(job.createdAt).toLocaleString() : ''}
                  </div>
                </li>
              ))}            </ul>
          )}
        </div>
          {/* Revenue/finance widget could be added here */}
      </div>
    </div>
  );
};

export default DashboardPage;
