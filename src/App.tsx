// src/App.tsx
import React, { useState, useEffect, useRef } from 'react';
import { Camera, MapPin, List, ArrowLeft, Navigation, Crosshair } from 'lucide-react';
import './App.css';

interface Location {
  id: number;
  name: string;
  timestamp: string;
  latitude: number;
  longitude: number;
  heading: number;
  pitch: number;
  roll: number;
}

interface GPSCoords {
  latitude: number;
  longitude: number;
  accuracy: number;
}

interface Orientation {
  alpha: number;
  beta: number;
  gamma: number;
}

type View = 'camera' | 'list' | 'guide';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>('camera');
  const [locations, setLocations] = useState<Location[]>([]);
  const [currentLocation, setCurrentLocation] = useState<GPSCoords | null>(null);
  const [currentOrientation, setCurrentOrientation] = useState<Orientation>({ 
    alpha: 0, 
    beta: 0, 
    gamma: 0 
  });
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string>('');
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const guideVideoRef = useRef<HTMLVideoElement>(null);

  // Load saved locations
  useEffect(() => {
    const saved = localStorage.getItem('cameraLocations');
    if (saved) {
      setLocations(JSON.parse(saved));
    }
  }, []);

  // Handle device orientation
  useEffect(() => {
    const handleOrientation = (event: DeviceOrientationEvent) => {
      setCurrentOrientation({
        alpha: event.alpha || 0,
        beta: event.beta || 0,
        gamma: event.gamma || 0
      });
    };

    // Check if DeviceOrientationEvent is supported
    if (typeof DeviceOrientationEvent !== 'undefined') {
      // Request permission for iOS 13+
      if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
        (DeviceOrientationEvent as any).requestPermission()
          .then((response: string) => {
            if (response === 'granted') {
              window.addEventListener('deviceorientation', handleOrientation);
            }
          })
          .catch(console.error);
      } else {
        window.addEventListener('deviceorientation', handleOrientation);
      }
    }

    return () => {
      if (typeof DeviceOrientationEvent !== 'undefined') {
        window.removeEventListener('deviceorientation', handleOrientation);
      }
    };
  }, []);

  // Watch GPS location
  useEffect(() => {
    if (!navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        setCurrentLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy
        });
      },
      (err) => console.error('GPS error:', err),
      { enableHighAccuracy: true, maximumAge: 10000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  // Start camera
  useEffect(() => {
    if (currentView !== 'list') {
      startCamera();
    }
    
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [currentView]); // Removed stream and startCamera from deps to avoid infinite loop

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      
      setStream(mediaStream);
      
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      if (guideVideoRef.current) {
        guideVideoRef.current.srcObject = mediaStream;
      }
      
      setError('');
    } catch (err) {
      console.error('Camera error:', err);
      setError('camera_permission');
    }
  };

  const dropPin = () => {
    if (!currentLocation) {
      setError('Waiting for GPS location...');
      setTimeout(() => setError(''), 3000);
      return;
    }

    const newLocation: Location = {
      id: Date.now(),
      name: `Location ${locations.length + 1}`,
      timestamp: new Date().toISOString(),
      latitude: currentLocation.latitude,
      longitude: currentLocation.longitude,
      heading: currentOrientation.alpha,
      pitch: currentOrientation.beta,
      roll: currentOrientation.gamma
    };

    const updated = [...locations, newLocation];
    setLocations(updated);
    localStorage.setItem('cameraLocations', JSON.stringify(updated));
    alert('Location saved!');
  };

  const openGuide = (location: Location) => {
    setSelectedLocation(location);
    setCurrentView('guide');
  };

  const deleteLocation = (location: Location) => {
    if (window.confirm(`Delete ${location.name}?`)) {
      const updated = locations.filter(l => l.id !== location.id);
      setLocations(updated);
      localStorage.setItem('cameraLocations', JSON.stringify(updated));
    }
  };

  const calculateDifference = () => {
    if (!selectedLocation) return null;

    const headingDiff = ((selectedLocation.heading - currentOrientation.alpha + 540) % 360) - 180;
    const pitchDiff = selectedLocation.pitch - currentOrientation.beta;
    const rollDiff = selectedLocation.roll - currentOrientation.gamma;

    return {
      heading: headingDiff,
      pitch: pitchDiff,
      roll: rollDiff,
      isAligned: Math.abs(headingDiff) < 5 && Math.abs(pitchDiff) < 5 && Math.abs(rollDiff) < 5
    };
  };

  // List View
  if (currentView === 'list') {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="bg-blue-600 text-white p-4 flex items-center justify-between">
          <button type="button" onClick={() => setCurrentView('camera')} className="p-2">
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h1 className="text-xl font-bold">Saved Locations</h1>
          <div className="w-10"></div>
        </div>

        <div className="p-4 space-y-3">
          {locations.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <MapPin className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p>No saved locations yet</p>
              <p className="text-sm">Drop a pin from the camera view to get started</p>
            </div>
          ) : (
            locations.map((location) => (
              <div key={location.id} className="bg-white rounded-lg shadow p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg">{location.name}</h3>
                    <p className="text-sm text-gray-600">
                      {new Date(location.timestamp).toLocaleString()}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
                    </p>
                    <p className="text-xs text-gray-500">
                      Heading: {location.heading.toFixed(0)}° | 
                      Pitch: {location.pitch.toFixed(0)}° | 
                      Roll: {location.roll.toFixed(0)}°
                    </p>
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => openGuide(location)}
                      className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700"
                    >
                      Guide
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteLocation(location)}
                      className="bg-red-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-600"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // Guide View
  if (currentView === 'guide' && selectedLocation) {
    const diff = calculateDifference();

    return (
      <div className="min-h-screen bg-black relative">
        <video
          ref={guideVideoRef}
          autoPlay
          playsInline
          className="w-full h-full object-cover"
        />

        <div className="absolute top-0 left-0 right-0 bg-gradient-to-b from-black/70 to-transparent p-3 safe-top">
          <button
            type="button"
            onClick={() => {
              setCurrentView('camera');
              setSelectedLocation(null);
            }}
            className="text-white p-1"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>

        <div className="absolute inset-0 flex items-center justify-center pointer-events-none px-4">
          <div className="text-center max-w-md">
            <Crosshair 
              className={`w-20 h-20 mx-auto ${diff?.isAligned ? 'text-green-500' : 'text-white/50'}`} 
            />
            
            {diff?.isAligned ? (
              <div className="bg-green-500 text-white px-4 py-2 rounded-full mt-3 font-bold text-base">
                ✓ ALIGNED
              </div>
            ) : (
              <div className="bg-black/70 text-white px-4 py-2 rounded-lg mt-3 space-y-1 text-sm">
                <div className="flex items-center gap-2 justify-center">
                  <Navigation className="w-4 h-4" />
                  <span>
                    Rotate {Math.abs(diff?.heading || 0).toFixed(0)}° {(diff?.heading || 0) > 0 ? 'right' : 'left'}
                  </span>
                </div>
                {Math.abs(diff?.pitch || 0) > 5 && (
                  <div>
                    Tilt {Math.abs(diff?.pitch || 0).toFixed(0)}° {(diff?.pitch || 0) > 0 ? 'down' : 'up'}
                  </div>
                )}
                {Math.abs(diff?.roll || 0) > 5 && (
                  <div>
                    Roll {Math.abs(diff?.roll || 0).toFixed(0)}° {(diff?.roll || 0) > 0 ? 'right' : 'left'}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-3 pb-safe">
          <h2 className="text-white font-semibold text-base">{selectedLocation.name}</h2>
          <p className="text-white/70 text-xs">Match the camera position to the saved location</p>
        </div>
      </div>
    );
  }

  // Camera View
  return (
    <div className="min-h-screen bg-black relative">
      {error === 'camera_permission' ? (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900 p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-sm text-center">
            <Camera className="w-12 h-12 mx-auto mb-3 text-gray-400" />
            <h2 className="text-lg font-bold mb-2">Camera Access Required</h2>
            <p className="text-gray-600 text-sm mb-4">
              This app needs camera access to work. Please allow camera permissions when prompted.
            </p>
            <button
              type="button"
              onClick={startCamera}
              className="bg-blue-600 text-white px-4 py-2.5 rounded-lg font-semibold hover:bg-blue-700 transition w-full"
            >
              Try Again
            </button>
          </div>
        </div>
      ) : (
        <>
          {error && error !== 'camera_permission' && (
            <div className="absolute top-0 left-0 right-0 bg-red-500 text-white p-3 text-center z-20">
              {error}
            </div>
          )}

          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />

          <div className="absolute top-4 left-4 right-4 flex justify-between items-start z-10 gap-2">
            <div className="bg-black/70 text-white px-2 py-1.5 rounded-lg text-xs leading-tight">
              <div>Heading: {currentOrientation.alpha.toFixed(0)}°</div>
              <div>Pitch: {currentOrientation.beta.toFixed(0)}°</div>
              <div>Roll: {currentOrientation.gamma.toFixed(0)}°</div>
            </div>
            <button
              type="button"
              onClick={() => setCurrentView('list')}
              className="bg-black/70 text-white p-2.5 rounded-full hover:bg-black/90 flex-shrink-0"
            >
              <List className="w-5 h-5" />
            </button>
          </div>

          <div className="absolute bottom-20 left-0 right-0 flex justify-center z-10 px-4">
            <button
              type="button"
              onClick={dropPin}
              disabled={!currentLocation}
              className={`${
                currentLocation
                  ? 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800'
                  : 'bg-gray-500'
              } text-white px-6 py-3 rounded-full font-semibold flex items-center gap-2 shadow-lg transition`}
            >
              <MapPin className="w-5 h-5" />
              Drop Pin
            </button>
          </div>

          {currentLocation && (
            <div className="absolute bottom-4 left-4 right-4 bg-black/70 text-white p-2 rounded-lg text-xs text-center">
              GPS: {currentLocation.latitude.toFixed(6)}, {currentLocation.longitude.toFixed(6)}
              <div className="text-[10px] text-white/70">
                Accuracy: ±{currentLocation.accuracy.toFixed(0)}m
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default App;