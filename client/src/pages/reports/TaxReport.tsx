import React, { useState, useEffect } from 'react';
import { useHistory } from 'react-router-dom';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { Table } from '../../components/Table';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import DatePicker from '../../components/DatePicker';
import { Card } from '../../components/Card';
import { api } from '../../utils/apiConfig';
import { toast } from 'react-toastify';
import { DownloadIcon, SearchIcon } from '@heroicons/react/outline';

interface TaxReportItem {
  id: number;
  name: string;
  description: string | null;
  rate: number;
  amount: number;
  jobCount: number;
}

// Define a column type that matches what the Table component expects
interface TableColumn<T> {
  header: string | React.ReactNode;
  accessor: keyof T | ((item: T) => React.ReactNode);
  sortable?: boolean;
  onClick?: () => void;
}

const TaxReport: React.FC = () => {
  const history = useHistory();
  const [isLoading, setIsLoading] = useState(true);
  const [taxReport, setTaxReport] = useState<TaxReportItem[]>([]);
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState<string>(
    format(startOfMonth(new Date()), 'yyyy-MM-dd')
  );
  const [endDate, setEndDate] = useState<string>(
    format(endOfMonth(new Date()), 'yyyy-MM-dd')
  );
  const [showOnlyPaid, setShowOnlyPaid] = useState(false);
  const [selectedTaxName, setSelectedTaxName] = useState<string>('');
  const [taxNames, setTaxNames] = useState<string[]>([]);
  const [entriesPerPage, setEntriesPerPage] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalAmount, setTotalAmount] = useState<number>(0);

  // Filter data based on user inputs
  const filteredData = taxReport.filter(item => {
    const matchesSearch = 
      search === '' || 
      item.name.toLowerCase().includes(search.toLowerCase()) || 
      (item.description && item.description.toLowerCase().includes(search.toLowerCase()));
      
    const matchesTaxName = selectedTaxName === '' || item.name === selectedTaxName;
    
    return matchesSearch && matchesTaxName;
  });

  // Calculate pagination
  const totalPages = Math.ceil(filteredData.length / entriesPerPage);
  const paginatedData = filteredData.slice(
    (currentPage - 1) * entriesPerPage,
    currentPage * entriesPerPage
  );

  // Fetch tax report data
  const fetchTaxReport = async () => {
    setIsLoading(true);
    try {
      const response = await api.get('/reports/tax', {
        params: {
          from: startDate,
          to: endDate,
          paid: showOnlyPaid
        }
      });
      
      if (response.data && response.data.data) {
        setTaxReport(response.data.data);
        
        // Calculate total amount
        const total = response.data.data.reduce(
          (sum: number, item: TaxReportItem) => sum + item.amount, 
          0
        );
        setTotalAmount(total);
          // Extract unique tax names for filter dropdown
        const uniqueTaxNames = [...new Set(response.data.data.map((item: TaxReportItem) => item.name))] as string[];
        setTaxNames(uniqueTaxNames);
      }
    } catch (error) {
      console.error('Error fetching tax report:', error);
      toast.error('Failed to load tax report data');
    } finally {
      setIsLoading(false);
    }
  };

  // Export data to CSV
  const exportToCsv = () => {
    const headers = ['Name', 'Description', 'Rate (%)', 'Amount ($)', 'Jobs'];
      // Format each item into CSV row
    const csvRows = filteredData.map(item => [
      item.name,
      item.description || '',
      item.rate.toFixed(2),
      item.amount.toFixed(2),
      item.jobCount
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
    link.setAttribute('download', `tax-report-${startDate}-to-${endDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  useEffect(() => {
    fetchTaxReport();
  }, [startDate, endDate, showOnlyPaid]);

  // Define the columns for the tax report table
  const columns: TableColumn<TaxReportItem>[] = [
    {
      header: 'Name',
      accessor: 'name' as keyof TaxReportItem,
      sortable: true,
    },
    {
      header: 'Description',
      accessor: (item: TaxReportItem) => item.description || '-',
      sortable: true,
    },    {
      header: 'Rate (%)',
      accessor: (item: TaxReportItem) => item.rate.toFixed(2) + '%',
      sortable: true,
    },
    {
      header: 'Amount ($)',
      accessor: (item: TaxReportItem) => `$${item.amount.toFixed(2)}`,
      sortable: true,
    },
    {
      header: 'Jobs',
      accessor: 'jobCount' as keyof TaxReportItem,
      sortable: true,
    },
  ];

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 mb-1">
            Total Tax Collected: ${totalAmount.toFixed(2)}
          </h1>
          <p className="text-sm text-gray-600">
            Tax report from {format(new Date(startDate), 'MMM d, yyyy')} to {format(new Date(endDate), 'MMM d, yyyy')}
          </p>
        </div>
          <Button
          variant="secondary"
          className="mt-3 md:mt-0 flex items-center"
          onClick={exportToCsv}
        >
          <DownloadIcon className="h-5 w-5 mr-2" />
          Export CSV
        </Button>
      </div>

      <div className="bg-white rounded-lg shadow-md p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">From</label>
            <DatePicker
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">To</label>
            <DatePicker
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tax Type</label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
              value={selectedTaxName}
              onChange={(e) => setSelectedTaxName(e.target.value)}
            >
              <option value="">All Tax Types</option>
              {taxNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <label className="flex items-center text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 text-yellow-500 focus:ring-yellow-400 border-gray-300 rounded"
                checked={showOnlyPaid}
                onChange={(e) => setShowOnlyPaid(e.target.checked)}
              />
              <span className="ml-2">Show only paid jobs</span>
            </label>
          </div>
        </div>
        
        <div className="relative">
          <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
            <SearchIcon className="h-5 w-5 text-gray-400" />
          </div>
          <Input
            type="search"
            placeholder="Search by name or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <Card>
        <div className="mb-4 flex justify-between items-center">
          <div>
            <label className="text-sm text-gray-600">Show entries: </label>
            <select
              className="ml-2 border border-gray-300 rounded px-2 py-1 text-sm"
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
          <div className="text-sm text-gray-600">
            Showing {Math.min((currentPage - 1) * entriesPerPage + 1, filteredData.length)} to{" "}
            {Math.min(currentPage * entriesPerPage, filteredData.length)} of {filteredData.length} entries
          </div>
        </div>

        <Table
          columns={columns}
          data={paginatedData}
          isLoading={isLoading}
        />

        {totalPages > 1 && (
          <div className="flex justify-center mt-6">
            <div className="flex space-x-1">              <Button
                variant="secondary"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(currentPage - 1)}
                className="px-3 py-1"
              >
                Previous
              </Button>              {[...Array(totalPages)].map((_, index) => (
                <Button
                  key={index}
                  variant={currentPage === index + 1 ? "primary" : "secondary"}
                  onClick={() => setCurrentPage(index + 1)}
                  className="px-3 py-1"
                >
                  {index + 1}
                </Button>
              ))}<Button
                variant="secondary"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(currentPage + 1)}
                className="px-3 py-1"
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};

export default TaxReport;