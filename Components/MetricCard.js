import React from 'react';
import { motion } from 'framer-motion';

export default function MetricCard({ icon: Icon, label, value, unit, subValue, color = "blue", size = "normal" }) {
  const colorClasses = {
    blue: "from-blue-500/20 to-blue-600/10 border-blue-500/30 text-blue-400",
    green: "from-emerald-500/20 to-emerald-600/10 border-emerald-500/30 text-emerald-400",
    amber: "from-amber-500/20 to-amber-600/10 border-amber-500/30 text-amber-400",
    purple: "from-purple-500/20 to-purple-600/10 border-purple-500/30 text-purple-400",
  };

  const iconColors = {
    blue: "text-blue-400",
    green: "text-emerald-400",
    amber: "text-amber-400",
    purple: "text-purple-400",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`
        relative overflow-hidden rounded-2xl 
        bg-gradient-to-br ${colorClasses[color] || colorClasses.blue}
        border backdrop-blur-xl
        ${size === "large" ? "p-6 sm:p-8" : "p-3 sm:p-5"}
      `}
    >
      
      <div className="relative z-10">
        <div className="flex items-center gap-1.5 sm:gap-2 mb-2 sm:mb-3">
          {Icon && <Icon className={`w-3.5 h-3.5 sm:w-5 sm:h-5 ${iconColors[color] || iconColors.blue}`} />}
          <span className="text-[10px] sm:text-sm font-medium text-slate-400 uppercase tracking-wider">
            {label}
          </span>
        </div>
        
        <div className="flex items-baseline gap-1 sm:gap-2">
          <motion.span
            key={value}
            initial={{ opacity: 0.5, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`font-bold text-white ${size === "large" ? "text-4xl sm:text-6xl" : "text-2xl sm:text-4xl"}`}
            style={{ fontFamily: "'Inter', sans-serif", fontVariantNumeric: "tabular-nums" }}
          >
            {value}
          </motion.span>
          <span className={`text-slate-400 ${size === "large" ? "text-base sm:text-xl" : "text-sm sm:text-lg"}`}>
            {unit}
          </span>
        </div>
        
        {subValue && (
          <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-slate-500">{subValue}</p>
        )}
      </div>
    </motion.div>
  );
}