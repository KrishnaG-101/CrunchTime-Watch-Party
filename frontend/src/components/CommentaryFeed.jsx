import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { EventBadge } from './EventBadge';

export function CommentaryFeed({ events }) {
  const [mode, setMode] = useState('HARSHA'); // 'HARSHA' | 'GENZ'

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Toggle */}
      <div className="flex p-1 bg-primary rounded-lg mb-4 cursor-pointer relative" onClick={() => setMode(m => m === 'HARSHA' ? 'GENZ' : 'HARSHA')}>
        <motion.div 
          className="absolute top-1 bottom-1 w-[calc(50%-4px)] bg-accent-blue/20 rounded shadow-sm z-0"
          animate={{ x: mode === 'HARSHA' ? 0 : '100%' }}
          transition={{ type: "spring", stiffness: 300, damping: 25 }}
        />
        <div className={`flex-1 text-center py-2 text-sm font-bold z-10 transition-colors duration-200 ${mode === 'HARSHA' ? 'text-white' : 'text-gray-400'}`}>
          Harsha Mode 🎙️
        </div>
        <div className={`flex-1 text-center py-2 text-sm font-bold z-10 transition-colors duration-200 ${mode === 'GENZ' ? 'text-white' : 'text-gray-400'}`}>
          GenZ Mode 💀
        </div>
      </div>

      {/* Feed Container */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
        {events.length === 0 ? (
          <div className="text-center text-gray-500 py-10 font-medium">Waiting for live events...</div>
        ) : (
           <AnimatePresence>
            {events.map((ev, i) => (
              <motion.div
                key={ev.id}
                initial={{ opacity: 0, x: -20, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                layout
                transition={{ duration: 0.3 }}
                className={`p-5 rounded-xl border relative overflow-hidden transition-all ${i === 0 ? 'border-accent-blue/40 shadow-[0_0_15px_rgba(0,212,255,0.1)] bg-primary/60' : 'border-white/5 bg-primary/30'}`}
              >
                <div className="flex justify-between items-start mb-3">
                  <EventBadge type={ev.type} />
                  <span className="text-xs text-gray-500 font-medium bg-secondary px-2 py-1 rounded">
                    {ev.ball}
                  </span>
                </div>
                <p className={`text-lg leading-relaxed ${mode === 'HARSHA' ? 'font-serif text-gray-200' : 'font-sans font-medium text-gray-100'}`}>
                  {mode === 'HARSHA' ? ev.harshaCommentary : ev.genZCommentary}
                </p>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
