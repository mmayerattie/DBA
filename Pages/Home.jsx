import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Volume2, Gauge, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import MetricCard from '@/components/MetricCard';
import ControlPanel from '@/components/ControlPanel';
import RealtimeChart from '@/components/RealtimeChart';

export default function Home() {
  // State
  const [isRunning, setIsRunning] = useState(false);
  const [dba, setDba] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [maxSpeed, setMaxSpeed] = useState(0);
  const [avgDba, setAvgDba] = useState(0);
  const [errors, setErrors] = useState([]);
  const [chartData, setChartData] = useState([]);

  // Refs for audio processing
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const micStreamRef = useRef(null);
  const animationFrameRef = useRef(null);
  const gpsWatchRef = useRef(null);
  const dbaHistoryRef = useRef([]);
  const lastPositionRef = useRef(null);
  const lastTimeRef = useRef(null);
  const startTimeRef = useRef(null);
  const chartUpdateIntervalRef = useRef(null);

  // Calculate dBA from audio data
  const calculateDBA = useCallback((dataArray) => {
    if (!dataArray || dataArray.length === 0) return 0;
    
    // Calculate RMS (Root Mean Square) of the audio signal
    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) {
      const normalized = (dataArray[i] - 128) / 128;
      sum += normalized * normalized;
    }
    const rms = Math.sqrt(sum / dataArray.length);
    
    // Convert RMS to decibels
    // Reference: 0 dB = threshold of hearing
    // Scaling factor adjusted for realistic microphone input
    let db = 20 * Math.log10(rms);
    
    // Map to realistic dBA range (30-100 dBA for typical environments)
    // Quiet room: ~30-40 dBA, Normal conversation: ~60 dBA, Loud music: ~90-100 dBA
    const dba = Math.max(30, Math.min(110, 94 + db));
    
    return dba;
  }, []);

  // Audio processing loop
  const processAudio = useCallback(() => {
    if (!analyserRef.current || !isRunning) return;

    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteTimeDomainData(dataArray);
    
    const currentDba = calculateDBA(dataArray);
    setDba(currentDba);
    
    // Track history for average
    dbaHistoryRef.current.push(currentDba);
    if (dbaHistoryRef.current.length > 100) {
      dbaHistoryRef.current.shift();
    }
    const avg = dbaHistoryRef.current.reduce((a, b) => a + b, 0) / dbaHistoryRef.current.length;
    setAvgDba(avg);

    animationFrameRef.current = requestAnimationFrame(processAudio);
  }, [isRunning, calculateDBA]);

  // Update chart data periodically (every 500ms)
  const updateChartData = useCallback(() => {
    if (!isRunning || !startTimeRef.current) return;
    
    const elapsedSeconds = Math.floor((Date.now() - startTimeRef.current) / 1000);
    const minutes = Math.floor(elapsedSeconds / 60);
    const seconds = elapsedSeconds % 60;
    const timeLabel = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    
    setChartData(prev => {
      const newData = [...prev, { time: timeLabel, dba: dba }];
      // Keep last 60 data points (30 seconds at 500ms intervals)
      if (newData.length > 60) {
        return newData.slice(-60);
      }
      return newData;
    });
  }, [isRunning, dba]);

  // Start microphone
  const startMicrophone = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 2048;
      
      const source = audioContextRef.current.createMediaStreamSource(stream);
      source.connect(analyserRef.current);
      
      processAudio();
    } catch (err) {
      setErrors(prev => [...prev.filter(e => e.type !== 'mic'), { type: 'mic', message: 'Microphone access denied' }]);
    }
  };

  // Stop microphone
  const stopMicrophone = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach(track => track.stop());
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
    }
  };

  // Start GPS for speed tracking
  const startGPS = () => {
    if (!navigator.geolocation) {
      setErrors(prev => [...prev.filter(e => e.type !== 'gps'), { type: 'gps', message: 'GPS not supported' }]);
      return;
    }

    gpsWatchRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, speed: gpsSpeed } = position.coords;
        const timestamp = position.timestamp;
        
        // Calculate speed from position changes for more reliable measurements
        if (lastPositionRef.current && lastTimeRef.current) {
          const timeDiff = (timestamp - lastTimeRef.current) / 1000; // seconds
          
          // Only calculate speed if enough time has passed (at least 1 second)
          if (timeDiff >= 1) {
            const distance = calculateDistance(
              lastPositionRef.current.latitude,
              lastPositionRef.current.longitude,
              latitude,
              longitude
            );
            
            // Speed in km/h
            const calculatedSpeed = (distance / timeDiff) * 3.6;
            
            // Use GPS speed if available and reliable, otherwise use calculated
            let finalSpeed = calculatedSpeed;
            if (gpsSpeed !== null && gpsSpeed !== undefined && gpsSpeed >= 0) {
              finalSpeed = gpsSpeed * 3.6; // m/s to km/h
            }
            
            // Smooth out speed readings (simple moving average)
            const smoothedSpeed = finalSpeed < 0.5 ? 0 : finalSpeed; // Ignore very small speeds (noise)
            
            setSpeed(smoothedSpeed);
            setMaxSpeed(prev => Math.max(prev, smoothedSpeed));
            
            // Update references
            lastPositionRef.current = { latitude, longitude };
            lastTimeRef.current = timestamp;
          }
        } else {
          // First reading - just store the position
          lastPositionRef.current = { latitude, longitude };
          lastTimeRef.current = timestamp;
        }
        
        setErrors(prev => prev.filter(e => e.type !== 'gps'));
      },
      (err) => {
        setErrors(prev => [...prev.filter(e => e.type !== 'gps'), { type: 'gps', message: 'GPS access denied or unavailable' }]);
      },
      { 
        enableHighAccuracy: true, 
        maximumAge: 1000,
        timeout: 10000
      }
    );
  };

  // Stop GPS
  const stopGPS = () => {
    if (gpsWatchRef.current) {
      navigator.geolocation.clearWatch(gpsWatchRef.current);
    }
  };

  // Calculate distance between two coordinates (Haversine formula)
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371000; // Earth's radius in meters
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Control handlers
  const handleStart = async () => {
    setIsRunning(true);
    startTimeRef.current = Date.now();
    setChartData([]);
    await startMicrophone();
    startGPS();
    
    // Start chart update interval
    chartUpdateIntervalRef.current = setInterval(updateChartData, 500);
  };

  const handlePause = () => {
    setIsRunning(false);
    stopMicrophone();
    stopGPS();
    
    // Stop chart update interval
    if (chartUpdateIntervalRef.current) {
      clearInterval(chartUpdateIntervalRef.current);
    }
  };

  const handleRestart = () => {
    handlePause();
    setDba(0);
    setSpeed(0);
    setMaxSpeed(0);
    setAvgDba(0);
    setChartData([]);
    setErrors([]);
    dbaHistoryRef.current = [];
    lastPositionRef.current = null;
    lastTimeRef.current = null;
    startTimeRef.current = null;
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopMicrophone();
      stopGPS();
      if (chartUpdateIntervalRef.current) {
        clearInterval(chartUpdateIntervalRef.current);
      }
    };
  }, []);

  // Restart audio processing when isRunning changes
  useEffect(() => {
    if (isRunning && analyserRef.current) {
      processAudio();
    }
  }, [isRunning, processAudio]);

  // Update chart when dba changes
  useEffect(() => {
    if (isRunning) {
      updateChartData();
    }
  }, [isRunning, updateChartData]);

  return (
    <div className="min-h-screen bg-slate-950 text-white pb-32 sm:pb-36">
      {/* Background gradient */}
      <div className="fixed inset-0 bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 pointer-events-none" />
      <div className="fixed top-0 left-1/4 w-64 h-64 sm:w-96 sm:h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="fixed bottom-0 right-1/4 w-64 h-64 sm:w-96 sm:h-96 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Main content */}
      <div className="relative z-10 max-w-lg mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-6 sm:mb-8"
        >
          <h1 className="text-xl sm:text-2xl font-bold text-white mb-1">Sound Monitor</h1>
          <p className="text-xs sm:text-sm text-slate-500">Real-Time Audio Analysis</p>
        </motion.div>

        {/* Error alerts */}
        <AnimatePresence>
          {errors.map((error, i) => (
            <motion.div
              key={error.type}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-4"
            >
              <Alert variant="destructive" className="bg-red-900/20 border-red-800">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error.message}</AlertDescription>
              </Alert>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Real-time Chart - Main Component */}
        <RealtimeChart data={chartData} isActive={isRunning} />

        {/* Current dBA Display */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-slate-900/50 backdrop-blur-xl rounded-2xl sm:rounded-3xl border border-slate-800 p-6 sm:p-8 my-4 sm:my-6"
        >
          <div className="text-center">
            <p className="text-sm text-slate-400 mb-2">Current Level</p>
            <div className="flex items-baseline justify-center gap-2">
              <motion.span
                key={dba}
                initial={{ scale: 0.95 }}
                animate={{ scale: 1 }}
                className="text-5xl sm:text-6xl font-bold text-white"
                style={{ fontFamily: "'Inter', sans-serif", fontVariantNumeric: "tabular-nums" }}
              >
                {isRunning ? Math.round(dba) : '--'}
              </motion.span>
              <span className="text-xl sm:text-2xl text-slate-400">dBA</span>
            </div>
          </div>
        </motion.div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-4 sm:mb-6">
          <MetricCard
            icon={Gauge}
            label="Speed"
            value={isRunning ? speed.toFixed(1) : '--'}
            unit="km/h"
            color="green"
          />
          <MetricCard
            icon={Gauge}
            label="Max Speed"
            value={maxSpeed > 0 ? maxSpeed.toFixed(1) : '--'}
            unit="km/h"
            color="amber"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <MetricCard
            icon={Volume2}
            label="Avg dBA"
            value={isRunning && avgDba > 0 ? avgDba.toFixed(0) : '--'}
            unit="dBA"
            color="blue"
          />
          <MetricCard
            icon={Volume2}
            label="Peak dBA"
            value={dbaHistoryRef.current.length > 0 ? Math.max(...dbaHistoryRef.current).toFixed(0) : '--'}
            unit="dBA"
            color="purple"
          />
        </div>
      </div>

      {/* Control Panel */}
      <ControlPanel
        isRunning={isRunning}
        onStart={handleStart}
        onPause={handlePause}
        onRestart={handleRestart}
      />
    </div>
  );
}