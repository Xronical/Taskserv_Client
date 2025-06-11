import React from 'react';
import TechnicianMap from '../components/TechnicianMap';
import { Card } from '../components/Card';

const TechnicianMapPage: React.FC = () => {
  return (
    <div className="container mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold mb-6">Technician Map</h1>
      <p className="text-gray-600 mb-6">
        View real-time locations of all technicians who have location tracking enabled.
      </p>
      
      <Card className="p-0 overflow-hidden">
        <TechnicianMap height="650px" refreshInterval={60} />
      </Card>
      
      <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="text-lg font-semibold text-blue-800 mb-2">About Location Tracking</h3>
        <ul className="list-disc pl-5 space-y-2 text-blue-800">
          <li>
              Only technicians who have enabled "Track Location" in their user settings will appear on this map.
            </li>
            <li>
              Location data is updated approximately every minute when the app is open.
            </li>
            <li>
              Click on a technician's marker to see their name, role, and last update time.
            </li>          <li>
            Colors on the map match each technician's calendar color.
          </li>
        </ul>
      </div>
    </div>
  );
};

export default TechnicianMapPage;
