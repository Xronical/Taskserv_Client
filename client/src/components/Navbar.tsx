import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useHistory } from 'react-router-dom';
import { Menu, Search, Bell, Settings, LogOut, User, ChevronDown, Plus, Calendar, FileText, Users } from 'lucide-react';
import { Breadcrumb } from './Breadcrumb';

interface NavbarProps {
  toggleSidebar?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ toggleSidebar }) => {
  const { logout, user, loading } = useAuth();
  const history = useHistory();
  
  // Debug logging
  console.log('🔍 Navbar - useAuth values:', { user, loading });
  
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [quickActionsOpen, setQuickActionsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notificationCount] = useState(3); // Mock notification count
  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.navbar-profile-dropdown-container')) {
        setProfileDropdownOpen(false);
      }
      if (!target.closest('.navbar-quick-actions-container')) {
        setQuickActionsOpen(false);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      // Implement search functionality
      console.log('Searching for:', searchQuery);
    }
  };  return (
    <nav className="navbar-backdrop border-b border-gray-200/50 sticky top-0 z-50 shadow-lg shadow-gray-900/5">
      <div className="px-4 lg:px-6 py-3 flex justify-between items-center">
        {/* Left section */}
        <div className="flex items-center space-x-4">
          {/* Mobile menu button */}
          {toggleSidebar && (
            <button 
              onClick={toggleSidebar}
              className="group p-2 rounded-xl text-gray-500 hover:text-gray-700 hover:bg-gray-100 md:hidden transition-all duration-200"
              aria-label="Toggle sidebar"
            >
              <Menu size={20} className="group-hover:scale-110 transition-transform duration-200" />
            </button>
          )}

          {/* Logo section - hidden on mobile when sidebar is available */}
          <div className={`flex items-center ${toggleSidebar ? 'hidden md:flex' : 'flex'}`}>
            <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center mr-3 shadow-lg">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">
              TaskServ CRM
            </span>
          </div>
        </div>

        {/* Center section - Search */}
        <div className="flex-1 max-w-md mx-4 lg:mx-8">
          <form onSubmit={handleSearch} className="relative">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />              <input
                type="text"
                placeholder="Search jobs, clients, invoices..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="search-input-enhanced w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 hover:bg-gray-100 focus:bg-white"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          </form>
        </div>        {/* Right section */}
        <div className="flex items-center space-x-2">
          {/* Quick Actions */}
          <div className="relative navbar-quick-actions-container">
            <button 
              onClick={() => setQuickActionsOpen(!quickActionsOpen)}
              className="flex items-center space-x-1 px-3 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-xl transition-all duration-200 group"
              title="Quick Actions"
            >
              <Plus size={16} className="group-hover:scale-110 transition-transform duration-200" />
              <span className="hidden sm:inline text-sm font-medium">Create</span>
              <ChevronDown 
                size={14} 
                className={`transition-transform duration-200 ${quickActionsOpen ? 'rotate-180' : ''}`} 
              />
            </button>

            {quickActionsOpen && (
              <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl shadow-lg ring-1 ring-gray-900/10 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                <button
                  onClick={() => {
                    setQuickActionsOpen(false);
                    history.push('/jobs/new');
                  }}
                  className="flex items-center w-full px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors duration-150"
                >
                  <Settings size={16} className="mr-3 text-blue-500" />
                  New Job
                </button>
                
                <button
                  onClick={() => {
                    setQuickActionsOpen(false);
                    history.push('/clients/new');
                  }}
                  className="flex items-center w-full px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors duration-150"
                >
                  <Users size={16} className="mr-3 text-green-500" />
                  New Client
                </button>
                
                <button
                  onClick={() => {
                    setQuickActionsOpen(false);
                    history.push('/estimates/new');
                  }}
                  className="flex items-center w-full px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors duration-150"
                >
                  <FileText size={16} className="mr-3 text-purple-500" />
                  New Estimate
                </button>
                
                <button
                  onClick={() => {
                    setQuickActionsOpen(false);
                    history.push('/calendar');
                  }}
                  className="flex items-center w-full px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors duration-150"
                >
                  <Calendar size={16} className="mr-3 text-orange-500" />
                  Schedule
                </button>
              </div>
            )}
          </div>

          {/* Notifications */}
          <button className="relative p-2.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-all duration-200 group">
            <Bell size={18} className="group-hover:scale-110 transition-transform duration-200" />            {notificationCount > 0 && (
              <span className="notification-badge absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-medium">
                {notificationCount > 9 ? '9+' : notificationCount}
              </span>
            )}
          </button>

          {/* Quick Settings */}
          <button 
            onClick={() => history.push('/settings')}
            className="p-2.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-all duration-200 group hidden sm:block"
            title="Settings"
          >
            <Settings size={18} className="group-hover:scale-110 transition-transform duration-200" />
          </button>

          {/* User profile dropdown */}
          <div className="relative flex items-center navbar-profile-dropdown-container">
            <button 
              onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
              className="flex items-center space-x-2 p-2 rounded-xl hover:bg-gray-100 transition-all duration-200 group"
            >
              <div className="relative">                <img
                  src={`https://ui-avatars.com/api/?name=${loading ? 'Loading' : user?.name || 'User'}&background=0D8ABC&color=fff`}
                  alt="Profile"
                  className="h-9 w-9 rounded-full border-2 border-gray-200 group-hover:border-blue-300 transition-colors duration-200"
                />
                <div className="status-indicator absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-400 border-2 border-white rounded-full"></div>
              </div>
              <div className="hidden lg:flex items-center space-x-1">                <div className="text-left">
                  <p className="text-sm font-medium text-gray-900">
                    {loading ? 'Loading...' : user?.name || 'User'}
                  </p>
                  <p className="text-xs text-gray-500 capitalize">
                    {loading ? 'Loading...' : (user?.role === 'Admin' ? 'Administrator' : user?.role || 'Employee')}
                  </p>
                </div>
                <ChevronDown 
                  size={16} 
                  className={`text-gray-400 transition-transform duration-200 ${
                    profileDropdownOpen ? 'rotate-180' : ''
                  }`} 
                />
              </div>
            </button>
            
            {profileDropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-lg ring-1 ring-gray-900/10 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-200">                <div className="px-4 py-3 border-b border-gray-100">
                  <p className="text-sm font-medium text-gray-900">
                    {loading ? 'Loading...' : user?.name || 'User'}
                  </p>
                  <p className="text-sm text-gray-500">
                    {loading ? 'Loading...' : user?.email || 'email@example.com'}
                  </p>
                </div>
                
                <div className="py-1">
                  <button
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      history.push(`/user-settings/${user?.id}`);
                    }}
                    className="flex items-center w-full px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors duration-150"
                  >
                    <User size={16} className="mr-3 text-gray-400" />
                    Profile Settings
                  </button>
                  
                  <button
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      history.push('/settings');
                    }}
                    className="flex items-center w-full px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors duration-150 sm:hidden"
                  >
                    <Settings size={16} className="mr-3 text-gray-400" />
                    App Settings
                  </button>
                </div>
                
                <div className="border-t border-gray-100 py-1">
                  <button
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      logout();
                      history.push('/login');
                    }}
                    className="flex items-center w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors duration-150"
                  >
                    <LogOut size={16} className="mr-3" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}          </div>
        </div>
      </div>
      
      {/* Breadcrumb section */}
      <div className="px-4 lg:px-6 py-2 border-t border-gray-100/50 bg-gray-50/30">
        <Breadcrumb />
      </div>
    </nav>
  );
};
