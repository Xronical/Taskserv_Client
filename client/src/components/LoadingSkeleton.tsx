import React from 'react';

interface LoadingSkeletonProps {
  className?: string;
  height?: string;
  width?: string;
  rounded?: boolean;
}

export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({
  className = '',
  height = 'h-4',
  width = 'w-full',
  rounded = true
}) => {
  return (
    <div 
      className={`
        animate-pulse bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200 
        bg-[length:200%_100%] bg-[animation:shimmer_1.5s_ease-in-out_infinite]
        ${height} ${width} ${rounded ? 'rounded-lg' : ''} ${className}
      `}
      style={{
        animation: 'shimmer 1.5s ease-in-out infinite',
        backgroundImage: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)',
        backgroundSize: '200% 100%'
      }}
    />
  );
};

export const WidgetSkeleton: React.FC = () => {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden h-full flex flex-col">
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
        <LoadingSkeleton height="h-6" width="w-32" />
        <div className="flex space-x-2">
          <LoadingSkeleton height="h-8" width="w-8" rounded />
          <LoadingSkeleton height="h-8" width="w-16" />
        </div>
      </div>
      <div className="p-5 flex-1">
        <div className="space-y-3">
          <LoadingSkeleton height="h-8" width="w-3/4" />
          <LoadingSkeleton height="h-24" width="w-full" />
          <div className="flex space-x-2">
            <LoadingSkeleton height="h-4" width="w-1/3" />
            <LoadingSkeleton height="h-4" width="w-1/4" />
            <LoadingSkeleton height="h-4" width="w-1/5" />
          </div>
        </div>
      </div>
    </div>
  );
};

export const DashboardSkeleton: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Header Skeleton */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <LoadingSkeleton height="h-12" width="w-12" />
              <div className="space-y-2">
                <LoadingSkeleton height="h-8" width="w-48" />
                <LoadingSkeleton height="h-4" width="w-64" />
              </div>
            </div>
            <div className="flex space-x-3">
              <LoadingSkeleton height="h-10" width="w-24" />
              <LoadingSkeleton height="h-10" width="w-24" />
              <LoadingSkeleton height="h-10" width="w-24" />
            </div>
          </div>
        </div>
      </div>

      {/* Content Skeleton */}
      <div className="max-w-screen-2xl mx-auto p-4 sm:p-6">
        {/* Metrics */}
        <div className="mb-8">
          <LoadingSkeleton height="h-6" width="w-32" className="mb-4" />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                <div className="flex items-center justify-between mb-3">
                  <LoadingSkeleton height="h-10" width="w-10" />
                  <LoadingSkeleton height="h-4" width="w-12" />
                </div>
                <LoadingSkeleton height="h-8" width="w-16" className="mb-1" />
                <LoadingSkeleton height="h-4" width="w-20" />
              </div>
            ))}
          </div>
        </div>

        {/* Widgets */}
        <div className="mb-8">
          <LoadingSkeleton height="h-6" width="w-40" className="mb-4" />
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
            {[...Array(6)].map((_, i) => (
              <WidgetSkeleton key={i} />
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div>
          <LoadingSkeleton height="h-6" width="w-32" className="mb-4" />
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center space-x-3">
                  <LoadingSkeleton height="h-3" width="w-3" rounded />
                  <div className="flex-1 space-y-2">
                    <LoadingSkeleton height="h-4" width="w-3/4" />
                    <LoadingSkeleton height="h-3" width="w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
