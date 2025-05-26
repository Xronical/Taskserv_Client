import React from 'react';
import { Button } from '../Button';

interface EquipmentTabProps {
  // Add props as needed
}

const EquipmentTab: React.FC<EquipmentTabProps> = () => {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">Equipment</h2>
        <Button variant="primary" size="sm">
          Add Equipment
        </Button>
      </div>
      <div className="bg-white border border-gray-200 rounded-md p-6 text-center">
        <div className="text-gray-500">
          No equipment has been assigned to this job yet.
        </div>
      </div>
    </div>
  );
};

export default EquipmentTab;
