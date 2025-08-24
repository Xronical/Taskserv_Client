import React from 'react';
import { X, Grid3X3, Eye, EyeOff } from 'lucide-react';

export interface WidgetState {
  id: string;
  title: string;
  enabled: boolean;
}

interface DashboardWidgetDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  widgets: WidgetState[];
  onWidgetToggle: (widgetId: string) => void;
}

const DashboardWidgetDrawer: React.FC<DashboardWidgetDrawerProps> = ({
  isOpen,
  onClose,
  widgets,
  onWidgetToggle
}) => {
  if (!isOpen) return null;

  const enabledCount = widgets.filter(w => w.enabled).length;

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-40 z-40 transition-opacity duration-300"
        onClick={onClose}
      />
        
      {/* Drawer */}
      <div className="fixed right-0 top-0 h-full w-96 bg-white shadow-2xl z-50 overflow-y-auto flex flex-col transform transition-transform duration-300 ease-out">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 flex-shrink-0 bg-gradient-to-r from-gray-50 to-white">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Grid3X3 className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-gray-900">Dashboard Widgets</h2>
                <p className="text-sm text-gray-500">{enabledCount} of {widgets.length} widgets enabled</p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors duration-200"
              aria-label="Close drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        
        {/* Content */}
        <div className="p-6 flex-1">
          <div className="mb-6">
            <p className="text-sm text-gray-600 leading-relaxed">
              Customize your dashboard by selecting which widgets to display. Changes are saved automatically and will persist across sessions.
            </p>
          </div>
          
          <div className="space-y-3">
            {widgets.map((widget, index) => (
              <div 
                key={widget.id} 
                className="group flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 rounded-xl border border-gray-200 hover:border-gray-300 transition-all duration-200"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="flex items-center space-x-3">
                  <div className={`p-2 rounded-lg transition-colors duration-200 ${
                    widget.enabled 
                      ? 'bg-blue-100 text-blue-600' 
                      : 'bg-gray-200 text-gray-400'
                  }`}>
                    {widget.enabled ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </div>
                  <div>
                    <label 
                      htmlFor={`widget-${widget.id}`}
                      className="block text-sm font-medium text-gray-900 cursor-pointer"
                    >
                      {widget.title}
                    </label>
                    <p className="text-xs text-gray-500">
                      {widget.enabled ? 'Visible on dashboard' : 'Hidden from dashboard'}
                    </p>
                  </div>
                </div>
                
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    id={`widget-${widget.id}`}
                    checked={widget.enabled}
                    onChange={() => onWidgetToggle(widget.id)}
                    className="sr-only"
                  />
                  <div className={`w-11 h-6 rounded-full transition-colors duration-200 ease-in-out ${
                    widget.enabled ? 'bg-blue-600' : 'bg-gray-300'
                  }`}>
                    <div className={`w-4 h-4 bg-white rounded-full shadow transform transition-transform duration-200 ease-in-out ${
                      widget.enabled ? 'translate-x-6' : 'translate-x-1'
                    } mt-1`}></div>
                  </div>
                </label>
              </div>
            ))}
          </div>
        </div>
        
        {/* Footer */}
        <div className="p-6 border-t border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between text-sm text-gray-600">
            <span>Widget settings saved automatically</span>
            <button 
              onClick={onClose}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200 font-medium"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default DashboardWidgetDrawer;
