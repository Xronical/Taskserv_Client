import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
// import { Navbar } from '../components';
import { Card } from '../components';

const HomePage: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-gray-100">
      {/* <Navbar /> */}
      <main className="py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {/* Welcome Section */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">
              Welcome back, {user?.name}!
            </h1>
            <p className="mt-1 text-gray-600">
              Here's what's happening in your business today
            </p>
          </div>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card className="bg-white overflow-hidden">
              <div className="p-6">
                <div className="text-gray-500 text-sm font-medium">Active Jobs</div>
                <div className="mt-2 flex items-baseline">
                  <span className="text-3xl font-semibold text-gray-900">12</span>
                  <span className="ml-2 text-green-600 text-sm">+2 new</span>
                </div>
              </div>
            </Card>
            
            <Card className="bg-white overflow-hidden">
              <div className="p-6">
                <div className="text-gray-500 text-sm font-medium">Pending Estimates</div>
                <div className="mt-2 flex items-baseline">
                  <span className="text-3xl font-semibold text-gray-900">4</span>
                  <span className="ml-2 text-yellow-600 text-sm">2 awaiting approval</span>
                </div>
              </div>
            </Card>
            
            <Card className="bg-white overflow-hidden">
              <div className="p-6">
                <div className="text-gray-500 text-sm font-medium">Open Invoices</div>
                <div className="mt-2 flex items-baseline">
                  <span className="text-3xl font-semibold text-gray-900">$8,532</span>
                  <span className="ml-2 text-red-600 text-sm">3 overdue</span>
                </div>
              </div>
            </Card>
            
            <Card className="bg-white overflow-hidden">
              <div className="p-6">
                <div className="text-gray-500 text-sm font-medium">Active Leads</div>
                <div className="mt-2 flex items-baseline">
                  <span className="text-3xl font-semibold text-gray-900">7</span>
                  <span className="ml-2 text-blue-600 text-sm">5 new</span>
                </div>
              </div>
            </Card>
          </div>

          {/* Quick Actions */}
          <div className="mb-8">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Link
                to="/jobs/new"
                className="inline-flex items-center justify-center px-4 py-3 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors duration-150"
              >
                Create New Job
              </Link>
              <Link
                to="/estimates/new"
                className="inline-flex items-center justify-center px-4 py-3 border border-blue-600 text-sm font-medium rounded-md text-blue-600 bg-white hover:bg-blue-50 transition-colors duration-150"
              >
                Create Estimate
              </Link>
              <Link
                to="/clients/new"
                className="inline-flex items-center justify-center px-4 py-3 border border-blue-600 text-sm font-medium rounded-md text-blue-600 bg-white hover:bg-blue-50 transition-colors duration-150"
              >
                Add New Client
              </Link>
              <Link
                to="/invoices/new"
                className="inline-flex items-center justify-center px-4 py-3 border border-blue-600 text-sm font-medium rounded-md text-blue-600 bg-white hover:bg-blue-50 transition-colors duration-150"
              >
                Create Invoice
              </Link>
            </div>
          </div>

          {/* Recent Activity */}
          <div>
            <h2 className="text-lg font-medium text-gray-900 mb-4">Recent Activity</h2>
            <Card className="bg-white overflow-hidden">
              <div className="divide-y divide-gray-200">
                <div className="p-4 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-900">New job created</p>
                      <p className="text-sm text-gray-500">AC Repair - John Smith</p>
                    </div>
                    <span className="text-sm text-gray-500">2 hours ago</span>
                  </div>
                </div>
                <div className="p-4 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-900">Estimate approved</p>
                      <p className="text-sm text-gray-500">Plumbing work - Sarah Johnson</p>
                    </div>
                    <span className="text-sm text-gray-500">5 hours ago</span>
                  </div>
                </div>
                <div className="p-4 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-900">Payment received</p>
                      <p className="text-sm text-gray-500">Invoice #1234 - $750.00</p>
                    </div>
                    <span className="text-sm text-gray-500">1 day ago</span>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

export default HomePage;
