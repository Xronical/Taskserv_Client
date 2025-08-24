import React, { useState, useEffect, useRef } from 'react';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Table } from '../../components/Table';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import DatePicker from '../../components/DatePicker';
import { api } from '../../utils/apiConfig';
import { toast } from 'react-toastify';
import { 
  DownloadIcon, 
  SearchIcon, 
  ChartBarIcon, 
  FilterIcon,
  CurrencyDollarIcon,
  TrendingUpIcon,
  ClipboardListIcon,
  RefreshIcon,
  CalendarIcon,
  DocumentReportIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronDoubleLeftIcon,
  ChevronDoubleRightIcon
} from '@heroicons/react/outline';
import debounce from 'lodash/debounce';

interface SalesData {
  id: number;
  jobId: string;
  client: {
    id: number;
    name: string;
    email: string;
  };
  created: string;
  scheduled: string;
  end: string;
  status: string;
  jobType: {
    id: number;
    name: string;
  };
  technician: {
    id: number;
    name: string;
  };
  total: number;
  itemCost: number;
  laborCost: number;
  techExpenses: number;
  paidAmount: number;
  due: number;
  tax: number;
  profit: number;
  tip: number;
  source: string;
  invoice?: {
    id: number;
    invoiceNumber: string;
  };
  profitMargin: number;
}

interface TableColumn<T> {
  header: string | React.ReactNode;
  accessor: keyof T | string | ((item: T) => React.ReactNode);
  sortable?: boolean;
}

interface ColumnDefinition {
  id: string;
  header: string;
  selected: boolean;
}

const SalesReport: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [salesData, setSalesData] = useState<SalesData[]>([]);
  const [search, setSearch] = useState('');
  const [isColumnFilterOpen, setIsColumnFilterOpen] = useState(false);
  const [showSaveFeedback, setShowSaveFeedback] = useState(false);
  const columnFilterRef = useRef<HTMLDivElement>(null);

  const [columnDefinitions, setColumnDefinitions] = useState<ColumnDefinition[]>(
    [
      { id: 'jobId', header: 'Job ID', selected: true },
      { id: 'client', header: 'Client', selected: true },
      { id: 'created', header: 'Created', selected: true },
      { id: 'scheduled', header: 'Scheduled', selected: true },
      { id: 'end', header: 'End', selected: true },
      { id: 'status', header: 'Status', selected: true },
      { id: 'jobType', header: 'Job Type', selected: true },
      { id: 'tech', header: 'Tech', selected: true },
      { id: 'total', header: 'Total', selected: true },
      { id: 'itemCost', header: 'Item Cost', selected: true },
      { id: 'laborCost', header: 'Labor Cost', selected: true },
      { id: 'techExpenses', header: 'Tech Expenses', selected: true },
      { id: 'paidAmount', header: 'Paid Amount', selected: true },
      { id: 'due', header: 'Due', selected: true },
      { id: 'tax', header: 'Tax', selected: true },
      { id: 'profit', header: 'Profit', selected: true },
      { id: 'tip', header: 'Tip', selected: true },
      { id: 'source', header: 'Source', selected: true },
      { id: 'invoice', header: 'Invoice', selected: true }
    ]
  );
  const [startDate, setStartDate] = useState<string>(
    format(startOfMonth(new Date()), 'yyyy-MM-dd')
  );
  const [endDate, setEndDate] = useState<string>(
    format(endOfMonth(new Date()), 'yyyy-MM-dd')
  );  const [entriesPerPage, setEntriesPerPage] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalRevenue, setTotalRevenue] = useState<number>(0);
  const [totalProfit, setTotalProfit] = useState<number>(0);
  // Filter data based on user inputs
  const filteredData = salesData.filter(item => {
    const searchLower = search.toLowerCase();
    const matchesSearch = 
      search === '' || 
      item.jobId.toLowerCase().includes(searchLower) ||
      item.client.name.toLowerCase().includes(searchLower);
    return matchesSearch;
  });

  // Calculate pagination
  const totalPages = Math.ceil(filteredData.length / entriesPerPage);
  const paginatedData = filteredData.slice(
    (currentPage - 1) * entriesPerPage,
    currentPage * entriesPerPage
  );  // Fetch jobs data with job items
  const fetchSalesData = async () => {
    setIsLoading(true);
    try {
      // Fetch all jobs (they already include relationships like client, technician, jobType, items, payments, invoice)
      const response = await api.get('/jobs');
      
      if (response.data) {
        const allJobs = Array.isArray(response.data) ? response.data : (response.data.data || []);
        
        // Filter jobs within date range and that have job items
        const filteredJobs = allJobs.filter((job: any) => {
          const jobCreated = new Date(job.createdAt);
          const filterStart = new Date(startDate);
          const filterEnd = new Date(endDate);
          
          // Check if job is within date range and has at least one job item
          const isInDateRange = jobCreated >= filterStart && jobCreated <= filterEnd;
          const hasJobItems = job.items && Array.isArray(job.items) && job.items.length > 0;
          
          return isInDateRange && hasJobItems;
        });

        // Transform job data to match SalesData interface with calculated metrics
        const salesData = await Promise.all(filteredJobs.map(async (job: any) => {
          // Calculate financial metrics from job items
          const itemCost = job.items?.reduce((sum: number, item: any) => 
            sum + ((item.cost || 0) * (item.quantity || 1)), 0) || 0;
          
          const laborCost = job.items?.reduce((sum: number, item: any) => 
            sum + (item.isService ? ((item.price || 0) * (item.quantity || 1)) : 0), 0) || 0;
          
          const tax = job.items?.reduce((sum: number, item: any) => 
            sum + (item.taxAmount || 0), 0) || 0;
          
          const subtotal = job.items?.reduce((sum: number, item: any) => 
            sum + ((item.price || 0) * (item.quantity || 1) - (item.discount || 0)), 0) || 0;
          
          const total = subtotal + tax;
          
          // Fetch payments for this job to calculate paid amounts and tips
          let paidAmount = 0;
          let tip = 0;
          try {
            const paymentsResponse = await api.get(`/payments/job/${job.id}`);
            const payments = paymentsResponse.data?.data || [];
            
            payments.forEach((payment: any) => {
              if (payment.status === 'Completed') {
                paidAmount += Number(payment.amount) || 0;
                tip += Number(payment.tip) || 0;
              }
            });
          } catch (paymentError) {
            console.warn(`Could not fetch payments for job ${job.id}:`, paymentError);
          }
          
          // Calculate tech expenses (for now set to 0, can be enhanced later)
          const techExpenses = 0;
          
          // Calculate profit
          const profit = total - itemCost - laborCost - techExpenses - tax;
          
          // Calculate due amount
          const due = total - paidAmount;
          
          return {
            id: job.id,
            jobId: `JOB-${job.id}`,
            client: {
              id: job.client?.id || 0,
              name: job.client?.name || 'Unknown Client',
              email: job.client?.email || ''
            },
            created: job.createdAt,
            scheduled: job.scheduledAt || job.createdAt,
            end: job.endTime || job.completedAt || job.updatedAt,
            status: job.status,
            jobType: {
              id: job.jobType?.id || 0,
              name: job.jobType?.name || 'General'
            },
            technician: {
              id: job.user?.id || 0,
              name: job.user?.name || 'Unassigned'
            },
            total: Number(total.toFixed(2)),
            itemCost: Number(itemCost.toFixed(2)),
            laborCost: Number(laborCost.toFixed(2)),
            techExpenses: Number(techExpenses.toFixed(2)),
            paidAmount: Number(paidAmount.toFixed(2)),
            due: Number(due.toFixed(2)),
            tax: Number(tax.toFixed(2)),
            profit: Number(profit.toFixed(2)),
            tip: Number(tip.toFixed(2)),
            source: job.source || 'Direct',
            invoice: job.invoice ? {
              id: job.invoice.id,
              invoiceNumber: job.invoice.invoiceNumber || `INV-${job.invoice.id}`
            } : undefined,
            profitMargin: total > 0 ? Number(((profit / total) * 100).toFixed(2)) : 0
          };
        }));

        setSalesData(salesData);
        
        // Calculate totals
        const revenue = salesData.reduce(
          (sum: number, item: SalesData) => sum + item.total, 
          0
        );
        const profitTotal = salesData.reduce(
          (sum: number, item: SalesData) => sum + item.profit, 
          0
        );
        setTotalRevenue(Number(revenue.toFixed(2)));
        setTotalProfit(Number(profitTotal.toFixed(2)));
      }
    } catch (error) {
      console.error('Error fetching sales report:', error);
      toast.error('Failed to load sales report data');
    } finally {
      setIsLoading(false);
    }
  };
  // Export data to CSV
  const exportToCsv = () => {
    const headers = [
      'Job ID',
      'Client',
      'Created',
      'Scheduled',
      'End',
      'Status',
      'Job Type',
      'Tech',
      'Total',
      'Item Cost',
      'Labor Cost',
      'Tech Expenses',
      'Paid Amount',
      'Due',
      'Tax',
      'Profit',
      'Profit Margin',
      'Tip',
      'Source',
      'Invoice'
    ];
    
    // Format each item into CSV row
    const csvRows = filteredData.map(item => [
      item.jobId,
      item.client.name,
      format(new Date(item.created), 'MMM d, yyyy'),
      format(new Date(item.scheduled), 'MMM d, yyyy'),
      item.end ? format(new Date(item.end), 'MMM d, yyyy') : '',
      item.status,
      item.jobType?.name || '',
      item.technician?.name || '',
      item.total.toFixed(2),
      item.itemCost.toFixed(2),
      item.laborCost.toFixed(2),
      item.techExpenses.toFixed(2),
      item.paidAmount.toFixed(2),
      item.due.toFixed(2),
      item.tax.toFixed(2),
      item.profit.toFixed(2),
      `${item.profitMargin.toFixed(1)}%`,
      item.tip.toFixed(2),
      item.source,
      item.invoice?.invoiceNumber || ''
    ]);
    
    // Add headers and format as CSV
    const csvContent = [
      headers.join(','),
      ...csvRows.map(row => row.join(','))
    ].join('\n');
    
    // Create and download the file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `sales-report-${startDate}-to-${endDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Debounced search handler
  const debouncedSearch = debounce((value: string) => {
    setSearch(value);
  }, 300);
  // Fetch data when filters change
  useEffect(() => {
    fetchSalesData();
  }, [startDate, endDate]);  // Load saved column preferences
  useEffect(() => {
    const savedColumns = localStorage.getItem('salesReportColumnPreferences');
    if (savedColumns) {
      try {
        const parsedColumns = JSON.parse(savedColumns);
        // Merge with default columns to handle any new columns added
        const updatedColumns = columnDefinitions.map(col => {
          const savedColumn = parsedColumns.find((saved: any) => saved.id === col.id);
          return savedColumn ? { ...col, selected: savedColumn.selected } : col;
        });
        setColumnDefinitions(updatedColumns);
      } catch (error) {
        console.error('Error parsing saved column preferences:', error);
      }
    }
  }, []);

  // Close column filter dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (columnFilterRef.current && !columnFilterRef.current.contains(event.target as Node)) {
        setIsColumnFilterOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Save column preferences and show feedback
  const saveColumnPreferences = (columns: ColumnDefinition[]) => {
    localStorage.setItem('salesReportColumnPreferences', JSON.stringify(columns));
    setShowSaveFeedback(true);
    setTimeout(() => setShowSaveFeedback(false), 2000);
  };

  // Toggle column visibility
  const toggleColumnVisibility = (columnId: string) => {
    const newColumns = columnDefinitions.map(col =>
      col.id === columnId ? { ...col, selected: !col.selected } : col
    );
    setColumnDefinitions(newColumns);
    saveColumnPreferences(newColumns);
  };

  // Reset all columns to visible
  const resetColumns = () => {
    const resetCols = columnDefinitions.map(col => ({ ...col, selected: true }));
    setColumnDefinitions(resetCols);
    saveColumnPreferences(resetCols);
  };

  // Map visible columns to table columns
  const columns = columnDefinitions
    .filter(col => col.selected)
    .map(col => {
      switch (col.id) {
        case 'jobId':
          return {
            header: col.header,
            accessor: (item: SalesData) => (
              <div className="text-blue-600 hover:text-blue-800 font-medium">
                {item.jobId}
              </div>
            ),
            sortable: false
          };
        case 'client':
          return {
            header: col.header,
            accessor: (item: SalesData) => (
              <div className="truncate max-w-[200px]" title={`${item.client.name}\n${item.client.email}`}>
                {item.client.name}
              </div>
            ),
            sortable: false
          };
        case 'created':
          return {
            header: col.header,
            accessor: (item: SalesData) => format(new Date(item.created), 'MMM d, yyyy'),
            sortable: true
          };
        case 'scheduled':
          return {
            header: col.header,
            accessor: (item: SalesData) => format(new Date(item.scheduled), 'MMM d, yyyy'),
            sortable: true
          };
        case 'end':
          return {
            header: col.header,
            accessor: (item: SalesData) => item.end ? format(new Date(item.end), 'MMM d, yyyy') : '-',
            sortable: false
          };        case 'status':
          return {
            header: col.header,
            accessor: (item: SalesData) => item.status,
            sortable: false
          };
        case 'jobType':
          return {
            header: col.header,
            accessor: (item: SalesData) => item.jobType?.name || '-',
            sortable: false
          };
        case 'tech':
          return {
            header: col.header,
            accessor: (item: SalesData) => item.technician?.name || '-',
            sortable: false
          };
        case 'total':
          return {
            header: col.header,
            accessor: (item: SalesData) => (
              <div className="text-right">${item.total.toFixed(2)}</div>
            ),
            sortable: true
          };
        case 'itemCost':
          return {
            header: col.header,
            accessor: (item: SalesData) => (
              <div className="text-right">${item.itemCost.toFixed(2)}</div>
            ),
            sortable: false
          };
        case 'laborCost':
          return {
            header: col.header,
            accessor: (item: SalesData) => (
              <div className="text-right">${item.laborCost.toFixed(2)}</div>
            ),
            sortable: false
          };
        case 'techExpenses':
          return {
            header: col.header,
            accessor: (item: SalesData) => (
              <div className="text-right">${item.techExpenses.toFixed(2)}</div>
            ),
            sortable: false
          };
        case 'paidAmount':
          return {
            header: col.header,
            accessor: (item: SalesData) => (
              <div className="text-right">${item.paidAmount.toFixed(2)}</div>
            ),
            sortable: true
          };
        case 'due':
          return {
            header: col.header,
            accessor: (item: SalesData) => (
              <div className="text-right">${item.due.toFixed(2)}</div>
            ),
            sortable: false
          };
        case 'tax':
          return {
            header: col.header,
            accessor: (item: SalesData) => (
              <div className="text-right">${item.tax.toFixed(2)}</div>
            ),
            sortable: true
          };
        case 'profit':
          return {
            header: col.header,
            accessor: (item: SalesData) => (
              <div className="flex flex-col items-end">
                <span className={`font-semibold ${item.profitMargin > 90 ? 'text-green-600' : ''}`}>
                  ${item.profit.toFixed(2)}
                </span>
                <span className="text-xs text-gray-500">{item.profitMargin.toFixed(1)}% margin</span>
              </div>
            ),
            sortable: true
          };
        case 'tip':
          return {
            header: col.header,
            accessor: (item: SalesData) => (
              <div className="text-right">${item.tip.toFixed(2)}</div>
            ),
            sortable: false
          };        case 'source':
          return {
            header: col.header,
            accessor: (item: SalesData) => item.source,
            sortable: false
          };
        case 'invoice':
          return {
            header: col.header,
            accessor: (item: SalesData) => item.invoice ? (
              <div className="text-blue-600 hover:text-blue-800 font-medium">
                {item.invoice.invoiceNumber}
              </div>
            ) : '-',
            sortable: false
          };
        default:
          return {
            header: col.header,
            accessor: col.id as keyof SalesData,
            sortable: false
          };
      }
    });

  const chartData = salesData.map(item => ({
    date: format(new Date(item.created), 'MMM d'),
    revenue: item.total,
    profit: item.profit
  }));
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        {/* Enhanced Header Section */}
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8 mb-8 bg-gradient-to-r from-white via-blue-50/30 to-indigo-50/40">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl shadow-lg">
                <DocumentReportIcon className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent">
                  Sales Report
                </h1>
                <div className="flex items-center space-x-2 mt-1">
                  <CalendarIcon className="h-4 w-4 text-gray-500" />
                  <p className="text-sm text-gray-600 font-medium">
                    {format(new Date(startDate), 'MMM d, yyyy')} - {format(new Date(endDate), 'MMM d, yyyy')}
                  </p>
                </div>
              </div>
            </div>            <div className="flex gap-3">
              <div className="relative">
                <Button
                  variant="secondary"
                  className="flex items-center space-x-2 bg-white border-gray-200 hover:bg-gray-50 shadow-md transition-all duration-200 hover:shadow-lg"
                  onClick={() => setIsColumnFilterOpen(!isColumnFilterOpen)}
                >
                  <FilterIcon className="h-5 w-5 text-gray-600" />
                  <span className="font-medium">Columns</span>
                </Button>                {isColumnFilterOpen && (
                  <div ref={columnFilterRef} className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-2xl z-10 p-6 border border-gray-100">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                        <FilterIcon className="h-5 w-5 mr-2 text-blue-600" />
                        Customize Columns
                      </h3>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="text-xs bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200"
                        onClick={() => {
                          resetColumns();
                        }}
                      >
                        <RefreshIcon className="h-3 w-3 mr-1" />
                        Reset All
                      </Button>
                    </div>
                    <div className="text-sm text-gray-600 mb-4 p-3 bg-gray-50 rounded-lg">
                      <ClipboardListIcon className="h-4 w-4 inline mr-1" />
                      Choose which columns to display in the table.
                      {showSaveFeedback && (
                        <span className="ml-2 text-green-600 font-medium animate-pulse">
                          ✓ Saved!
                        </span>
                      )}
                    </div>                    <div className="max-h-64 overflow-y-auto pr-2">
                      {columnDefinitions.map(column => (
                        <div key={column.id} className="py-3 border-b border-gray-100 last:border-b-0">
                          <label className="flex items-center cursor-pointer group">
                            <input
                              type="checkbox"
                              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 focus:ring-2"
                              checked={column.selected}
                              onChange={() => {
                                toggleColumnVisibility(column.id);
                              }}
                            />
                            <span className="ml-3 text-sm text-gray-900 group-hover:text-blue-600 transition-colors duration-200">
                              {column.header}
                            </span>
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <Button
                variant="secondary"
                className="flex items-center space-x-2 bg-gradient-to-r from-green-50 to-emerald-50 border-green-200 hover:from-green-100 hover:to-emerald-100 text-green-700 shadow-md transition-all duration-200 hover:shadow-lg"
                onClick={exportToCsv}
              >
                <DownloadIcon className="h-5 w-5" />
                <span className="font-medium">Export CSV</span>
              </Button>
            </div>
          </div>
        </div>        {/* Enhanced Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="p-6 bg-gradient-to-br from-blue-50 to-indigo-100 border-blue-200 hover:shadow-xl transition-all duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-blue-700 uppercase tracking-wider">Total Revenue</p>
                <p className="text-3xl font-bold text-blue-900 mt-2">${totalRevenue.toFixed(2)}</p>
                <p className="text-xs text-blue-600 mt-1">From {filteredData.length} jobs</p>
              </div>
              <div className="p-4 bg-blue-500 rounded-2xl shadow-lg">
                <CurrencyDollarIcon className="h-8 w-8 text-white" />
              </div>
            </div>
          </Card>

          <Card className="p-6 bg-gradient-to-br from-green-50 to-emerald-100 border-green-200 hover:shadow-xl transition-all duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-green-700 uppercase tracking-wider">Total Profit</p>
                <p className="text-3xl font-bold text-green-900 mt-2">${totalProfit.toFixed(2)}</p>
                <p className="text-xs text-green-600 mt-1">
                  {totalRevenue > 0 ? `${((totalProfit / totalRevenue) * 100).toFixed(1)}% margin` : '0% margin'}
                </p>
              </div>
              <div className="p-4 bg-green-500 rounded-2xl shadow-lg">
                <TrendingUpIcon className="h-8 w-8 text-white" />
              </div>
            </div>
          </Card>

          <Card className="p-6 bg-gradient-to-br from-purple-50 to-violet-100 border-purple-200 hover:shadow-xl transition-all duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-purple-700 uppercase tracking-wider">Average Job Value</p>
                <p className="text-3xl font-bold text-purple-900 mt-2">
                  ${filteredData.length > 0 ? (totalRevenue / filteredData.length).toFixed(2) : '0.00'}
                </p>
                <p className="text-xs text-purple-600 mt-1">Per completed job</p>
              </div>
              <div className="p-4 bg-purple-500 rounded-2xl shadow-lg">
                <ChartBarIcon className="h-8 w-8 text-white" />
              </div>
            </div>
          </Card>

          <Card className="p-6 bg-gradient-to-br from-orange-50 to-amber-100 border-orange-200 hover:shadow-xl transition-all duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-orange-700 uppercase tracking-wider">Total Jobs</p>
                <p className="text-3xl font-bold text-orange-900 mt-2">{filteredData.length}</p>
                <p className="text-xs text-orange-600 mt-1">In selected period</p>
              </div>
              <div className="p-4 bg-orange-500 rounded-2xl shadow-lg">
                <ClipboardListIcon className="h-8 w-8 text-white" />
              </div>
            </div>
          </Card>
        </div>        {/* Enhanced Chart Section */}
        <Card className="mb-8 p-6 bg-white rounded-2xl shadow-xl border border-gray-100">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xl font-bold text-gray-800 flex items-center">
                <ChartBarIcon className="h-6 w-6 mr-2 text-blue-600" />
                Revenue & Profit Trends
              </h3>
              <p className="text-sm text-gray-600 mt-1">Daily performance overview</p>
            </div>
            <div className="flex items-center space-x-4 text-sm">
              <div className="flex items-center">
                <div className="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
                <span className="text-gray-600">Revenue</span>
              </div>
              <div className="flex items-center">
                <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                <span className="text-gray-600">Profit</span>
              </div>
            </div>
          </div>
          <div className="h-80 bg-gradient-to-br from-gray-50 to-blue-50/30 rounded-xl p-4">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 20, right: 30, bottom: 20, left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis 
                  dataKey="date" 
                  stroke="#64748b"
                  fontSize={12}
                  fontWeight={500}
                />
                <YAxis 
                  stroke="#64748b"
                  fontSize={12}
                  fontWeight={500}
                />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                    fontWeight: 500
                  }}
                />
                <Area 
                  type="monotone" 
                  dataKey="revenue" 
                  fill="url(#colorRevenue)" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  fillOpacity={0.4}
                />
                <Line 
                  type="monotone" 
                  dataKey="profit" 
                  stroke="#10b981" 
                  strokeWidth={3}
                  dot={{ fill: '#10b981', strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6, stroke: '#10b981', strokeWidth: 2 }}
                />
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1}/>
                  </linearGradient>
                </defs>
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Card>        {/* Enhanced Filters Section */}
        <Card className="p-6 mb-8 bg-gradient-to-r from-white via-slate-50 to-gray-50 border border-gray-200 rounded-2xl shadow-lg">
          <div className="flex items-center mb-6">
            <div className="p-2 bg-blue-100 rounded-lg mr-3">
              <FilterIcon className="h-5 w-5 text-blue-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-800">Filters & Search</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <label className="flex items-center text-sm font-semibold text-gray-700">
                <CalendarIcon className="h-4 w-4 mr-2 text-gray-500" />
                From Date
              </label>
              <DatePicker
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full border-gray-300 rounded-lg shadow-sm focus:border-blue-500 focus:ring-blue-500 transition-all duration-200"
              />
            </div>
            <div className="space-y-2">
              <label className="flex items-center text-sm font-semibold text-gray-700">
                <CalendarIcon className="h-4 w-4 mr-2 text-gray-500" />
                To Date
              </label>
              <DatePicker
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full border-gray-300 rounded-lg shadow-sm focus:border-blue-500 focus:ring-blue-500 transition-all duration-200"
              />
            </div>
            <div className="space-y-2">
              <label className="flex items-center text-sm font-semibold text-gray-700">
                <SearchIcon className="h-4 w-4 mr-2 text-gray-500" />
                Search Jobs
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                  <SearchIcon className="h-5 w-5 text-gray-400" />
                </div>
                <Input
                  type="search"
                  placeholder="Search by Job ID or Client name..."
                  value={search}
                  onChange={(e) => debouncedSearch(e.target.value)}
                  className="pl-10 border-gray-300 rounded-lg shadow-sm focus:border-blue-500 focus:ring-blue-500 transition-all duration-200"
                />
              </div>
            </div>
          </div>
        </Card>        {/* Enhanced Table Section */}
        <Card className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
          <div className="p-6 bg-gradient-to-r from-gray-50 to-slate-50 border-b border-gray-200">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-800 flex items-center">
                  <ClipboardListIcon className="h-5 w-5 mr-2 text-gray-600" />
                  Sales Data Table
                </h3>
                <p className="text-sm text-gray-600 mt-1">
                  Showing {Math.min((currentPage - 1) * entriesPerPage + 1, filteredData.length)} to{" "}
                  {Math.min(currentPage * entriesPerPage, filteredData.length)} of {filteredData.length} entries
                </p>
              </div>
              <div className="flex items-center space-x-3">
                <label className="text-sm font-medium text-gray-700">Rows per page:</label>
                <select
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white shadow-sm focus:border-blue-500 focus:ring-blue-500 transition-all duration-200"
                  value={entriesPerPage}
                  onChange={(e) => {
                    setEntriesPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <Table
              columns={columns}
              data={paginatedData}
              isLoading={isLoading}
            />
          </div>          {/* Enhanced Smart Pagination */}
          {totalPages > 1 && (
            <div className="px-6 py-4 border-t border-gray-200 bg-gradient-to-r from-gray-50 to-slate-50">
              <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                {/* Pagination Info */}
                <div className="text-sm text-gray-600 font-medium">
                  Page {currentPage} of {totalPages} ({filteredData.length} total entries)
                </div>
                
                {/* Smart Pagination Controls */}
                <div className="flex items-center space-x-2">
                  {/* First Page */}
                  <Button
                    variant="secondary"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(1)}
                    className="px-3 py-2 text-sm bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm border border-gray-300 transition-all duration-200 hover:shadow-md"
                  >
                    <ChevronDoubleLeftIcon className="h-4 w-4" />
                  </Button>
                  
                  {/* Previous Page */}
                  <Button
                    variant="secondary"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(currentPage - 1)}
                    className="px-3 py-2 text-sm bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm border border-gray-300 transition-all duration-200 hover:shadow-md flex items-center space-x-1"
                  >
                    <ChevronLeftIcon className="h-4 w-4" />
                    <span className="hidden sm:inline">Previous</span>
                  </Button>
                  
                  {/* Page Numbers with Smart Ellipsis */}
                  <div className="flex items-center space-x-1">
                    {(() => {
                      const pages = [];
                      const showEllipsis = totalPages > 7;
                      
                      if (!showEllipsis) {
                        // Show all pages if 7 or fewer
                        for (let i = 1; i <= totalPages; i++) {
                          pages.push(
                            <Button
                              key={i}
                              variant={currentPage === i ? "primary" : "secondary"}
                              onClick={() => setCurrentPage(i)}
                              className={`px-3 py-2 text-sm min-w-[40px] transition-all duration-200 ${
                                currentPage === i
                                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-md'
                                  : 'bg-white hover:bg-gray-50 border border-gray-300 shadow-sm hover:shadow-md'
                              }`}
                            >
                              {i}
                            </Button>
                          );
                        }
                      } else {
                        // Smart pagination for many pages
                        if (currentPage <= 3) {
                          // Show first 3, ellipsis, last
                          for (let i = 1; i <= 3; i++) {
                            pages.push(
                              <Button
                                key={i}
                                variant={currentPage === i ? "primary" : "secondary"}
                                onClick={() => setCurrentPage(i)}
                                className={`px-3 py-2 text-sm min-w-[40px] transition-all duration-200 ${
                                  currentPage === i
                                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-md'
                                    : 'bg-white hover:bg-gray-50 border border-gray-300 shadow-sm hover:shadow-md'
                                }`}
                              >
                                {i}
                              </Button>
                            );
                          }
                          pages.push(<span key="ellipsis1" className="px-2 py-2 text-gray-500">...</span>);
                          pages.push(
                            <Button
                              key={totalPages}
                              variant="secondary"
                              onClick={() => setCurrentPage(totalPages)}
                              className="px-3 py-2 text-sm min-w-[40px] bg-white hover:bg-gray-50 border border-gray-300 shadow-sm hover:shadow-md transition-all duration-200"
                            >
                              {totalPages}
                            </Button>
                          );
                        } else if (currentPage >= totalPages - 2) {
                          // Show first, ellipsis, last 3
                          pages.push(
                            <Button
                              key={1}
                              variant="secondary"
                              onClick={() => setCurrentPage(1)}
                              className="px-3 py-2 text-sm min-w-[40px] bg-white hover:bg-gray-50 border border-gray-300 shadow-sm hover:shadow-md transition-all duration-200"
                            >
                              1
                            </Button>
                          );
                          pages.push(<span key="ellipsis2" className="px-2 py-2 text-gray-500">...</span>);
                          for (let i = totalPages - 2; i <= totalPages; i++) {
                            pages.push(
                              <Button
                                key={i}
                                variant={currentPage === i ? "primary" : "secondary"}
                                onClick={() => setCurrentPage(i)}
                                className={`px-3 py-2 text-sm min-w-[40px] transition-all duration-200 ${
                                  currentPage === i
                                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-md'
                                    : 'bg-white hover:bg-gray-50 border border-gray-300 shadow-sm hover:shadow-md'
                                }`}
                              >
                                {i}
                              </Button>
                            );
                          }
                        } else {
                          // Show first, ellipsis, current-1, current, current+1, ellipsis, last
                          pages.push(
                            <Button
                              key={1}
                              variant="secondary"
                              onClick={() => setCurrentPage(1)}
                              className="px-3 py-2 text-sm min-w-[40px] bg-white hover:bg-gray-50 border border-gray-300 shadow-sm hover:shadow-md transition-all duration-200"
                            >
                              1
                            </Button>
                          );
                          pages.push(<span key="ellipsis3" className="px-2 py-2 text-gray-500">...</span>);
                          for (let i = currentPage - 1; i <= currentPage + 1; i++) {
                            pages.push(
                              <Button
                                key={i}
                                variant={currentPage === i ? "primary" : "secondary"}
                                onClick={() => setCurrentPage(i)}
                                className={`px-3 py-2 text-sm min-w-[40px] transition-all duration-200 ${
                                  currentPage === i
                                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-md'
                                    : 'bg-white hover:bg-gray-50 border border-gray-300 shadow-sm hover:shadow-md'
                                }`}
                              >
                                {i}
                              </Button>
                            );
                          }
                          pages.push(<span key="ellipsis4" className="px-2 py-2 text-gray-500">...</span>);
                          pages.push(
                            <Button
                              key={totalPages}
                              variant="secondary"
                              onClick={() => setCurrentPage(totalPages)}
                              className="px-3 py-2 text-sm min-w-[40px] bg-white hover:bg-gray-50 border border-gray-300 shadow-sm hover:shadow-md transition-all duration-200"
                            >
                              {totalPages}
                            </Button>
                          );
                        }
                      }
                      
                      return pages;
                    })()}
                  </div>
                  
                  {/* Next Page */}
                  <Button
                    variant="secondary"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage(currentPage + 1)}
                    className="px-3 py-2 text-sm bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm border border-gray-300 transition-all duration-200 hover:shadow-md flex items-center space-x-1"
                  >
                    <span className="hidden sm:inline">Next</span>
                    <ChevronRightIcon className="h-4 w-4" />
                  </Button>
                  
                  {/* Last Page */}
                  <Button
                    variant="secondary"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage(totalPages)}
                    className="px-3 py-2 text-sm bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm border border-gray-300 transition-all duration-200 hover:shadow-md"
                  >
                    <ChevronDoubleRightIcon className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}
      </Card>
      </div>
    </div>
  );
};

export default SalesReport;
