import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import CreateMenu from './CreateMenu';
import Tooltip from './Tooltip';

interface MenuItem {
  path: string;
  icon: React.ReactNode;
  label: string;
}

const baseMenuItems: MenuItem[] = [
  { 
    path: '/dashboard', 
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2H3zm0 0l3.5-4.5a2 2 0 011.5-.5h5a2 2 0 011.5.5L17 7" />
      </svg>
    ), 
    label: 'Dashboard' 
  },
  { 
    path: '/calendar', 
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    ), 
    label: 'Calendar' 
  },
  { 
    path: '/jobs', 
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ), 
    label: 'Jobs' 
  },  { 
    path: '/clients', 
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
      </svg>
    ), 
    label: 'Clients' 
  },
  { 
    path: '/estimates', 
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    ), 
    label: 'Estimates' 
  },
  { 
    path: '/invoices', 
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
      </svg>
    ), 
    label: 'Invoices' 
  },
  { 
    path: '/leads', 
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
      </svg>
    ), 
    label: 'Leads' 
  },
  { 
    path: '/pricebook', 
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
      </svg>
    ), 
    label: 'Pricebook' 
  },  { 
    path: '/inventory', 
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
      </svg>
    ), 
    label: 'Inventory' 
  },
  { 
    path: '/technician-map', 
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ), 
    label: 'Tech Map' 
  },
  { 
    path: '/reports', 
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
    label: 'Reports' 
  },
];

const developerMenuItems: MenuItem[] = [
  // Address Demo menu item removed
];

const adminMenuItems: MenuItem[] = [
  // Audit Logs moved to Reports > Activity
];

interface SidebarProps {
  isOpen?: boolean;
  toggleSidebar?: () => void;
  isCollapsed?: boolean;
  toggleCollapsed?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  isOpen = true, 
  toggleSidebar, 
  isCollapsed = false, 
  toggleCollapsed 
}) => {
  const { user } = useAuth();
  const menuItems = [
    ...baseMenuItems,
    // Developer menu items removed
    ...(user?.role === 'Admin' ? adminMenuItems : [])
  ];

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-30 md:hidden backdrop-blur-sm" 
          onClick={toggleSidebar}
          aria-hidden="true"
        ></div>
      )}      {/* Sidebar */}      
      <aside 
        className={`bg-gradient-to-b from-slate-900 to-slate-800 text-white shadow-sidebar ${
          isCollapsed ? 'w-16' : 'w-64'
        } fixed inset-y-0 left-0 z-40 transform transition-all duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } md:translate-x-0 flex flex-col border-r border-slate-700`}
      >
        {/* Header */}
        <div className="flex-shrink-0 p-4 flex items-center justify-between border-b border-slate-700/50">
          <div className={`flex items-center transition-all duration-300 ${
            isCollapsed ? 'opacity-0 w-0 overflow-hidden' : 'opacity-100'
          }`}>
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center mr-3 shadow-lg">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              TaskServ
            </h1>
          </div>

          {/* Mobile close button */}
          {!isCollapsed && (
            <button 
              onClick={toggleSidebar}
              className="text-slate-400 hover:text-white md:hidden transition-colors rounded-lg p-1 hover:bg-slate-700"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}

          {/* Desktop collapse toggle */}
          <button 
            onClick={toggleCollapsed}
            className="text-slate-400 hover:text-white hidden md:flex items-center justify-center w-8 h-8 rounded-lg hover:bg-slate-700 transition-all duration-200 group"
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <svg className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {isCollapsed ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7M19 19l-7-7 7-7" />
              )}
            </svg>
          </button>
        </div>

        {/* Create Menu */}
        {!isCollapsed && (
          <div className="px-4 py-3 border-b border-slate-700/50">
            <CreateMenu className="w-full" />
          </div>
        )}        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-600 scrollbar-track-transparent">
          <ul className="space-y-1">
            {menuItems.map(({ path, icon, label }) => (
              <li key={path + label}>                {isCollapsed ? (
                  <Tooltip content={label} position="right">
                    <NavLink
                      to={path}
                      activeClassName="bg-blue-600 text-white shadow-lg shadow-blue-600/25 sidebar-active"
                      className="sidebar-button group flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-200 text-slate-400 hover:text-white hover:bg-slate-700/50 relative"
                    >
                      <div className="transition-transform duration-200 group-hover:scale-110 relative z-10">
                        {icon}
                      </div>
                      <div className="sidebar-active-indicator"></div>
                    </NavLink>
                  </Tooltip>
                ) : (
                  <NavLink
                    to={path}
                    activeClassName="bg-blue-600 text-white shadow-lg shadow-blue-600/25 border-l-4 border-blue-400"
                    className="sidebar-button group flex items-center space-x-3 px-3 py-2.5 rounded-xl transition-all duration-200 text-slate-400 hover:text-white hover:bg-slate-700/50 relative"
                  >
                    <div className="flex-shrink-0 transition-transform duration-200 group-hover:scale-110 relative z-10">
                      {icon}
                    </div>
                    <span className="font-medium transition-all duration-200 relative z-10">{label}</span>
                  </NavLink>
                )}
              </li>
            ))}
          </ul>
        </nav>        {/* Settings */}        <div className="flex-shrink-0 px-3 py-4 border-t border-slate-700/50">
          {isCollapsed ? (
            <div className="space-y-1">
              {/* Settings */}
              <Tooltip content="Settings" position="right">
                <NavLink
                  to="/settings"
                  activeClassName="bg-blue-600 text-white shadow-lg shadow-blue-600/25"
                  className="group flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-200 text-slate-400 hover:text-white hover:bg-slate-700/50"
                >
                  <div className="transition-transform duration-200 group-hover:scale-110">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </div>
                </NavLink>
              </Tooltip>
            </div>
          ) : (
            <div className="space-y-1">
              {/* Settings */}
              <NavLink
                to="/settings"
                activeClassName="bg-blue-600 text-white shadow-lg shadow-blue-600/25"
                className="group flex items-center space-x-3 px-3 py-2.5 rounded-xl transition-all duration-200 text-slate-400 hover:text-white hover:bg-slate-700/50"
              >
                <div className="flex-shrink-0 transition-transform duration-200 group-hover:scale-110">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <span className="font-medium transition-all duration-200">Settings</span>
              </NavLink>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
