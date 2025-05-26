import React from 'react';
import { Button } from '../Button';

interface EstimatesTabProps {
  // Add props as needed
}

const EstimatesTab: React.FC<EstimatesTabProps> = () => {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">Estimates</h2>
        <Button variant="primary" size="sm">
          Create Estimate
        </Button>
      </div>
      <div className="bg-white border border-gray-200 rounded-md p-6 text-center">
        <div className="text-gray-500">
          No estimates have been created for this job yet.
        </div>
      </div>
    </div>
  );
};

export default EstimatesTab;
