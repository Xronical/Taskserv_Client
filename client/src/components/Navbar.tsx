import React from 'react';
import { useAuth } from '../hooks/useAuth';
import { useHistory } from 'react-router-dom';

export const Navbar: React.FC = () => {
  const { logout, user } = useAuth();
  const history = useHistory();
  return (
    <nav className="bg-white border-b border-gray-200 fixed w-full z-50 shadow-sm">
      <div className="px-4 py-3 flex justify-between items-center">
        <div className="flex items-center">
          <img src="/logo.svg" alt="TaskServ Logo" className="h-8 w-auto mr-2" />
          <span className="text-xl font-semibold text-gray-800">TaskServ CRM</span>
        </div>
        <div className="flex items-center space-x-4">
          {/* Notification bell */}
          <button className="p-1 text-gray-400 hover:text-gray-500 focus:outline-none">
            <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
          </button>
          {/* Placeholder for user profile */}          <div className="flex items-center">
            <img
              src={`https://ui-avatars.com/api/?name=${user?.name || 'User'}&background=0D8ABC&color=fff`}
              alt="Profile"
              className="h-8 w-8 rounded-full mr-2 border-2 border-blue-500"
            />
            <div className="flex flex-col items-start">
              <span className="text-sm font-medium text-gray-900">{user?.name || 'User'}</span>
              <button
                onClick={() => {
                  logout();
                  history.push('/login');
                }}
                className="text-xs text-red-600 hover:text-red-800 font-medium mt-0.5"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};
