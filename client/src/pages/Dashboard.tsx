import React, { useEffect, useState } from 'react';
import { useHistory } from 'react-router-dom';
import { api } from '../utils/apiConfig';
import { formatCurrency } from '../utils/formatters';
import { 
  Settings, 
  BarChart3, 
  PlusCircle, 
  Filter, 
  Calendar, 
  Users, 
  Briefcase,
  TrendingUp,
  AlertTriangle,
  Clock,
  DollarSign,
  RefreshCw
} from 'lucide-react';
import DashboardWidgetDrawer, { WidgetState } from '../components/DashboardWidgetDrawer';
import { LoadingSkeleton, WidgetSkeleton } from '../components/LoadingSkeleton';
import {
  SalesWidget,
  InvoicesWidget,
  TodayWidget,
  RecentActivityWidget,
  TopJobTypesWidget,
  TopSourcesWidget,
  JobsStatusWidget,
  EstimatesWidget
} from '../components/widgets';

// Dashboard page metrics interface
interface Metrics {
  totalClients: number;
  openJobs: number;
  overdueInvoices: number;
  estimatesPending: number;
  totalTaxCollected: number;
  details?: {
    inProgress: number;
    pending: number;
    waitingOnParts: number;
    awaitingApproval: number;
    unscheduled: number;
  };
}

// Define all available widgets
const defaultWidgets: WidgetState[] = [
  { id: 'sales', title: 'Sales', enabled: true },
  { id: 'invoices', title: 'Invoices', enabled: true },
  { id: 'today', title: 'Today', enabled: true },
  { id: 'recentActivity', title: 'Recent Activity', enabled: true },
  { id: 'topJobTypes', title: 'Top Job Types', enabled: true },
  { id: 'topSources', title: 'Top Sources', enabled: true },
  { id: 'jobsStatus', title: 'Jobs Status Summary', enabled: true },
  { id: 'estimates', title: 'Estimates', enabled: true }
];

const DashboardPage: React.FC = () => {
  const history = useHistory();
  
  // State for widget visibility management
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [widgets, setWidgets] = useState<WidgetState[]>(() => {
    // Try to load widget state from localStorage
    const savedWidgets = localStorage.getItem('dashboardWidgets');
    return savedWidgets ? JSON.parse(savedWidgets) : defaultWidgets;
  });

  // State for dashboard data
  const [metrics, setMetrics] = useState<Metrics>({
    totalClients: 0,
    openJobs: 0,
    overdueInvoices: 0,
    estimatesPending: 0,
    totalTaxCollected: 0,
  });
  const [recentJobs, setRecentJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Toggle widget visibility
  const handleWidgetToggle = (widgetId: string) => {
    const updatedWidgets = widgets.map(widget =>
      widget.id === widgetId ? { ...widget, enabled: !widget.enabled } : widget
    );
    setWidgets(updatedWidgets);
    
    // Save to localStorage
    localStorage.setItem('dashboardWidgets', JSON.stringify(updatedWidgets));
  };

  // Refresh a specific widget
  const handleRefreshWidget = (widgetId: string) => {
    console.log(`Refreshing widget: ${widgetId}`);
    // In a real app, you'd fetch data specific to this widget here
  };

  // Fetch dashboard metrics
  const fetchMetrics = async () => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('Fetching dashboard metrics...');
      
      // Fetch metrics one by one with better error handling
      let clientsData: any[] = [];
      let jobMetrics: any = {};
      let recentJobsData: any[] = [];
      
      try {
        const clientsRes = await api.get('/clients');
        clientsData = clientsRes.data.data || [];
        console.log('Successfully fetched clients data:', clientsData.length);
      } catch (clientErr: any) {
        console.error('Error fetching clients:', clientErr?.response?.data || clientErr.message);
      }
      
      try {
        const jobsRes = await api.get('/jobs/metrics');
        jobMetrics = jobsRes.data.data || {};
        console.log('Successfully fetched job metrics:', jobMetrics);
      } catch (metricsErr: any) {
        console.error('Error fetching metrics:', metricsErr?.response?.data || metricsErr.message);
        // Try an alternative endpoint if the first one fails
        try {
          console.log('Attempting to fetch metrics from alternative endpoint...');
          const altJobsRes = await api.get('/jobs');
          // Calculate basic metrics from jobs data
          const jobs = altJobsRes.data.data || [];
          const openJobs = jobs.filter((j: any) => j.status !== 'Completed' && j.status !== 'Cancelled');
          jobMetrics = {
            openJobs: openJobs.length,
            totalJobs: jobs.length,
            details: {
              inProgress: openJobs.filter((j: any) => j.status === 'InProgress').length,
              pending: openJobs.filter((j: any) => j.status === 'Pending').length,
              waitingOnParts: openJobs.filter((j: any) => j.status === 'WaitingOnParts').length,
              awaitingApproval: openJobs.filter((j: any) => j.status === 'AwaitingApproval').length,
              unscheduled: openJobs.filter((j: any) => j.status === 'Unscheduled').length
            }
          };
          console.log('Calculated alternative metrics:', jobMetrics);
        } catch (altErr) {
          console.error('Failed to fetch alternative metrics:', altErr);
        }
      }
      
      try {
        const recentJobsRes = await api.get('/jobs?limit=10&sort=-createdAt&include=client');
        recentJobsData = recentJobsRes.data.data || [];
        console.log('Successfully fetched recent jobs:', recentJobsData.length);
      } catch (jobsErr: any) {
        console.error('Error fetching recent jobs:', jobsErr?.response?.data || jobsErr.message);
      }
      
      setMetrics({
        totalClients: clientsData.length,
        openJobs: jobMetrics.openJobs || 0,
        overdueInvoices: jobMetrics.overdueInvoices || 0,
        estimatesPending: jobMetrics.estimatesPending || 0,
        totalTaxCollected: jobMetrics.totalTaxCollected || 0,
        details: jobMetrics.details || {
          inProgress: 0,
          pending: 0,
          waitingOnParts: 0,
          awaitingApproval: 0,
          unscheduled: 0
        }
      });
      setRecentJobs(recentJobsData.slice(0, 10) || []);
    } catch (err: any) {
      console.error('Dashboard metrics error:', err);
      setError('Failed to load dashboard metrics. Please try refreshing the page.');
    } finally {
      setLoading(false);
    }
  };

  // Global refresh function
  const handleGlobalRefresh = async () => {
    setIsRefreshing(true);
    setLoading(true);
    setError(null);
    
    try {
      // Refresh all data
      await fetchMetrics();
    } catch (error) {
      console.error('Error refreshing dashboard:', error);
      setError('Failed to refresh dashboard data');
    } finally {
      setIsRefreshing(false);
      setLoading(false);
    }
  };

  // Fetch metrics on component mount
  useEffect(() => {
    fetchMetrics();
  }, []);

  // Render widgets based on visibility state
  const renderWidget = (widgetId: string) => {
    const isVisible = widgets.find(w => w.id === widgetId)?.enabled ?? false;
    if (!isVisible) return null;

    const refreshHandler = () => handleRefreshWidget(widgetId);

    switch (widgetId) {
      case 'sales':
        return <SalesWidget onRefresh={refreshHandler} />;
      case 'invoices':
        return <InvoicesWidget onRefresh={refreshHandler} />;
      case 'today':
        return <TodayWidget onRefresh={refreshHandler} />;
      case 'recentActivity':
        return <RecentActivityWidget onRefresh={refreshHandler} />;
      case 'topJobTypes':
        return <TopJobTypesWidget onRefresh={refreshHandler} />;
      case 'topSources':
        return <TopSourcesWidget onRefresh={refreshHandler} />;
      case 'jobsStatus':
        return <JobsStatusWidget onRefresh={refreshHandler} />;      case 'estimates':
        return <EstimatesWidget onRefresh={refreshHandler} />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">      {/* Dashboard Header with improved design */}
      <div className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-40 backdrop-blur-sm bg-white/95">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center space-x-4 animate-slideInFromTop">
              <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg shadow-lg">
                <BarChart3 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text">Dashboard</h1>
                <p className="text-gray-500 mt-1">Welcome back! Here's what's happening today.</p>
              </div>
            </div>
            
            {/* Quick Actions with enhanced styling */}
            <div className="flex items-center space-x-3 animate-slideInFromTop">
              <button 
                onClick={handleGlobalRefresh}
                disabled={isRefreshing}
                className="flex items-center px-3 py-2 bg-green-50 hover:bg-green-100 text-green-700 rounded-lg transition-all duration-200 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
              <button className="flex items-center px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg transition-all duration-200 hover:scale-105">
                <PlusCircle className="w-4 h-4 mr-2" />
                <span className="hidden sm:inline">Quick Add</span>
              </button>              <button 
                onClick={() => history.push('/calendar')}
                className="flex items-center px-3 py-2 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-lg transition-all duration-200 hover:scale-105"
              >
                <Calendar className="w-4 h-4 mr-2" />
                <span className="hidden sm:inline">Schedule</span>
              </button>
              <button
                onClick={() => setIsDrawerOpen(true)}
                className="flex items-center px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-700 transition-all duration-200 hover:scale-105"
                aria-label="Dashboard settings"
              >
                <Settings className="w-4 h-4 mr-2" />
                <span>Widgets</span>
              </button>
            </div>
          </div>
        </div>
      </div>      {/* Main Content */}
      <div className="max-w-screen-2xl mx-auto p-4 sm:p-6">
        {/* Error message with improved styling */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center animate-slideInFromTop">
            <AlertTriangle className="w-5 h-5 text-red-500 mr-3" />
            <div>
              <p className="font-medium">Something went wrong</p>
              <p className="text-sm mt-1">{error}</p>
            </div>
            <button 
              onClick={handleGlobalRefresh}
              className="ml-auto px-3 py-1 bg-red-100 hover:bg-red-200 text-red-700 rounded text-sm transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading state for initial load */}
        {loading && !metrics && (
          <div className="space-y-8">
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <LoadingSkeleton height="h-6" width="w-1" />
                <LoadingSkeleton height="h-6" width="w-32" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                    <div className="flex items-center justify-between mb-3">
                      <LoadingSkeleton height="h-8" width="w-8" />
                      <LoadingSkeleton height="h-4" width="w-12" />
                    </div>
                    <LoadingSkeleton height="h-8" width="w-16" className="mb-2" />
                    <LoadingSkeleton height="h-4" width="w-20" />
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <LoadingSkeleton height="h-6" width="w-1" />
                <LoadingSkeleton height="h-6" width="w-40" />
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
                {[...Array(6)].map((_, i) => (
                  <WidgetSkeleton key={i} />
                ))}
              </div>
            </div>
          </div>
        )}        {/* Key Metrics Overview with enhanced design */}
        {metrics && !loading && (
          <div className="mb-8 animate-slideInFromBottom">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900 flex items-center">
                <div className="w-1 h-6 bg-gradient-to-b from-blue-500 to-indigo-600 rounded-full mr-3"></div>
                Today's Overview
                <TrendingUp className="w-5 h-5 text-green-500 ml-2" />
              </h2>
              <p className="text-sm text-gray-500">Last updated: {new Date().toLocaleTimeString()}</p>
            </div>
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
              <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-4">
                <h3 className="text-lg font-semibold text-white">Quick snapshot of your business metrics</h3>
                <p className="text-blue-100 text-sm">Real-time performance indicators</p>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 stagger-animate">
                  <div className="group bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-xl shadow-sm border border-blue-200 hover:shadow-lg hover:scale-105 transition-all duration-300 cursor-pointer">
                    <div className="flex items-center justify-between">
                      <div className="p-3 bg-blue-500 rounded-xl shadow-lg group-hover:bg-blue-600 transition-colors">
                        <Users className="w-6 h-6 text-white" />
                      </div>
                      <div className="flex items-center space-x-1">
                        <TrendingUp className="w-3 h-3 text-green-600" />
                        <span className="text-xs text-green-600 font-medium">+12%</span>
                      </div>
                    </div>
                    <div className="mt-4">
                      <p className="text-3xl font-bold text-gray-900 group-hover:text-blue-700 transition-colors">{metrics.totalClients}</p>
                      <p className="text-sm text-gray-600 font-medium">Total Clients</p>
                    </div>
                  </div>
                  
                  <div className="group bg-gradient-to-br from-orange-50 to-orange-100 p-4 rounded-xl shadow-sm border border-orange-200 hover:shadow-lg hover:scale-105 transition-all duration-300 cursor-pointer">
                    <div className="flex items-center justify-between">
                      <div className="p-3 bg-orange-500 rounded-xl shadow-lg group-hover:bg-orange-600 transition-colors">
                        <Briefcase className="w-6 h-6 text-white" />
                      </div>
                      <div className="flex items-center space-x-1">
                        {metrics.openJobs > 10 ? (
                          <>
                            <AlertTriangle className="w-3 h-3 text-orange-600" />
                            <span className="text-xs text-orange-600 font-medium">High</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-3 h-3 text-green-600" />
                            <span className="text-xs text-green-600 font-medium">Normal</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="mt-4">
                      <p className="text-3xl font-bold text-gray-900 group-hover:text-orange-700 transition-colors">{metrics.openJobs}</p>
                      <p className="text-sm text-gray-600 font-medium">Open Jobs</p>
                    </div>
                  </div>
                  
                  <div className="group bg-gradient-to-br from-red-50 to-red-100 p-4 rounded-xl shadow-sm border border-red-200 hover:shadow-lg hover:scale-105 transition-all duration-300 cursor-pointer">
                    <div className="flex items-center justify-between">
                      <div className="p-3 bg-red-500 rounded-xl shadow-lg group-hover:bg-red-600 transition-colors">
                        <Calendar className="w-6 h-6 text-white" />
                      </div>
                      <div className="flex items-center space-x-1">
                        {metrics.overdueInvoices > 0 ? (
                          <>
                            <AlertTriangle className="w-3 h-3 text-red-600" />
                            <span className="text-xs text-red-600 font-medium">Alert</span>
                          </>
                        ) : (
                          <>
                            <TrendingUp className="w-3 h-3 text-green-600" />
                            <span className="text-xs text-green-600 font-medium">Good</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="mt-4">
                      <p className="text-3xl font-bold text-gray-900 group-hover:text-red-700 transition-colors">{metrics.overdueInvoices}</p>
                      <p className="text-sm text-gray-600 font-medium">Overdue</p>
                    </div>
                  </div>
                  
                  <div className="group bg-gradient-to-br from-yellow-50 to-yellow-100 p-4 rounded-xl shadow-sm border border-yellow-200 hover:shadow-lg hover:scale-105 transition-all duration-300 cursor-pointer">
                    <div className="flex items-center justify-between">
                      <div className="p-3 bg-yellow-500 rounded-xl shadow-lg group-hover:bg-yellow-600 transition-colors">
                        <BarChart3 className="w-6 h-6 text-white" />
                      </div>
                      <div className="flex items-center space-x-1">
                        <Clock className="w-3 h-3 text-yellow-600" />
                        <span className="text-xs text-yellow-600 font-medium">Pending</span>
                      </div>
                    </div>
                    <div className="mt-4">
                      <p className="text-3xl font-bold text-gray-900 group-hover:text-yellow-700 transition-colors">{metrics.estimatesPending}</p>
                      <p className="text-sm text-gray-600 font-medium">Estimates</p>
                    </div>
                  </div>
                  
                  <div className="group bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-xl shadow-sm border border-green-200 hover:shadow-lg hover:scale-105 transition-all duration-300 cursor-pointer">
                    <div className="flex items-center justify-between">
                      <div className="p-3 bg-green-500 rounded-xl shadow-lg group-hover:bg-green-600 transition-colors">
                        <DollarSign className="w-6 h-6 text-white" />
                      </div>
                      <div className="flex items-center space-x-1">
                        <TrendingUp className="w-3 h-3 text-green-600" />
                        <span className="text-xs text-green-600 font-medium">+8%</span>
                      </div>
                    </div>
                    <div className="mt-4">
                      <p className="text-3xl font-bold text-gray-900 group-hover:text-green-700 transition-colors">{formatCurrency(metrics.totalTaxCollected)}</p>
                      <p className="text-sm text-gray-600 font-medium">Tax Collected</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}        {/* Widget grid with improved spacing and responsive design */}
        {!loading && (
          <div className="mb-8 animate-slideInFromBottom" style={{animationDelay: '0.2s'}}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900 flex items-center">
                <div className="w-1 h-6 bg-gradient-to-b from-purple-500 to-pink-600 rounded-full mr-3"></div>
                Analytics & Insights
                <BarChart3 className="w-5 h-5 text-purple-500 ml-2" />
              </h2>
              <div className="flex items-center space-x-2 text-sm text-gray-500">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span>Live data</span>
              </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6 stagger-animate">
              {renderWidget('sales')}
              {renderWidget('invoices')}
              {renderWidget('today')}
              {renderWidget('estimates')}
              {renderWidget('jobsStatus')}
              {renderWidget('topJobTypes')}
              {renderWidget('topSources')}
            </div>
          </div>
        )}

        {/* Recent Activity (Full width with improved styling) */}
        {!loading && widgets.find(w => w.id === 'recentActivity')?.enabled && (
          <div className="mb-8 animate-slideInFromBottom" style={{animationDelay: '0.4s'}}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900 flex items-center">
                <div className="w-1 h-6 bg-gradient-to-b from-green-500 to-emerald-600 rounded-full mr-3"></div>
                Recent Activity
                <Clock className="w-5 h-5 text-green-500 ml-2" />
              </h2>
              <button 
                onClick={() => handleRefreshWidget('recentActivity')}
                className="flex items-center px-3 py-1 text-sm text-gray-500 hover:text-gray-700 transition-colors"
              >
                <RefreshCw className="w-4 h-4 mr-1" />
                Refresh
              </button>
            </div>
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden hover:shadow-xl transition-shadow duration-300">
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 px-6 py-3 border-b border-green-100">
                <p className="text-sm text-green-700 font-medium">Latest updates from your business</p>
              </div>
              <RecentActivityWidget onRefresh={() => handleRefreshWidget('recentActivity')} />
            </div>
          </div>
        )}

        {/* Widget drawer */}
        <DashboardWidgetDrawer
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          widgets={widgets}
          onWidgetToggle={handleWidgetToggle}
        />
      </div>
    </div>
  );
};

export default DashboardPage;
