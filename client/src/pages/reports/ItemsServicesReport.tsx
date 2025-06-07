import React, { useState, useEffect, useRef } from 'react';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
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
  ChevronDoubleRightIcon,
  CogIcon,
  TagIcon,
  CubeIcon
} from '@heroicons/react/outline';
import debounce from 'lodash/debounce';

interface ItemServiceData {
  id: number;
  name: string;
  description: string;
  category: string;
  type: 'Service' | 'Item';
  unitsSold: number;
  salesPrice: number;
  cost: number;
  profitMargin: number;
  totalRevenue: number;
  totalCost: number;
  totalProfit: number;
  averagePrice: number;
  averageCost: number;
  jobsCount: number;
}

interface ReportSummary {
  totalRevenue: number;
  totalCost: number;
  totalProfit: number;
  totalProfitMargin: number;
  totalItemsSold: number;
  servicesCount: number;
  itemsCount: number;
  topPerformingItems: ItemServiceData[];
  lowProfitMarginItems: ItemServiceData[];
}

interface TableColumn<T> {
  header: string | React.ReactNode;
  accessor: keyof T | ((item: T) => React.ReactNode);
  sortable?: boolean;
}

interface ColumnDefinition {
  id: string;
  header: string;
  selected: boolean;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

const ItemsServicesReport: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [reportData, setReportData] = useState<ItemServiceData[]>([]);
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [isColumnFilterOpen, setIsColumnFilterOpen] = useState(false);
  const [showSaveFeedback, setShowSaveFeedback] = useState(false);
  const columnFilterRef = useRef<HTMLDivElement>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const itemsPerPage = 25;

  // Date filtering
  const [startDate, setStartDate] = useState<Date>(startOfMonth(new Date()));
  const [endDate, setEndDate] = useState<Date>(endOfMonth(new Date()));

  const [columnDefinitions, setColumnDefinitions] = useState<ColumnDefinition[]>([
    { id: 'name', header: 'Item/Service Name', selected: true },
    { id: 'type', header: 'Type', selected: true },
    { id: 'category', header: 'Category', selected: true },
    { id: 'unitsSold', header: 'Units Sold', selected: true },
    { id: 'salesPrice', header: 'Avg Sales Price', selected: true },
    { id: 'cost', header: 'Avg Cost', selected: true },
    { id: 'totalRevenue', header: 'Total Revenue', selected: true },
    { id: 'totalProfit', header: 'Total Profit', selected: true },
    { id: 'profitMargin', header: 'Profit Margin %', selected: true },
    { id: 'jobsCount', header: 'Jobs Used', selected: true },
    { id: 'description', header: 'Description', selected: false },
    { id: 'totalCost', header: 'Total Cost', selected: false }
  ]);

  const fetchReportData = async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams({
        startDate: format(startDate, 'yyyy-MM-dd'),
        endDate: format(endDate, 'yyyy-MM-dd'),
        page: currentPage.toString(),
        limit: itemsPerPage.toString(),
        ...(search && { search }),
        ...(selectedCategory && { category: selectedCategory }),
        ...(selectedType && { type: selectedType })
      });

      const response = await api.get(`/reports/items-services?${params}`);
      if (response.data.success) {
        setReportData(response.data.data.data);
        setSummary(response.data.data.summary);
        setTotalPages(response.data.data.pagination.totalPages);
        setTotalRecords(response.data.data.pagination.total);
      }
    } catch (error) {
      console.error('Error fetching items & services report:', error);
      toast.error('Error fetching report data');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await api.get('/reports/items-services/categories');
      if (response.data.success) {
        setCategories(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchReportData();
  }, [startDate, endDate, currentPage, selectedCategory, selectedType]);

  const debouncedSearch = debounce((searchTerm: string) => {
    setSearch(searchTerm);
    setCurrentPage(1);
    fetchReportData();
  }, 500);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    debouncedSearch(e.target.value);
  };

  const handleColumnToggle = (columnId: string) => {
    setColumnDefinitions(prev =>
      prev.map(col =>
        col.id === columnId ? { ...col, selected: !col.selected } : col
      )
    );
  };

  const handleSaveColumns = () => {
    setShowSaveFeedback(true);
    setTimeout(() => setShowSaveFeedback(false), 2000);
    setIsColumnFilterOpen(false);
  };

  const getVisibleColumns = (): TableColumn<ItemServiceData>[] => {
    const selectedColumns = columnDefinitions.filter(col => col.selected);
    
    return selectedColumns.map(col => {
      switch (col.id) {
        case 'name':
          return {
            header: 'Item/Service Name',
            accessor: 'name',
            sortable: true
          };
        case 'type':
          return {
            header: 'Type',
            accessor: (item) => (
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                item.type === 'Service' 
                  ? 'bg-blue-100 text-blue-800' 
                  : 'bg-green-100 text-green-800'
              }`}>
                {item.type}
              </span>
            ),
            sortable: true
          };
        case 'category':
          return {
            header: 'Category',
            accessor: 'category',
            sortable: true
          };
        case 'unitsSold':
          return {
            header: 'Units Sold',
            accessor: (item) => item.unitsSold.toLocaleString(),
            sortable: true
          };
        case 'salesPrice':
          return {
            header: 'Avg Sales Price',
            accessor: (item) => `$${item.salesPrice.toFixed(2)}`,
            sortable: true
          };
        case 'cost':
          return {
            header: 'Avg Cost',
            accessor: (item) => `$${item.cost.toFixed(2)}`,
            sortable: true
          };
        case 'totalRevenue':
          return {
            header: 'Total Revenue',
            accessor: (item) => `$${item.totalRevenue.toFixed(2)}`,
            sortable: true
          };
        case 'totalProfit':
          return {
            header: 'Total Profit',
            accessor: (item) => (
              <span className={item.totalProfit >= 0 ? 'text-green-600' : 'text-red-600'}>
                ${item.totalProfit.toFixed(2)}
              </span>
            ),
            sortable: true
          };
        case 'profitMargin':
          return {
            header: 'Profit Margin %',
            accessor: (item) => (
              <span className={item.profitMargin >= 0 ? 'text-green-600' : 'text-red-600'}>
                {item.profitMargin.toFixed(1)}%
              </span>
            ),
            sortable: true
          };
        case 'jobsCount':
          return {
            header: 'Jobs Used',
            accessor: (item) => item.jobsCount.toLocaleString(),
            sortable: true
          };
        case 'description':
          return {
            header: 'Description',
            accessor: (item) => (
              <div className="max-w-xs truncate" title={item.description}>
                {item.description || '-'}
              </div>
            ),
            sortable: false
          };
        case 'totalCost':
          return {
            header: 'Total Cost',
            accessor: (item) => `$${item.totalCost.toFixed(2)}`,
            sortable: true
          };
        default:
          return {
            header: col.header,
            accessor: col.id as keyof ItemServiceData,
            sortable: true
          };
      }
    });
  };

  const exportToCSV = () => {
    if (!reportData.length) {
      toast.error('No data to export');
      return;
    }

    const headers = getVisibleColumns().map(col => 
      typeof col.header === 'string' ? col.header : 'Column'
    );
    
    const rows = reportData.map(item => 
      getVisibleColumns().map(col => {
        if (typeof col.accessor === 'function') {
          // For functions, return the raw value
          switch (col.header) {
            case 'Type': return item.type;
            case 'Units Sold': return item.unitsSold;
            case 'Avg Sales Price': return item.salesPrice;
            case 'Avg Cost': return item.cost;
            case 'Total Revenue': return item.totalRevenue;
            case 'Total Profit': return item.totalProfit;
            case 'Profit Margin %': return item.profitMargin;
            case 'Jobs Used': return item.jobsCount;
            case 'Description': return item.description || '';
            case 'Total Cost': return item.totalCost;
            default: return '';
          }
        }
        return item[col.accessor as keyof ItemServiceData];
      })
    );

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `items-services-report-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);
  };

  // Chart data preparation
  const chartData = reportData.slice(0, 10).map(item => ({
    name: item.name.length > 15 ? item.name.substring(0, 12) + '...' : item.name,
    revenue: item.totalRevenue,
    profit: item.totalProfit,
    margin: item.profitMargin
  }));

  const typeDistribution = summary ? [
    { name: 'Services', value: summary.servicesCount, count: summary.servicesCount },
    { name: 'Items', value: summary.itemsCount, count: summary.itemsCount }
  ] : [];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Items & Services Report</h1>
          <p className="text-gray-600">Analyze performance of your items and services</p>
        </div>
        <div className="flex gap-3">
          <Button
            onClick={() => fetchReportData()}
            variant="secondary"
            className="flex items-center gap-2"
          >
            <RefreshIcon className="h-4 w-4" />
            Refresh
          </Button>
          <Button
            onClick={exportToCSV}
            variant="primary"
            className="flex items-center gap-2"
          >
            <DownloadIcon className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Start Date
            </label>            <DatePicker
              value={format(startDate, 'yyyy-MM-dd')}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setStartDate(new Date(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              End Date
            </label>            <DatePicker
              value={format(endDate, 'yyyy-MM-dd')}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEndDate(new Date(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Type
            </label>
            <select
              value={selectedType}
              onChange={(e) => {
                setSelectedType(e.target.value);
                setCurrentPage(1);
              }}
              className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
            >
              <option value="">All Types</option>
              <option value="Service">Services</option>
              <option value="Item">Items</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Category
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setCurrentPage(1);
              }}
              className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
            >
              <option value="">All Categories</option>
              {categories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Search
            </label>
            <div className="relative">
              <Input
                type="text"
                placeholder="Search items/services..."
                onChange={handleSearchChange}
                className="pl-10"
              />
              <SearchIcon className="h-5 w-5 text-gray-400 absolute left-3 top-2.5" />
            </div>
          </div>
        </div>
      </Card>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <CurrencyDollarIcon className="h-8 w-8 text-green-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total Revenue
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    ${summary.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </dd>
                </dl>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <TrendingUpIcon className="h-8 w-8 text-blue-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total Profit
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    ${summary.totalProfit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </dd>
                </dl>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <ChartBarIcon className="h-8 w-8 text-purple-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Profit Margin
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {summary.totalProfitMargin.toFixed(1)}%
                  </dd>
                </dl>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <CubeIcon className="h-8 w-8 text-orange-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Items Sold
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {summary.totalItemsSold.toLocaleString()}
                  </dd>
                </dl>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Top Performers by Revenue
          </h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="name" 
                  angle={-45}
                  textAnchor="end"
                  height={80}
                  interval={0}
                />
                <YAxis />
                <Tooltip 
                  formatter={(value: number, name: string) => [
                    name === 'margin' ? `${value.toFixed(1)}%` : `$${value.toFixed(2)}`,
                    name === 'revenue' ? 'Revenue' : name === 'profit' ? 'Profit' : 'Margin %'
                  ]}
                />
                <Bar dataKey="revenue" fill="#0088FE" name="revenue" />
                <Bar dataKey="profit" fill="#00C49F" name="profit" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Items vs Services
          </h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={typeDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, count }) => `${name}: ${count}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {typeDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Data Table */}
      <Card className="overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
          <h3 className="text-lg font-medium text-gray-900">
            Items & Services Details
          </h3>
          <div className="relative" ref={columnFilterRef}>
            <Button
              onClick={() => setIsColumnFilterOpen(!isColumnFilterOpen)}
              variant="secondary"
              className="flex items-center gap-2"
            >
              <CogIcon className="h-4 w-4" />
              Columns
            </Button>
            {isColumnFilterOpen && (
              <div className="absolute right-0 top-full mt-2 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
                <div className="p-4">
                  <h4 className="text-sm font-medium text-gray-900 mb-3">Show Columns</h4>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {columnDefinitions.map(col => (
                      <label key={col.id} className="flex items-center">
                        <input
                          type="checkbox"
                          checked={col.selected}
                          onChange={() => handleColumnToggle(col.id)}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="ml-2 text-sm text-gray-700">{col.header}</span>
                      </label>
                    ))}
                  </div>
                  <div className="mt-4 flex justify-between">
                    <Button
                      onClick={() => setIsColumnFilterOpen(false)}
                      variant="secondary"
                      size="sm"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleSaveColumns}
                      variant="primary"
                      size="sm"
                    >
                      Save
                    </Button>
                  </div>
                  {showSaveFeedback && (
                    <div className="mt-2 text-sm text-green-600">
                      Column preferences saved!
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>        <Table
          data={reportData}
          columns={getVisibleColumns()}
          isLoading={isLoading}
        />

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
            <div className="flex-1 flex justify-between sm:hidden">
              <Button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                variant="secondary"
              >
                Previous
              </Button>
              <Button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                variant="secondary"
              >
                Next
              </Button>
            </div>
            <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-gray-700">
                  Showing{' '}
                  <span className="font-medium">
                    {(currentPage - 1) * itemsPerPage + 1}
                  </span>{' '}
                  to{' '}
                  <span className="font-medium">
                    {Math.min(currentPage * itemsPerPage, totalRecords)}
                  </span>{' '}
                  of{' '}
                  <span className="font-medium">{totalRecords}</span> results
                </p>
              </div>
              <div>
                <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                  <Button
                    onClick={() => setCurrentPage(1)}
                    disabled={currentPage === 1}
                    variant="secondary"
                    className="rounded-l-md"
                  >
                    <ChevronDoubleLeftIcon className="h-4 w-4" />
                  </Button>
                  <Button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    variant="secondary"
                  >
                    <ChevronLeftIcon className="h-4 w-4" />
                  </Button>
                  <span className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-700">
                    Page {currentPage} of {totalPages}
                  </span>
                  <Button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    variant="secondary"
                  >
                    <ChevronRightIcon className="h-4 w-4" />
                  </Button>
                  <Button
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={currentPage === totalPages}
                    variant="secondary"
                    className="rounded-r-md"
                  >
                    <ChevronDoubleRightIcon className="h-4 w-4" />
                  </Button>
                </nav>
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};

export default ItemsServicesReport;
