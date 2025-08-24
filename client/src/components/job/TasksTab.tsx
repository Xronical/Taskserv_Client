import React from 'react';
import { Button } from '../Button';

interface TasksTabProps {
  // Add props as needed
}

const TasksTab: React.FC<TasksTabProps> = () => {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">Tasks</h2>
        <Button variant="primary" size="sm">
          Add Task
        </Button>
      </div>
      <div className="bg-white border border-gray-200 rounded-md p-6 text-center">
        <div className="text-gray-500">
          No tasks have been created for this job yet.
        </div>
      </div>
    </div>
  );
};

export default TasksTab;
