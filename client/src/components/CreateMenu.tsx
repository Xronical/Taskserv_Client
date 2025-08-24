import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';

interface CreateMenuItem {
  path: string;
  label: string;
}

// Menu items matching the screenshot
const createMenuItems: CreateMenuItem[] = [
  { path: '/leads/new', label: 'Lead' },
  { path: '/jobs/new', label: 'Job' },
  { path: '/clients?new=true', label: 'Client' },
  { path: '/estimates/new', label: 'Estimate' },
  { path: '/invoices/new', label: 'Invoice' },
  { path: '/calendar/new', label: 'Event' },
];

interface CreateMenuProps {
  className?: string;
}

const CreateMenu: React.FC<CreateMenuProps> = ({ className = '' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);
  return (
    <div className={`relative ${className}`} ref={menuRef}>
      <button
        onClick={toggleMenu}
        className="flex items-center space-x-2 px-3 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700 transition-colors font-semibold text-sm w-full"
        aria-label="Create new"
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <svg 
          xmlns="http://www.w3.org/2000/svg" 
          className="h-4 w-4" 
          fill="none" 
          viewBox="0 0 24 24" 
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
        <span>Create new</span>
      </button>
      
      {isOpen && (
        <div className="absolute left-0 mt-1 w-44 rounded-md shadow-lg bg-white ring-1 ring-gray-200 z-50">
          <div className="py-1" role="menu" aria-orientation="vertical">
            {createMenuItems.map((item) => (
              <Link
                key={item.label}
                to={item.path}
                className="block px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-0"
                role="menuitem"
                onClick={() => setIsOpen(false)}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default CreateMenu;