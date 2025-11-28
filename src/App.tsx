// src/App.tsx
// Version: 1.3.0
// Complete implementation with fullscreen support, responsive layout, and animated visual cues

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Camera, MapPin, List, ArrowLeft, Navigation, Crosshair, Maximize, Minimize } from 'lucide-react';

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
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const guideVideoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Load saved locations on mount
  useEffect(() => {
    const saved = localStorage.getItem('cameraLocations');
    if (saved) {
      setLocations(JSON.parse(saved));
    }
  }, []);

  // Handle fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
    };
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

  const startCamera = useCallback(async () => {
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
  }, []);

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;

    try {
      if (!document.fullscreenElement) {
        // Enter fullscreen
        if (containerRef.current.requestFullscreen) {
          await containerRef.current.requestFullscreen();
        } else if ((containerRef.current as any).webkitRequestFullscreen) {
          await (containerRef.current as any).webkitRequestFullscreen();
        } else if ((containerRef.current as any).mozRequestFullScreen) {
          await (containerRef.current as any).mozRequestFullScreen();
        } else if ((containerRef.current as any).msRequestFullscreen) {
          await (containerRef.current as any).msRequestFullscreen();
        }
      } else {
        // Exit fullscreen
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as any).webkitExitFullscreen) {
          await (document as any).webkitExitFullscreen();
        } else if ((document as any).mozCancelFullScreen) {
          await (document as any).mozCancelFullScreen();
        } else if ((document as any).msExitFullscreen) {
          await (document as any).msExitFullscreen();
        }
      }
    } catch (err) {
      console.error('Fullscreen error:', err);
    }
  };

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentView, startCamera]);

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
      <div className="min-h-screen bg-gray-100 transition-all duration-300">
        <div className="bg-blue-600 text-white p-4 flex items-center justify-between transition-all duration-300">
          <button 
            type="button" 
            onClick={() => setCurrentView('camera')} 
            className="p-2 transition-all duration-300 hover:scale-110 active:scale-95 rounded-full hover:bg-blue-700" 
            aria-label="Back to camera"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h1 className="text-xl font-bold">Saved Locations</h1>
          <div className="w-10"></div>
        </div>

        <div className="p-4 space-y-3">
          {locations.length === 0 ? (
            <div className="text-center py-12 text-gray-500 animate-scale-in">
              <MapPin className="w-16 h-16 mx-auto mb-4 opacity-50 transition-all duration-500" />
              <p className="transition-all duration-300">No saved locations yet</p>
              <p className="text-sm transition-all duration-300">Drop a pin from the camera view to get started</p>
            </div>
          ) : (
            locations.map((location, index) => (
              <div 
                key={location.id} 
                className="bg-white rounded-lg shadow p-4 transition-all duration-300 hover:shadow-lg hover:scale-[1.02]"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg transition-all duration-300">{location.name}</h3>
                    <p className="text-sm text-gray-600 transition-all duration-300">
                      {new Date(location.timestamp).toLocaleString()}
                    </p>
                    <p className="text-xs text-gray-500 mt-1 transition-all duration-300">
                      {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
                    </p>
                    <p className="text-xs text-gray-500 transition-all duration-300">
                      Heading: {location.heading.toFixed(0)}° | 
                      Pitch: {location.pitch.toFixed(0)}° | 
                      Roll: {location.roll.toFixed(0)}°
                    </p>
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => openGuide(location)}
                      className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-all duration-300 hover:scale-105 active:scale-95"
                    >
                      Guide
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteLocation(location)}
                      className="bg-red-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-600 transition-all duration-300 hover:scale-105 active:scale-95"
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
      <div ref={containerRef} className={`min-h-screen bg-black relative overflow-hidden ${isFullscreen ? '' : 'camera-windowed'}`}>
        <video
          ref={guideVideoRef}
          autoPlay
          playsInline
          muted
          className="absolute inset-0 w-full h-full object-cover"
        />

        {/* Back Button Overlay - Top Left */}
        <div className="absolute top-0 left-0 z-10 transition-all duration-300">
          <div className="p-3" style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}>
            <div className="flex items-start gap-2">
              <button
                type="button"
                onClick={() => {
                  setCurrentView('camera');
                  setSelectedLocation(null);
                }}
                className="bg-black/50 backdrop-blur-sm text-white p-2.5 rounded-full hover:bg-black/70 transition-all duration-300 hover:scale-110 active:scale-95"
                aria-label="Back to camera"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>

              {/* Fullscreen Toggle in Guide Mode */}
              <button
                type="button"
                onClick={toggleFullscreen}
                className="bg-black/50 backdrop-blur-sm text-white p-2.5 rounded-full hover:bg-black/70 transition-all duration-300 hover:scale-110 active:scale-95"
                aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              >
                {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Alignment Guide - Center */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none px-4">
          <div className="text-center max-w-md">
            {/* Directional Arrows - Visual Cues */}
            {diff && !diff.isAligned && (
              <div className="relative w-32 h-32 mx-auto mb-4">
                {/* Rotation Arrow - Heading */}
                {Math.abs(diff.heading) > 5 && (
                  <div 
                    className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 arrow-pulse ${
                      diff.heading > 0 ? 'rotate-90' : '-rotate-90'
                    }`}
                  >
                    <div className="text-blue-400 text-5xl font-bold">→</div>
                    <div className="text-white text-xs mt-1 text-center font-semibold">
                      {diff.heading > 0 ? 'RIGHT' : 'LEFT'}
                    </div>
                  </div>
                )}
                
                {/* Tilt Arrow - Pitch */}
                {Math.abs(diff.pitch) > 5 && Math.abs(diff.heading) <= 5 && (
                  <div 
                    className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 arrow-pulse ${
                      diff.pitch > 0 ? 'rotate-180' : ''
                    }`}
                  >
                    <div className="text-yellow-400 text-5xl font-bold">↑</div>
                    <div className="text-white text-xs mt-1 text-center font-semibold">
                      {diff.pitch > 0 ? 'DOWN' : 'UP'}
                    </div>
                  </div>
                )}
                
                {/* Roll Arrow - If needed */}
                {Math.abs(diff.roll) > 8 && Math.abs(diff.heading) <= 5 && Math.abs(diff.pitch) <= 5 && (
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 arrow-pulse">
                    <div className={`text-purple-400 text-4xl font-bold ${diff.roll > 0 ? 'rotate-45' : '-rotate-45'}`}>
                      ↻
                    </div>
                    <div className="text-white text-xs mt-1 text-center font-semibold">
                      ROLL {diff.roll > 0 ? 'RIGHT' : 'LEFT'}
                    </div>
                  </div>
                )}
              </div>
            )}

            <Crosshair 
              className={`w-16 h-16 mx-auto mb-3 transition-all duration-500 ${
                diff?.isAligned ? 'text-green-500 scale-110 crosshair-pulse' : 'text-white/50 scale-100'
              }`} 
            />
            
            {diff?.isAligned ? (
              <div className="bg-green-500 backdrop-blur-sm text-white px-5 py-2.5 rounded-full font-bold text-base shadow-lg animate-scale-in">
                ✓ ALIGNED
              </div>
            ) : (
              <div className="bg-black/50 backdrop-blur-sm text-white px-4 py-3 rounded-xl space-y-1.5 text-sm shadow-lg transition-all duration-300">
                <div className="flex items-center gap-2 justify-center font-semibold">
                  <Navigation className="w-4 h-4 animate-spin-slow" />
                  <span className="transition-all duration-300">
                    Rotate {Math.abs(diff?.heading || 0).toFixed(0)}° {(diff?.heading || 0) > 0 ? 'right' : 'left'}
                  </span>
                </div>
                {Math.abs(diff?.pitch || 0) > 5 && (
                  <div className="text-xs transition-all duration-300 fade-in">
                    Tilt {Math.abs(diff?.pitch || 0).toFixed(0)}° {(diff?.pitch || 0) > 0 ? 'down' : 'up'}
                  </div>
                )}
                {Math.abs(diff?.roll || 0) > 5 && (
                  <div className="text-xs transition-all duration-300 fade-in">
                    Roll {Math.abs(diff?.roll || 0).toFixed(0)}° {(diff?.roll || 0) > 0 ? 'right' : 'left'}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Location Info - Bottom */}
        <div className="absolute bottom-0 left-0 right-0 z-10 transition-all duration-300">
          <div className="mx-4 mb-4" style={{ marginBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
            <div className="bg-black/50 backdrop-blur-sm text-white p-3 rounded-xl max-w-md mx-auto transition-all duration-300 hover:bg-black/70 animate-scale-in">
              <h2 className="font-semibold text-sm mb-0.5 transition-all duration-300">{selectedLocation.name}</h2>
              <p className="text-white/70 text-xs transition-all duration-300">Match the camera position to the saved location</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Camera View
  return (
    <div ref={containerRef} className={`min-h-screen bg-black relative overflow-hidden ${isFullscreen ? '' : 'camera-windowed'}`}>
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
            <div className="absolute top-0 left-0 right-0 bg-red-500 text-white p-2 text-center z-20 text-sm">
              {error}
            </div>
          )}

          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="absolute inset-0 w-full h-full object-cover"
          />

          {/* Top Controls Overlay */}
          <div className="absolute top-0 left-0 right-0 z-10 transition-all duration-300">
            <div className="flex items-start justify-between p-3" style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}>
              {/* Orientation Info - Top Left */}
              <div className="bg-black/50 backdrop-blur-sm text-white px-2.5 py-1.5 rounded-lg text-[10px] leading-tight transition-all duration-300 hover:bg-black/70">
                <div>H: {currentOrientation.alpha.toFixed(0)}°</div>
                <div>P: {currentOrientation.beta.toFixed(0)}°</div>
                <div>R: {currentOrientation.gamma.toFixed(0)}°</div>
              </div>

              {/* Top Right Controls */}
              <div className="flex items-start gap-2">
                {/* Fullscreen Toggle Button */}
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="bg-black/50 backdrop-blur-sm text-white p-2.5 rounded-full hover:bg-black/70 transition-all duration-300 hover:scale-110 active:scale-95"
                  aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
                >
                  {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
                </button>

                {/* Menu Button */}
                <button
                  type="button"
                  onClick={() => setCurrentView('list')}
                  className="bg-black/50 backdrop-blur-sm text-white p-2.5 rounded-full hover:bg-black/70 transition-all duration-300 hover:scale-110 active:scale-95"
                  aria-label="View saved locations"
                >
                  <List className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Controls Overlay */}
          <div className="absolute bottom-0 left-0 right-0 z-10 transition-all duration-300">
            <div className="flex flex-col items-center gap-2 pb-4" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
              {/* GPS Info Bar */}
              {currentLocation && (
                <div className="mx-4 bg-black/50 backdrop-blur-sm text-white px-3 py-1.5 rounded-full text-[10px] max-w-md transition-all duration-300 animate-scale-in">
                  <div className="flex items-center justify-center gap-2">
                    <span className="font-mono">
                      {currentLocation.latitude.toFixed(5)}, {currentLocation.longitude.toFixed(5)}
                    </span>
                    <span className="text-white/70">
                      ±{currentLocation.accuracy.toFixed(0)}m
                    </span>
                  </div>
                </div>
              )}

              {/* Drop Pin Button - Bottom Center */}
              <button
                type="button"
                onClick={dropPin}
                disabled={!currentLocation}
                className={`${
                  currentLocation
                    ? 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800 hover:scale-105'
                    : 'bg-gray-600'
                } backdrop-blur-sm text-white px-8 py-4 rounded-full font-bold shadow-2xl transition-all duration-300 flex items-center gap-3 text-base active:scale-95`}
                aria-label="Drop pin at current location"
              >
                <MapPin className="w-6 h-6 transition-transform duration-300" />
                <span className="transition-all duration-300">Drop Pin</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default App;