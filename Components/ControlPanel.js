import React from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function ControlPanel({ isRunning, onStart, onPause, onRestart }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed bottom-0 left-0 right-0 p-4 sm:p-6 bg-gradient-to-t from-slate-950 via-slate-950/95 to-transparent"
    >
      <div className="max-w-md mx-auto flex items-center justify-center gap-3 sm:gap-4">
        {/* Restart Button */}
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <Button
            onClick={onRestart}
            variant="outline"
            size="lg"
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-full border-slate-600 bg-slate-800/50 hover:bg-slate-700/50 hover:border-slate-500"
          >
            <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5 text-slate-300" />
          </Button>
        </motion.div>

        {/* Main Play/Pause Button */}
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <Button
            onClick={isRunning ? onPause : onStart}
            size="lg"
            className={`
              w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 transition-all duration-300
              ${isRunning 
                ? 'bg-amber-500 hover:bg-amber-600 border-amber-400 shadow-lg shadow-amber-500/30' 
                : 'bg-emerald-500 hover:bg-emerald-600 border-emerald-400 shadow-lg shadow-emerald-500/30'
              }
            `}
          >
            {isRunning ? (
              <Pause className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
            ) : (
              <Play className="w-6 h-6 sm:w-8 sm:h-8 text-white ml-0.5 sm:ml-1" />
            )}
          </Button>
        </motion.div>

        {/* Spacer for symmetry */}
        <div className="w-12 h-12 sm:w-14 sm:h-14" />
      </div>

      {/* Status text */}
      <p className="text-center mt-3 sm:mt-4 text-xs sm:text-sm text-slate-500">
        {isRunning ? 'Recording sensors...' : 'Press play to start'}
      </p>
    </motion.div>
  );
}