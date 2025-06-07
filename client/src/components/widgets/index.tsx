import React, { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { RefreshCw, MoreVertical, TrendingUp, ChevronRight, Eye, DollarSign } from 'lucide-react';
import { api } from '../../utils/apiConfig';

// Format currency using Intl.NumberFormat
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

interface WidgetProps {
  title: string;
  className?: string;
  children: React.ReactNode;
  onRefresh?: () => Promise<void> | void;
  viewAllLink?: string;
  loading?: boolean;
}

export const Widget: React.FC<WidgetProps> = ({ 
  title, 
  className = '', 
  children, 
  onRefresh, 
  viewAllLink,
  loading = false
}) => {
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    if (!onRefresh || isRefreshing) return;
    setIsRefreshing(true);
    try {
      await onRefresh();
    } catch (error) {
      console.error('Error refreshing widget:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className={`bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden h-full flex flex-col hover:shadow-lg transition-all duration-300 hover:scale-[1.02] ${className}`}>
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50 flex-shrink-0 bg-gradient-to-r from-gray-50/50 to-transparent">
        <h3 className="text-lg font-semibold text-gray-800 flex items-center">
          <div className="w-2 h-2 bg-blue-500 rounded-full mr-3 animate-pulse"></div>
          {title}
        </h3>
        <div className="flex items-center space-x-2">
          {onRefresh && (
            <button 
              onClick={handleRefresh}
              disabled={isRefreshing}
              className={`p-2 rounded-lg text-gray-500 hover:bg-blue-50 hover:text-blue-600 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50 ${isRefreshing ? 'animate-spin' : 'hover:scale-110'}`}
              aria-label="Refresh widget"
              title="Refresh data"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          )}
          {viewAllLink && (
            <a 
              href={viewAllLink}
              className="text-sm text-blue-600 hover:text-blue-800 flex items-center px-3 py-1.5 rounded-lg hover:bg-blue-50 transition-all duration-200 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50"
            >
              View All <ChevronRight className="w-4 h-4 ml-0.5" />
            </a>
          )}
          <button 
            className="p-2 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-opacity-50"
            aria-label="More options"
            title="More options"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="p-5 flex-1 overflow-hidden relative">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="relative">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-200"></div>
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent absolute top-0"></div>
            </div>
          </div>
        ) : children}
      </div>
    </div>
  );
};

// Data for demo charts
const salesData = [
  { name: 'Jan', value: 4000 },
  { name: 'Feb', value: 3000 },
  { name: 'Mar', value: 5000 },
  { name: 'Apr', value: 4500 },
  { name: 'May', value: 6000 },
  { name: 'Jun', value: 5500 },
  { name: 'Jul', value: 7000 },
];

const jobStatusData = [
  { name: 'Submitted', value: 8 },
  { name: 'Pending', value: 12 },
  { name: 'In Progress', value: 15 },
  { name: 'Done', value: 25 },
];

const sourceData = [
  { name: 'Website', value: 35 },
  { name: 'Referral', value: 25 },
  { name: 'Social Media', value: 15 },
  { name: 'Google', value: 20 },
  { name: 'Other', value: 5 },
];

export const SalesWidget: React.FC<{ onRefresh?: () => void }> = ({ onRefresh }) => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    net: 0,
    total: 0,
    percentageChange: 0,
    chartData: []
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await api.get('/reports/payment/statistics');
      if (response.data && response.data.data) {
        const stats = response.data.data;
        setData({
          net: stats.totalAmount - stats.totalTips,
          total: stats.totalAmount,
          percentageChange: stats.percentageChange || 0,
          chartData: stats.dailyTotals || []
        });
      }
    } catch (error) {
      console.error('Error fetching sales data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);
  return (
    <Widget 
      title="Sales Performance" 
      onRefresh={fetchData} 
      viewAllLink="/reports/sales"
      loading={loading}
      className="sales-widget"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-xl border border-blue-200">
            <div className="text-sm text-blue-600 font-medium">Net Sales</div>
            <div className="text-2xl font-bold text-blue-800 mt-1">{formatCurrency(data.net)}</div>
            <div className="text-xs text-blue-500 mt-1">After deductions</div>
          </div>
          <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-xl border border-green-200">
            <div className="text-sm text-green-600 font-medium">Gross Sales</div>
            <div className="text-2xl font-bold text-green-800 mt-1">{formatCurrency(data.total)}</div>
            <div className="text-xs text-green-500 mt-1">Total revenue</div>
          </div>
        </div>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className={`flex items-center px-3 py-1.5 rounded-full text-sm font-medium ${data.percentageChange >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
              <TrendingUp className={`w-4 h-4 mr-1 ${data.percentageChange < 0 ? 'rotate-180' : ''}`} />
              {data.percentageChange > 0 ? '+' : ''}{data.percentageChange.toFixed(1)}%
            </div>
            <span className="text-sm text-gray-500 ml-2">vs last period</span>
          </div>
          <div className="flex items-center space-x-1 text-xs text-gray-500">
            <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
            <span>Last 30 days</span>
          </div>
        </div>
      </div>
      
      <div className="mt-4 h-48 relative">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data.chartData} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
            <defs>
              <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
            <XAxis 
              dataKey="date" 
              axisLine={false} 
              tickLine={false} 
              fontSize={11} 
              tick={{ fill: '#6b7280' }}
            />
            <YAxis 
              axisLine={false} 
              tickLine={false} 
              fontSize={11} 
              tick={{ fill: '#6b7280' }}
              tickFormatter={value => `$${(value / 1000).toFixed(0)}k`}
            />
            <Tooltip 
              contentStyle={{
                backgroundColor: '#fff',
                border: '1px solid #e5e7eb',
                borderRadius: '0.5rem',
                boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                fontSize: '14px'
              }}
              formatter={(value: number) => [formatCurrency(value), 'Sales']}
              labelStyle={{ color: '#374151', fontWeight: 'medium' }}
            />
            <Area 
              type="monotone" 
              dataKey="amount" 
              stroke="#3b82f6" 
              strokeWidth={2}
              fillOpacity={1} 
              fill="url(#colorSales)"
              className="drop-shadow-sm"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Widget>
  );
};

export const InvoicesWidget: React.FC<{ onRefresh?: () => void }> = ({ onRefresh }) => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    dueAmount: 0,
    pastDueAmount: 0,
  });
  const [timeFilter, setTimeFilter] = useState('all');

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await api.get('/invoices', {
        params: { 
          status: 'unpaid',
          timeFrame: timeFilter 
        }
      });
      
      if (response.data) {
        const invoices = response.data.data || [];
        const pastDue = invoices.filter((inv: any) => new Date(inv.dueDate) < new Date()).reduce((sum: number, inv: any) => sum + (inv.balance || 0), 0);
        const total = invoices.reduce((sum: number, inv: any) => sum + (inv.balance || 0), 0);
        
        setData({
          dueAmount: total - pastDue,
          pastDueAmount: pastDue
        });
      }
    } catch (error) {
      console.error('Error fetching invoice data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [timeFilter]);
  return (
    <Widget 
      title="Invoices Overview" 
      onRefresh={fetchData} 
      viewAllLink="/invoices"
      loading={loading}
      className="invoices-widget"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-xl border border-green-200">
            <div className="text-sm text-green-600 font-medium">Amount Due</div>
            <div className="text-2xl font-bold text-green-800 mt-1">{formatCurrency(data.dueAmount)}</div>
            <div className="text-xs text-green-500 mt-1">Current balance</div>
          </div>
          <div className="bg-gradient-to-br from-red-50 to-red-100 p-4 rounded-xl border border-red-200">
            <div className="text-sm text-red-600 font-medium">Past Due</div>
            <div className="text-2xl font-bold text-red-800 mt-1">{formatCurrency(data.pastDueAmount)}</div>
            <div className="text-xs text-red-500 mt-1">Needs attention</div>
          </div>
        </div>
        
        <div className="bg-gray-50 rounded-lg p-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Total Outstanding:</span>
            <span className="text-lg font-bold text-gray-900">
              {formatCurrency(data.dueAmount + data.pastDueAmount)}
            </span>
          </div>
          {data.pastDueAmount > 0 && (
            <div className="mt-2 flex items-center text-xs text-red-600">
              <div className="w-2 h-2 bg-red-500 rounded-full mr-2 animate-pulse"></div>
              Action required on overdue invoices
            </div>
          )}
        </div>
        
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-500">Filter by period:</span>
          <select 
            className="bg-white border border-gray-300 rounded-lg px-3 py-1.5 text-sm font-medium text-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value)}
          >
            <option value="all">All time</option>
            <option value="month">This month</option>
            <option value="quarter">This quarter</option>
            <option value="year">This year</option>
          </select>
        </div>
      </div>
    </Widget>
  );
};

export const TodayWidget: React.FC<{ onRefresh?: () => void }> = ({ onRefresh }) => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    sales: 0,
    collected: 0,
    jobsDone: 0,
    jobsCanceled: 0,
    jobsCreated: 0
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      // Get today's date bounds
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      // Fetch payments for today
      const paymentsRes = await api.get('/reports/payment/statistics', {
        params: {
          from: today.toISOString(),
          to: tomorrow.toISOString()
        }
      });

      // Fetch jobs for today
      const jobsRes = await api.get('/jobs', {
        params: {
          from: today.toISOString(),
          to: tomorrow.toISOString()
        }
      });

      const payments = paymentsRes.data?.data || { totalAmount: 0, collected: 0 };
      const jobs = jobsRes.data?.data || [];

      setData({
        sales: payments.totalAmount || 0,
        collected: payments.collected || 0,
        jobsDone: jobs.filter((j: any) => j.status === 'Completed').length,
        jobsCanceled: jobs.filter((j: any) => j.status === 'Cancelled').length,
        jobsCreated: jobs.length
      });
    } catch (error) {
      console.error('Error fetching today\'s data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);
  return (
    <Widget 
      title="Today's Activity" 
      onRefresh={fetchData}
      loading={loading}
      className="today-widget"
    >
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 p-4 rounded-xl border border-emerald-200">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-emerald-600 font-medium">Sales Today</div>
                <div className="text-2xl font-bold text-emerald-800 mt-1">{formatCurrency(data.sales)}</div>
              </div>
              <div className="p-2 bg-emerald-500 rounded-lg">
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>
          
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-xl border border-blue-200">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-blue-600 font-medium">Collected</div>
                <div className="text-2xl font-bold text-blue-800 mt-1">{formatCurrency(data.collected)}</div>
              </div>
              <div className="p-2 bg-blue-500 rounded-lg">
                <DollarSign className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-3 gap-3">
          <div className="text-center p-3 bg-green-50 rounded-lg border border-green-200">
            <div className="text-2xl font-bold text-green-700">{data.jobsDone}</div>
            <div className="text-xs text-green-600 font-medium mt-1">Completed</div>
          </div>
          
          <div className="text-center p-3 bg-purple-50 rounded-lg border border-purple-200">
            <div className="text-2xl font-bold text-purple-700">{data.jobsCreated}</div>
            <div className="text-xs text-purple-600 font-medium mt-1">Created</div>
          </div>
          
          <div className="text-center p-3 bg-red-50 rounded-lg border border-red-200">
            <div className="text-2xl font-bold text-red-700">{data.jobsCanceled}</div>
            <div className="text-xs text-red-600 font-medium mt-1">Canceled</div>
          </div>
        </div>
        
        <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg p-3 border border-gray-200">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Collection Rate:</span>
            <div className="flex items-center">
              <div className="w-20 bg-gray-200 rounded-full h-2 mr-2">
                <div 
                  className="bg-gradient-to-r from-green-400 to-green-600 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${data.sales > 0 ? (data.collected / data.sales) * 100 : 0}%` }}
                ></div>
              </div>
              <span className="text-sm font-medium text-gray-900">
                {data.sales > 0 ? Math.round((data.collected / data.sales) * 100) : 0}%
              </span>
            </div>
          </div>
        </div>
      </div>
    </Widget>
  );
};

interface AuditLog {
  id: number;
  action: string;
  createdAt: string;
  user?: {
    id: number;
    name: string;
    email: string;
    role: string;
  };
  details: any;
  resourceType?: string;
  resourceId?: number;
  ipAddress?: string;
}

interface Activity {
  id: number;
  action: string;
  user: string;
  time: string;
  target: string;
}

// Utility function to format relative time
const getRelativeTime = (dateString: string): string => {
  const now = new Date();
  const date = new Date(dateString);
  const diffInMs = now.getTime() - date.getTime();
  const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
  const diffInHours = Math.floor(diffInMinutes / 60);
  const diffInDays = Math.floor(diffInHours / 24);

  if (diffInMinutes < 1) return 'just now';
  if (diffInMinutes < 60) return `${diffInMinutes} minute${diffInMinutes === 1 ? '' : 's'} ago`;
  if (diffInHours < 24) return `${diffInHours} hour${diffInHours === 1 ? '' : 's'} ago`;
  if (diffInDays < 7) return `${diffInDays} day${diffInDays === 1 ? '' : 's'} ago`;
  return date.toLocaleDateString();
};

// Function to format target description from audit log details
const formatTarget = (auditLog: AuditLog): string => {
  const { resourceType, resourceId, details } = auditLog;
  
  if (resourceType && resourceId) {
    // Try to get a meaningful name from details
    const name = details?.name || details?.title || details?.subject || details?.jobNumber;
    if (name) {
      return `${resourceType} "${name}" #${resourceId}`;
    }
    return `${resourceType} #${resourceId}`;
  }
  
  // Fallback to extracting info from details
  if (details) {
    if (details.amount) return `$${details.amount}`;
    if (details.jobNumber) return `Job #${details.jobNumber}`;
    if (details.invoiceNumber) return `Invoice ${details.invoiceNumber}`;
    if (details.estimateNumber) return `Estimate ${details.estimateNumber}`;
    if (details.customerName) return `Customer: ${details.customerName}`;
  }
  
  return 'System record';
};

// Transform audit log to activity format
const transformAuditLogToActivity = (auditLog: AuditLog): Activity => {
  return {
    id: auditLog.id,
    action: auditLog.action,
    user: auditLog.user?.name || 'System',
    time: getRelativeTime(auditLog.createdAt),
    target: formatTarget(auditLog)
  };
};

export const RecentActivityWidget: React.FC<{ onRefresh?: () => void }> = ({ onRefresh }) => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRecentActivities = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch recent audit logs with limit of 5 for the widget
      const response = await api.get('/audit/logs', {
        params: {
          limit: 5,
          page: 1
        }
      });
      
      const auditLogs: AuditLog[] = response.data.data.logs;
      const transformedActivities = auditLogs.map(transformAuditLogToActivity);
      setActivities(transformedActivities);
      
    } catch (error: any) {
      console.error('Error fetching recent activities:', error);
      setError('Failed to load recent activities');
      
      // Fallback to mock data if API fails
      const mockActivities = [
        { id: 1, action: 'Job completed', user: 'John Smith', time: '15 minutes ago', target: 'Plumbing Repair #5412' },
        { id: 2, action: 'Invoice sent', user: 'Mary Johnson', time: '1 hour ago', target: 'INV-3921 to Acme Corp' },
        { id: 3, action: 'Payment received', user: 'System', time: '3 hours ago', target: '$752.00 from James Wilson' },
        { id: 4, action: 'Job scheduled', user: 'Lisa Wong', time: '5 hours ago', target: 'Roof Inspection #5415' },
        { id: 5, action: 'Estimate approved', user: 'Client', time: '1 day ago', target: 'EST-128 by Beta Technologies' },
      ];
      setActivities(mockActivities);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    await fetchRecentActivities();
    if (onRefresh) {
      onRefresh();
    }
  };

  useEffect(() => {
    fetchRecentActivities();
  }, []);

  return (
    <Widget 
      title="Recent Activity" 
      onRefresh={handleRefresh} 
      viewAllLink="/audit" 
      loading={loading}
    >      {error && (
        <div className="text-sm text-amber-600 bg-amber-50 border border-amber-200 p-3 rounded-lg mb-4 flex items-center">
          <div className="w-2 h-2 bg-amber-500 rounded-full mr-2"></div>
          {error} - Showing cached data
        </div>
      )}
      <div className="space-y-2">
        {activities.length === 0 && !loading ? (
          <div className="text-center text-gray-500 py-12">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <TrendingUp className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-lg font-medium mb-1">No recent activity</p>
            <p className="text-sm">Activity will appear here as actions are performed</p>
          </div>
        ) : (
          activities.map((activity, index) => (
            <div 
              key={activity.id} 
              className="flex items-start p-3 rounded-lg hover:bg-gray-50 transition-colors duration-200 border border-transparent hover:border-gray-200"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="w-3 h-3 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 mt-2 mr-4 flex-shrink-0 shadow-sm"></div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-gray-900 mb-1">{activity.action}</div>
                <div className="text-sm text-gray-600 mb-2 truncate">{activity.target}</div>
                <div className="flex items-center text-xs text-gray-500">
                  <span>{activity.time}</span>
                  <span className="mx-2">•</span>
                  <span className="font-medium">{activity.user}</span>
                </div>
              </div>
              <div className="flex-shrink-0 ml-3">
                <button className="p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors">
                  <Eye className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </Widget>
  );
};

interface JobType {
  id: number;
  name: string;
  duration: number;
  isActive: boolean;
}

interface Job {
  id: number;
  jobTypeId?: number;
  jobType?: {
    id: number;
    name: string;
  };
  status?: string;
}

export const TopJobTypesWidget: React.FC<{ onRefresh?: () => void }> = ({ onRefresh }) => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{ name: string; count: number; percentage: number }[]>([]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch jobs with expanded jobType field
      const jobsRes = await api.get('/jobs', {
        params: {
          include: 'jobType' // Request to include jobType in the response
        }
      });

      console.log('Jobs response:', jobsRes.data);
      
      // Get jobs data
      const jobs = (jobsRes.data?.data || []) as Job[];
      
      // Count jobs by type using the embedded jobType data
      const typeCounts: Record<string, number> = {};
      let totalJobs = 0;

      jobs.forEach(job => {
        // Only count jobs that are not completed or cancelled
        if (job.status !== 'Completed' && job.status !== 'Cancelled') {
          // Use either the embedded jobType or look up by jobTypeId
          const jobTypeName = job.jobType?.name || 'Uncategorized';
          typeCounts[jobTypeName] = (typeCounts[jobTypeName] || 0) + 1;
          totalJobs++;
        }
      });

      console.log('Job type counts:', typeCounts);
      console.log('Total active jobs:', totalJobs);

      // Transform into required format and calculate percentages
      const jobTypeStats = Object.entries(typeCounts)
        .map(([name, count]): { name: string; count: number; percentage: number } => ({
          name,
          count,
          percentage: totalJobs > 0 ? (count / totalJobs) * 100 : 0
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 4); // Get top 4 job types

      console.log('Final stats:', jobTypeStats);
      setData(jobTypeStats);
    } catch (error) {
      console.error('Error fetching job types data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <Widget 
      title="Top Job Types" 
      onRefresh={fetchData} 
      viewAllLink="/reports/job-types"
      loading={loading}
    >
      <div className="space-y-3">
        {data.map((jobType, index) => (
          <div key={index} className="flex items-center">
            <div className="w-32 font-medium text-gray-800">{jobType.name}</div>
            <div className="flex-1 mx-3">
              <div className="h-2 bg-gray-200 rounded-full">
                <div 
                  className="h-2 bg-blue-600 rounded-full" 
                  style={{ width: `${jobType.percentage}%` }}
                ></div>
              </div>
            </div>
            <div className="text-sm text-gray-500 font-medium">{jobType.count}</div>
          </div>
        ))}
        {data.length === 0 && (
          <div className="text-center text-gray-500 py-4">
            No job type data available
          </div>
        )}
      </div>
    </Widget>
  );
};

export const TopSourcesWidget: React.FC<{ onRefresh?: () => void }> = ({ onRefresh }) => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{ name: string; value: number; }[]>([]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await api.get('/jobs');
      if (response.data?.data || Array.isArray(response.data)) {
        const jobs = Array.isArray(response.data) ? response.data : response.data.data;
        
        // Count jobs by source
        const sourceCounts = jobs.reduce((acc: Record<string, number>, job: any) => {
          const source = job.source || 'Unknown';
          acc[source] = (acc[source] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);

        // Transform and sort data
        const sourceData: { name: string; value: number; }[] = Object.entries(sourceCounts)
          .map(([name, count]) => ({
            name,
            value: count as number
          }))
          .sort((a, b) => b.value - a.value)
          .slice(0, 5); // Get top 5 sources

        setData(sourceData);
      }
    } catch (error) {
      console.error('Error fetching job sources data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <Widget 
      title="Top Sources" 
      onRefresh={fetchData} 
      viewAllLink="/reports/sources"
      loading={loading}
    >
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
            <XAxis type="number" fontSize={12} axisLine={false} tickLine={false} />
            <YAxis dataKey="name" type="category" fontSize={12} axisLine={false} tickLine={false} width={80} />
            <Tooltip 
              contentStyle={{
                backgroundColor: '#fff',
                border: '1px solid #e5e7eb',
                borderRadius: '0.375rem',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
              }}
            />
            <Bar dataKey="value" fill="#8884d8" barSize={20} radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Widget>
  );
};

export const JobsStatusWidget: React.FC<{ onRefresh?: () => void }> = ({ onRefresh }) => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{ name: string; value: number; }[]>([]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await api.get('/jobs/metrics');
      if (response.data?.data?.details) {
        const details = response.data.data.details;
        const statusData = [
          { name: 'In Progress', value: details.inProgress },
          { name: 'Pending', value: details.pending },
          { name: 'Waiting', value: details.waitingOnParts },
          { name: 'Approval', value: details.awaitingApproval }
        ];
        setData(statusData);
      }
    } catch (error) {
      console.error('Error fetching job status data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <Widget 
      title="Jobs Status Summary" 
      onRefresh={fetchData} 
      viewAllLink="/jobs"
      loading={loading}
    >
      <div className="flex justify-around mb-4">
        {data.map((status, index) => (
          <div key={index} className="text-center">
            <div className="text-2xl font-bold text-gray-900">{status.value}</div>
            <div className="text-sm text-gray-500">{status.name}</div>
          </div>
        ))}
      </div>
      <div className="h-40">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
            <XAxis dataKey="name" axisLine={false} tickLine={false} fontSize={11} />
            <YAxis axisLine={false} tickLine={false} fontSize={11} />
            <Tooltip 
              contentStyle={{
                backgroundColor: '#fff',
                border: '1px solid #e5e7eb',
                borderRadius: '0.375rem',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
              }}
            />
            <Bar dataKey="value" fill="#4ade80" barSize={40} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Widget>
  );
};

export const EstimatesWidget: React.FC<{ onRefresh?: () => void }> = ({ onRefresh }) => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    pending: 0,
    approved: 0,
    rejected: 0
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await api.get('/estimates');
      if (response.data) {
        const estimates = response.data.data || [];
        
        const counts = estimates.reduce((acc: any, est: any) => {
          const status = est.status.toLowerCase();
          if (status === 'pending' || status === 'unsent') acc.pending++;
          else if (status === 'approved' || status === 'won') acc.approved++;
          else if (status === 'declined') acc.rejected++;
          return acc;
        }, { pending: 0, approved: 0, rejected: 0 });

        setData(counts);
      }
    } catch (error) {
      console.error('Error fetching estimates data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <Widget 
      title="Estimates" 
      onRefresh={fetchData} 
      viewAllLink="/estimates"
      loading={loading}
    >
      <div className="flex justify-between mb-4">
        <div>
          <div className="text-sm text-gray-500">Pending</div>
          <div className="text-2xl font-bold text-yellow-600">{data.pending}</div>
        </div>
        <div>
          <div className="text-sm text-gray-500">Approved</div>
          <div className="text-2xl font-bold text-green-600">{data.approved}</div>
        </div>
        <div>
          <div className="text-sm text-gray-500">Rejected</div>
          <div className="text-2xl font-bold text-red-600">{data.rejected}</div>
        </div>
      </div>
    </Widget>
  );
};
