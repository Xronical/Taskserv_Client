import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import CreateMenu from './CreateMenu';

interface MenuItem {
  path: string;
  icon: string;
  label: string;
}

const baseMenuItems: MenuItem[] = [
  { path: '/dashboard', icon: '📊', label: 'Dashboard' },
  { path: '/jobs', icon: '🔧', label: 'Jobs' },
  { path: '/clients', icon: '👥', label: 'Clients' },
  { path: '/estimates', icon: '📝', label: 'Estimates' },
  { path: '/invoices', icon: '💰', label: 'Invoices' },
  { path: '/calendar', icon: '📅', label: 'Calendar' },
  { path: '/leads', icon: '🎯', label: 'Leads' },
  { path: '/pricebook', icon: '📚', label: 'Pricebook' },
  { path: '/inventory', icon: '📦', label: 'Inventory' },
];

const adminMenuItems: MenuItem[] = [
  { path: '/users', icon: '👤', label: 'Users' },
];

interface SidebarProps {
  isOpen?: boolean;
  toggleSidebar?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen = true, toggleSidebar }) => {
  const { user } = useAuth();
  const menuItems = [...baseMenuItems, ...(user?.role === 'Admin' ? adminMenuItems : [])];

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-gray-600 bg-opacity-50 z-20 md:hidden" 
          onClick={toggleSidebar}
        ></div>
      )}
      
      {/* Sidebar */}
      <aside 
        className={`bg-gray-800 text-white w-64 min-h-screen px-4 py-5 fixed left-0 top-0 h-full shadow-lg z-30 transform transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } md:translate-x-0`}
      >        <div className="mb-5 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-white">TaskServ</h1>
          <button 
            onClick={toggleSidebar}
            className="text-white hover:text-gray-300 md:hidden"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="mb-6 px-1">
          <CreateMenu className="w-full" />
        </div>
        
        <nav>
          <ul className="space-y-2">
            {menuItems.map(({ path, icon, label }) => (
              <li key={path + label}> {/* Use path+label for unique key */}
                <NavLink
                  to={path}
                  activeClassName="bg-blue-600 text-white font-medium border-l-4 border-blue-400"
                  className="flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors text-gray-300 hover:bg-gray-700 hover:text-white"
                >
                  <span className="text-xl">{icon}</span>
                  <span>{label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        
        <div className="absolute bottom-0 left-0 w-full p-4">
          <div className="border-t border-gray-700 pt-4">
            <NavLink
              to="/settings"
              activeClassName="bg-blue-600 text-white"
              className="flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors text-gray-300 hover:bg-gray-700"
            >
              <span className="text-xl">⚙️</span>
              <span>Settings</span>
            </NavLink>
          </div>
        </div>
      </aside>
    </>
  );
};
