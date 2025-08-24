import React, { useState, useEffect, useMemo } from 'react';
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
import debounce from 'lodash/debounce';

interface Payment {
  id: number;
  amount: number;
  paymentDate: string;
  paymentMethod: string;  
  transactionId: string | null;
  status: string;
  description: string | null;
  tip: number | null;
  cardLast4?: string | null; // Make optional since it's not in the schema
  client: {
    id: number;
    name: string;
  };
  job: {
    id: number;
    jobType: {
      id: number;
      name: string;
    } | null;
  } | null;
  collectedBy: {
    id: number;
    name: string;
  } | null;
}

interface TableColumn<T> {
  header: string | React.ReactNode;
  accessor: keyof T | ((item: T) => React.ReactNode);
  sortable?: boolean;
  onClick?: () => void;
}

const PaymentsReport: React.FC = () => {
  const history = useHistory();
  const [isLoading, setIsLoading] = useState(true);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [search, setSearch] = useState('');  
  const [startDate, setStartDate] = useState<string>(
    format(startOfMonth(new Date()), 'yyyy-MM-dd')
  );
  const [endDate, setEndDate] = useState<string>(
    format(endOfMonth(new Date()), 'yyyy-MM-dd')
  );    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>('');
  const [paymentMethods, setPaymentMethods] = useState<string[]>(['Cash', 'Card', 'ACH', 'CHECK']);
  const [entriesPerPage, setEntriesPerPage] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalAmount, setTotalAmount] = useState<number>(0);
  const [totalTips, setTotalTips] = useState<number>(0);  
  
  // Filter data based on user inputs
  const filteredData = useMemo(() => {
    return payments.filter(payment => {
      const matchesSearch = 
        search === '' || 
        (payment.transactionId && payment.transactionId.toLowerCase().includes(search.toLowerCase())) ||
        (payment.client.name.toLowerCase().includes(search.toLowerCase())) ||
        (payment.collectedBy && payment.collectedBy.name.toLowerCase().includes(search.toLowerCase()));
      
      const matchesPaymentMethod = 
        selectedPaymentMethod === '' || 
        payment.paymentMethod === selectedPaymentMethod;
      
      return matchesSearch && matchesPaymentMethod;
    });
  }, [payments, search, selectedPaymentMethod]);

  // Calculate pagination
  const totalPages = Math.ceil(filteredData.length / entriesPerPage);
  const paginatedData = filteredData.slice(
    (currentPage - 1) * entriesPerPage,
    currentPage * entriesPerPage
  );    // Fetch payment methods for filtering
  const fetchPaymentMethods = async () => {
    try {
      const response = await api.get('/reports/payment/methods');
      if (response.data && response.data.data && response.data.data.length > 0) {
        console.log('Payment methods from API:', response.data.data);
        setPaymentMethods(response.data.data);
      } else {
        console.log('No payment methods from API, using defaults');
        // We're already using default payment methods from useState initialization
      }
    } catch (error) {
      console.error('Error fetching payment methods:', error);
      // No need to set default payment methods as they're already set in useState
    }
  };
  
  // Fetch payment data
  const fetchPayments = async () => {
    setIsLoading(true);
    try {
      const response = await api.get('/reports/payment/report', {
        params: {
          from: startDate,
          to: endDate,
          method: selectedPaymentMethod || undefined
        }
      });
      
      if (response.data && response.data.data) {
        setPayments(response.data.data);
        
        // Calculate total amount and tips
        const amount = response.data.data.reduce(
          (sum: number, payment: Payment) => sum + payment.amount, 
          0
        );
        
        const tips = response.data.data.reduce(
          (sum: number, payment: Payment) => sum + (payment.tip || 0), 
          0
        );
        setTotalAmount(amount);
        setTotalTips(tips);
      }
    } catch (error) {
      console.error('Error fetching payments report:', error);
      toast.error('Failed to load payments report data');
    } finally {
      setIsLoading(false);
    }
  };
  
  // Export data to CSV
  const exportToCsv = () => {
    const headers = ['ID', 'Amount', 'Date', 'Status', 'Type', 'Confirmation Code', 'Description', 'Client', 'Tip', 'Card', 'Technician', 'Job Type'];
    
    // Format each item into CSV row
    const csvRows = filteredData.map((payment: Payment) => [
      payment.id,
      payment.amount.toFixed(2),
      format(new Date(payment.paymentDate), 'MMM d, yyyy'),
      payment.status,
      payment.paymentMethod,
      payment.transactionId || '',
      payment.description || '',
      payment.client.name,
      (payment.tip || 0).toFixed(2),
      payment.cardLast4 ? `**** **** **** ${payment.cardLast4}` : '',
      payment.collectedBy ? payment.collectedBy.name : '',
      payment.job?.jobType?.name || ''
    ]);
    
    // Add headers and format as CSV
    const csvContent = [
      headers.join(','),
      ...csvRows.map((row: any[]) => row.join(','))
    ].join('\n');
    
    // Create and download the file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `payments-report-${startDate}-to-${endDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Debounced search handler
  const debouncedSearch = useMemo(
    () => debounce((value: string) => {
      setSearch(value);
    }, 300),
    []
  );  
  
  // Fetch data when filters change
  useEffect(() => {
    fetchPayments();
  }, [startDate, endDate, selectedPaymentMethod]);

  // Fetch payment methods when component mounts
  useEffect(() => {
    fetchPaymentMethods();
  }, []);
  
  // Go to job details when clicking on ID
  const handleJobClick = (jobId: number) => {
    if (jobId) {
      history.push(`/jobs/${jobId}`);
    }
  };

  const columns: TableColumn<Payment>[] = [
    {
      header: 'ID',
      accessor: (payment) => (
        <button 
          className="text-blue-600 hover:text-blue-800 font-medium"
          onClick={() => payment.job && handleJobClick(payment.job.id)}
        >
          {payment.id}
        </button>
      ),
      sortable: true,
    },
    {
      header: 'Amount',
      accessor: (payment) => `$${payment.amount.toFixed(2)}`,
      sortable: true,
    },
    {
      header: 'Payment Date',
      accessor: (payment) => format(new Date(payment.paymentDate), 'MMM d, yyyy'),
      sortable: true,
    },
    {
      header: 'Status',
      accessor: 'status' as keyof Payment,
      sortable: true,
    },
    {
      header: 'Type',
      accessor: 'paymentMethod' as keyof Payment,
      sortable: true,
    },
    {
      header: 'Confirmation Code',
      accessor: (payment) => payment.transactionId || '-',
      sortable: false,
    },
    {
      header: 'Description',
      accessor: (payment) => payment.description || '-',
      sortable: false,
    },
    {
      header: 'Client Name',
      accessor: (payment) => payment.client.name,
      sortable: true,
    },
    {
      header: 'Tip',
      accessor: (payment) => payment.tip ? `$${payment.tip.toFixed(2)}` : '$0.00',
      sortable: true,
    },
    {
      header: 'Card',
      accessor: (payment) => payment.cardLast4 ? `**** ${payment.cardLast4}` : '-',
      sortable: false,
    },
    {
      header: 'Technician',
      accessor: (payment) => payment.collectedBy ? payment.collectedBy.name : '-',
      sortable: true,
    },
    {
      header: 'Job Type',
      accessor: (payment) => payment.job?.jobType?.name || '-',
      sortable: true,
    },
  ];

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 mb-1">Payments Report</h1>
          <p className="text-sm text-gray-600">
            Report from {format(new Date(startDate), 'MMM d, yyyy')} to {format(new Date(endDate), 'MMM d, yyyy')}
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <Card>
          <div className="flex items-center">
            <div className="rounded-full bg-blue-100 p-3 mr-4">
              <svg className="h-6 w-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Total Amount</p>
              <p className="text-xl font-bold text-gray-900">${totalAmount.toFixed(2)}</p>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center">
            <div className="rounded-full bg-green-100 p-3 mr-4">
              <svg className="h-6 w-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Total Tips</p>
              <p className="text-xl font-bold text-gray-900">${totalTips.toFixed(2)}</p>
            </div>
          </div>
        </Card>
      </div>

      <div className="bg-white rounded-lg shadow-md p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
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
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Payment Method
            </label>
            <select
              className="w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              value={selectedPaymentMethod}
              onChange={(e) => setSelectedPaymentMethod(e.target.value)}
            >
              <option value="">All Payment Methods</option>
              {paymentMethods.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
          </div>
        </div>
        
        <div className="relative mb-2">
          <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
            <SearchIcon className="h-5 w-5 text-gray-400" />
          </div>
          <Input
            type="search"
            placeholder="Search by ID, client, or technician..."
            onChange={(e) => debouncedSearch(e.target.value)}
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
            <div className="flex space-x-1">
              <Button
                variant="secondary"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(currentPage - 1)}
                className="px-3 py-1"
              >
                Previous
              </Button>
              {[...Array(totalPages)].map((_, index) => (
                <Button
                  key={index}
                  variant={currentPage === index + 1 ? "primary" : "secondary"}
                  onClick={() => setCurrentPage(index + 1)}
                  className="px-3 py-1"
                >
                  {index + 1}
                </Button>
              ))}
              <Button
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

export default PaymentsReport;
