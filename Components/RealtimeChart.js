import React from 'react';
import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Activity } from 'lucide-react';

export default function RealtimeChart({ data, isActive }) {
  // Custom tooltip
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-800/95 backdrop-blur-xl border border-slate-700 rounded-lg px-3 py-2">
          <p className="text-sm text-white font-semibold">{payload[0].value.toFixed(1)} dBA</p>
          <p className="text-xs text-slate-400">{payload[0].payload.time}</p>
        </div>
      );
    }
    return null;
  };

  // Determine line color based on current level
  const getLineColor = () => {
    if (!data || data.length === 0) return '#3b82f6';
    const currentLevel = data[data.length - 1]?.dba || 0;
    if (currentLevel < 50) return '#10b981'; // green
    if (currentLevel < 70) return '#3b82f6'; // blue
    if (currentLevel < 85) return '#f59e0b'; // amber
    return '#ef4444'; // red
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-slate-900/50 backdrop-blur-xl rounded-2xl sm:rounded-3xl border border-slate-800 p-4 sm:p-6"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 sm:w-5 sm:h-5 text-blue-400" />
          <span className="text-xs sm:text-sm font-medium text-slate-400 uppercase tracking-wider">
            Real-Time Sound Level
          </span>
        </div>
        {isActive && (
          <motion.div
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="flex items-center gap-2"
          >
            <div className="w-2 h-2 rounded-full bg-red-500" />
            <span className="text-xs text-slate-500">Recording</span>
          </motion.div>
        )}
      </div>

      {/* Chart */}
      <div className="w-full" style={{ height: '300px' }}>
        {data && data.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart 
              data={data}
              margin={{ top: 5, right: 10, left: -20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
              <XAxis 
                dataKey="time" 
                stroke="#64748b"
                tick={{ fill: '#64748b', fontSize: 11 }}
                tickLine={{ stroke: '#64748b' }}
              />
              <YAxis 
                domain={[20, 120]}
                stroke="#64748b"
                tick={{ fill: '#64748b', fontSize: 11 }}
                tickLine={{ stroke: '#64748b' }}
                label={{ value: 'dBA', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 12 }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Line 
                type="monotone" 
                dataKey="dba" 
                stroke={getLineColor()}
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              {/* Reference lines for different sound levels */}
              <line x1="0%" y1="50%" x2="100%" y2="50%" stroke="#f59e0b" strokeWidth={1} strokeDasharray="5 5" opacity={0.3} />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex items-center justify-center h-full">
            <p className="text-slate-500 text-sm">Press play to start recording</p>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-4 mt-4 text-xs text-slate-500">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-emerald-500" />
          <span>Quiet (&lt;50)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-blue-500" />
          <span>Moderate (50-70)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-amber-500" />
          <span>Loud (70-85)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-red-500" />
          <span>Very Loud (&gt;85)</span>
        </div>
      </div>
    </motion.div>
  );
}