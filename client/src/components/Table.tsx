import React from 'react';

interface Column<T> {
  header: string | React.ReactNode;
  accessor: keyof T | ((item: T) => React.ReactNode);
  sortable?: boolean;
  onClick?: () => void;
}

interface TableProps<T> {
  columns: Column<T>[];
  data: T[];
  onRowClick?: (item: T) => void;
  isLoading?: boolean;
  showEmptyMessage?: boolean; // New prop to control empty message rendering
}

export const Table = <T extends Record<string, any>>({
  columns,
  data,
  onRowClick,
  isLoading = false,
  showEmptyMessage = true,
}: TableProps<T>) => {
  if (isLoading) {
    return (
      <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
        <div className="animate-pulse bg-white">
          <div className="h-16 bg-gradient-to-r from-slate-50 to-slate-100 border-b border-slate-200 px-6 flex items-center">
            <div className="w-32 h-4 bg-slate-300 rounded-lg"></div>
          </div>
          {[...Array(5)].map((_, i) => (
            <div key={i} className="px-6 py-5 border-b border-slate-100 last:border-b-0 flex flex-col justify-center">
              <div className="h-5 bg-slate-200 rounded-lg mb-3 w-full max-w-xs"></div>
              <div className="h-4 bg-slate-100 rounded-lg w-1/2"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm bg-white">
      <table className="min-w-full divide-y divide-slate-200">
        <thead>
          <tr className="bg-gradient-to-r from-slate-50 to-slate-100">
            {columns.map((column, index) => (
              <th
                key={index}
                className={`px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider ${
                  column.sortable ? 'cursor-pointer hover:bg-slate-200 transition-colors duration-200' : ''
                }`}
                onClick={column.onClick}
              >
                <div className="flex items-center space-x-1">
                  <span>{column.header}</span>
                  {column.sortable && (
                    <svg
                      className="w-4 h-4 text-gray-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4"
                      />
                    </svg>                  )}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-slate-100">
          {data.map((item, rowIndex) => (
            <tr
              key={rowIndex}
              onClick={() => onRowClick?.(item)}
              className={onRowClick ? 'cursor-pointer transition-all duration-200 hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 hover:shadow-sm' : ''}
            >
              {columns.map((column, colIndex) => (
                <td
                  key={colIndex}
                  className="px-6 py-5 whitespace-nowrap text-sm text-slate-900"
                >
                  {typeof column.accessor === 'function'
                    ? column.accessor(item)
                    : item[column.accessor]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {data.length === 0 && showEmptyMessage && (
        <div className="flex flex-col items-center justify-center py-20 text-slate-500 bg-gradient-to-b from-slate-50 to-white border-t border-slate-200">
          <div className="bg-white p-6 rounded-2xl shadow-sm mb-6 border border-slate-200">
            <svg className="w-14 h-14 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <h3 className="text-xl font-semibold text-slate-900 mb-2">No data available</h3>
          <p className="text-sm text-slate-500 max-w-md text-center px-4">
            There are no items to display at the moment. Try changing your search or filter criteria.
          </p>
        </div>
      )}
    </div>
  );
};
