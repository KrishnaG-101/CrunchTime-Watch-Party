import React from 'react';
import { motion } from 'framer-motion';

export function VibeMeter({ sentiment = 5 }) {
  // sentiment is 1 to 10
  // Map it to a rotation from -90deg to +90deg
  const normalized = Math.max(1, Math.min(10, sentiment));
  const rotation = ((normalized - 1) / 9) * 180 - 90;

  let vibeText = "Chilled 🧊";
  let color = "text-blue-400";
  if (normalized > 3) {
    vibeText = "Warming Up ⚡";
    color = "text-yellow-400";
  }
  if (normalized > 7) {
    vibeText = "Absolute Fire 🔥";
    color = "text-red-500";
  }

  return (
    <div className="bg-secondary p-6 rounded-xl shadow-lg border border-accent-orange/30 flex flex-col items-center justify-center relative overflow-hidden h-full">
      <h3 className="text-gray-400 text-sm tracking-widest uppercase font-bold mb-6 font-display">Live Vibe Meter</h3>
      
      <div className="relative w-48 h-24 overflow-hidden mb-4">
        {/* Semi-circle track */}
        <div className="absolute top-0 left-0 w-48 h-48 rounded-full border-[1.5rem] border-primary box-border"></div>
        {/* Gradient fill for track using conic gradient */}
        <div className="absolute top-0 left-0 w-48 h-48 rounded-full border-[1.5rem] border-transparent boder-t-blue-500 border-r-blue-500 border-b-red-500 border-l-red-500 opacity-60 mix-blend-screen"
             style={{ background: 'conic-gradient(from -90deg at 50% 100%, #3b82f6 0deg, #eab308 90deg, #ef4444 180deg)' }}></div>
        
        {/* Needle */}
        <motion.div 
          className="absolute bottom-0 left-1/2 w-1 h-20 bg-white origin-bottom rounded-t-full shadow-[0_0_10px_rgba(255,255,255,0.8)] z-10"
          style={{ x: "-50%" }}
          initial={{ rotate: -90 }}
          animate={{ rotate: rotation }}
          transition={{ type: "spring", stiffness: 60, damping: 15 }}
        >
          {/* Base circle */}
          <div className="absolute -bottom-2 -left-2 w-5 h-5 bg-white rounded-full"></div>
        </motion.div>
      </div>
      
      <motion.div 
        key={vibeText}
        initial={{ y: 10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className={`font-display text-2xl font-bold tracking-wide ${color}`}
      >
        {vibeText}
      </motion.div>
    </div>
  );
}
