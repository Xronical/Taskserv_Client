import React, { useEffect, useState } from 'react';
import { api } from '../utils/apiConfig';
import { LoadingSpinner } from './LoadingSpinner';
import { googleMapsLoader } from '../utils/googleMapsLoader';

interface UserLocation {
  id: number;
  name: string;
  role: string;
  scheduleColor: string;
  location: {
    latitude: number;
    longitude: number;
    accuracy: number;
    timestamp: string;
    isMoving: boolean;
  };
}

interface TechnicianMapProps {
  height?: string;
  width?: string;
  refreshInterval?: number; // in seconds
}

const TechnicianMap: React.FC<TechnicianMapProps> = ({ 
  height = '600px', 
  width = '100%',
  refreshInterval = 60 // Default refresh every minute
}) => {
  const [locations, setLocations] = useState<UserLocation[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [mapInitialized, setMapInitialized] = useState<boolean>(false);
  const [mapInstance, setMapInstance] = useState<google.maps.Map | null>(null);
  const [markers, setMarkers] = useState<google.maps.Marker[]>([]);
  const [selectedTech, setSelectedTech] = useState<string>('all');
  const mapRef = React.useRef<HTMLDivElement>(null);// Load Google Maps API
  useEffect(() => {
    const loadMaps = async () => {
      // Check if API key is configured
      const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
      if (!apiKey || apiKey === 'YOUR_GOOGLE_MAPS_API_KEY') {
        setError('Google Maps API key not configured. Please set VITE_GOOGLE_MAPS_API_KEY in your .env file.');
        setLoading(false);
        return;
      }

      try {
        console.log('Loading Google Maps API...');
        await googleMapsLoader.load(apiKey, ['places']);
        console.log('Google Maps API loaded successfully');
        setMapInitialized(true);
      } catch (error) {
        console.error('Failed to load Google Maps:', error);
        setError('Failed to load Google Maps. Please check your API key and internet connection.');
        setLoading(false);
      }
    };

    loadMaps();
  }, []);  // Initialize the map
  useEffect(() => {
    if (!mapInitialized || !mapRef.current || mapInstance) return;
    
    console.log('Attempting to initialize Google Maps...');
    console.log('Google Maps available:', !!window.google?.maps);
    console.log('Map constructor available:', !!window.google?.maps?.Map);
    console.log('MapTypeId available:', !!window.google?.maps?.MapTypeId);
    
    // Double-check that Google Maps API is actually available
    if (!window.google?.maps?.Map) {
      console.error('Google Maps API not yet available');
      setError('Google Maps API not properly loaded');
      return;
    }
    
    try {      console.log('Creating Google Maps instance...');
      const map = new google.maps.Map(mapRef.current, {        zoom: 8, // More zoomed out view
        center: { lat: 37.7749, lng: -122.4194 }, // Default center (San Francisco)
        mapTypeId: google.maps.MapTypeId.ROADMAP,
        mapTypeControl: false,
        fullscreenControl: true,
        streetViewControl: false,
        zoomControl: true,
        gestureHandling: 'greedy',
        styles: [
          {
            featureType: 'poi',
            elementType: 'labels',
            stylers: [{ visibility: 'off' }]
          },
          {
            featureType: 'transit',
            elementType: 'labels',
            stylers: [{ visibility: 'off' }]
          }
        ]
      });
      
      console.log('Google Maps instance created successfully:', map);
      setMapInstance(map);
      setLoading(false);
    } catch (err) {
      console.error('Error initializing map:', err);
      setError(`Failed to initialize map: ${err instanceof Error ? err.message : 'Unknown error'}`);
      setLoading(false);
    }
  }, [mapInitialized]);

  // Fetch location data
  const fetchLocations = async () => {
    try {
      setLoading(true);
      const response = await api.get('/location/company');
      
      if (response.data.success) {
        setLocations(response.data.data);
        setError(null);
      } else {
        setError('Failed to fetch technician locations');
      }
    } catch (err) {
      console.error('Error fetching locations:', err);
      setError('Failed to fetch technician locations');
    } finally {
      setLoading(false);
    }
  };

  // Initial data fetch and refresh interval
  useEffect(() => {
    fetchLocations();
    
    // Set up refresh interval
    const interval = setInterval(fetchLocations, refreshInterval * 1000);
    
    return () => clearInterval(interval);
  }, [refreshInterval]);
  // Update markers when locations or map changes
  useEffect(() => {
    if (!mapInstance) return;
    
    // Clear existing markers
    markers.forEach(marker => marker.setMap(null));
    
    // Filter locations based on selected tech
    const filteredLocations = selectedTech === 'all' 
      ? locations 
      : locations.filter(user => user.id.toString() === selectedTech);
    
    if (!filteredLocations.length) {
      setMarkers([]);
      return;
    }
    
    // Create new markers
    const newMarkers: google.maps.Marker[] = [];
    const bounds = new google.maps.LatLngBounds();
    
    filteredLocations.forEach(user => {
      const { latitude, longitude } = user.location;
      const position = { lat: latitude, lng: longitude };      // Add position to bounds
      bounds.extend(position);

      // Simple green dot marker for technicians
      const contractorIcon = {
        path: google.maps.SymbolPath.CIRCLE,
        fillColor: '#4CAF50', // Green color
        fillOpacity: 1,
        strokeColor: '#FFFFFF',
        strokeWeight: 2,
        scale: 8,
      };// Create marker with clean circular icon
      const marker = new google.maps.Marker({
        position,
        map: mapInstance,
        title: `${user.name} - ${user.role}`,
        icon: contractorIcon,
        animation: google.maps.Animation.DROP,
      });      // Create clean info window
      const infoWindow = new google.maps.InfoWindow({
        content: `
          <div style="padding: 16px; min-width: 220px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
            <div style="display: flex; align-items: center; margin-bottom: 12px;">
              <div style="
                width: 12px; 
                height: 12px; 
                background: #00B4A6; 
                border-radius: 50%; 
                margin-right: 8px;
                border: 2px solid white;
                box-shadow: 0 1px 3px rgba(0,0,0,0.2);
              "></div>
              <div>
                <h3 style="margin: 0; font-size: 16px; font-weight: 600; color: #1a1a1a;">${user.name}</h3>
                <p style="margin: 2px 0 0 0; font-size: 14px; color: #666;">${user.role}</p>
              </div>
            </div>
            
            <div style="font-size: 13px; color: #444; line-height: 1.4;">
              <div style="margin: 6px 0; display: flex; justify-content: space-between;">
                <span style="color: #666;">Status:</span>
                <span style="font-weight: 500;">${user.location.isMoving ? 'Mobile' : 'On Site'}</span>
              </div>
              <div style="margin: 6px 0; display: flex; justify-content: space-between;">
                <span style="color: #666;">Accuracy:</span>
                <span>±${Math.round(user.location.accuracy)}m</span>
              </div>
              <div style="margin: 8px 0 0 0; font-size: 12px; color: #888; border-top: 1px solid #eee; padding-top: 8px;">
                Updated: ${new Date(user.location.timestamp).toLocaleString()}
              </div>
            </div>
          </div>
        `
      });
      
      // Add click listener to show info window
      marker.addListener('click', () => {
        infoWindow.open(mapInstance, marker);
      });
      
      newMarkers.push(marker);    });
    
    // Fit map to bounds if we have filtered locations
    if (newMarkers.length > 0) {
      mapInstance.fitBounds(bounds);
        // If only one marker, zoom out a bit more
      if (newMarkers.length === 1) {
        mapInstance.setZoom(12);
      }
    }
    
    setMarkers(newMarkers);
  }, [locations, mapInstance, selectedTech]);

  if (error) {
    return <div className="bg-red-50 p-4 rounded border border-red-300">{error}</div>;
  }  return (
    <div className="relative h-full w-full">
      {/* Filter Controls */}
      <div className="absolute top-4 left-4 z-10 bg-white rounded-lg shadow-lg border border-gray-200 p-3">
        <div className="flex items-center gap-3">
          <label htmlFor="tech-filter" className="text-sm font-medium text-gray-700">
            Filter by Tech:
          </label>
          <select
            id="tech-filter"
            value={selectedTech}
            onChange={(e) => setSelectedTech(e.target.value)}
            className="text-sm border border-gray-300 rounded-md px-3 py-1 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent min-w-[150px]"
          >
            <option value="all">All Technicians ({locations.length})</option>
            {locations.map(user => (
              <option key={user.id} value={user.id.toString()}>
                {user.name} - {user.role}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Clean map styling */}
      <style>{`
        .gm-style-iw {
          border-radius: 12px !important;
          box-shadow: 0 4px 20px rgba(0,0,0,0.15) !important;
        }
        
        .gm-style-iw-c {
          padding: 0 !important;
        }
        
        .gm-style-iw-d {
          overflow: hidden !important;
        }
      `}</style>
      
      <div 
        ref={mapRef} 
        style={{ height, width }} 
        className="rounded-lg shadow border border-gray-200"
      />
      {loading && (
        <div className="absolute top-2 right-2 bg-white p-2 rounded-md shadow">
          <LoadingSpinner size="sm" />
        </div>
      )}
      {!mapInitialized && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 bg-opacity-80 rounded-lg">
          <div className="text-center">
            <LoadingSpinner size="lg" />
            <p className="mt-2 text-gray-600">Loading map...</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default TechnicianMap;
