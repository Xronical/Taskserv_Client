import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };  return (
    <div className="min-h-screen bg-gray-100 w-full">
      <Navbar />
      <Sidebar isOpen={sidebarOpen} toggleSidebar={toggleSidebar} />
      <main className="pl-0 md:pl-64 pt-16 min-h-screen transition-all duration-300 w-full overflow-x-hidden">
          {children}
      </main>
    </div>
  );
};
