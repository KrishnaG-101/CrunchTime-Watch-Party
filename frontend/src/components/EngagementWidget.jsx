import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Pizza, HelpCircle, Flame, Clock } from 'lucide-react';

export function EngagementWidget({ events }) {
  // Find the most recent engagement event (TIMEOUT_EVENT or TRIVIA_EVENT)
  const latestEngagement = useMemo(() => {
    return events.find(ev => ev.type === 'TIMEOUT_EVENT' || ev.type === 'TRIVIA_EVENT');
  }, [events]);

  if (!latestEngagement) {
    return (
      <div className="flex flex-col h-full justify-center items-center relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-accent-blue/5 rounded-full blur-2xl"></div>
        <Flame className="w-12 h-12 text-accent-blue/30 mb-3" />
        <h3 className="text-xl font-display font-medium text-gray-400">Match is On</h3>
        <p className="text-sm text-gray-500 text-center mt-2">Waiting for the next strategic timeout or trivia drop...</p>
      </div>
    );
  }

  const isTimeout = latestEngagement.type === 'TIMEOUT_EVENT';

  return (
    <div className="flex flex-col h-full relative overflow-hidden">
      {/* Dynamic Background effect */}
      <div className={`absolute top-0 right-0 w-40 h-40 rounded-full blur-3xl opacity-20 ${isTimeout ? 'bg-accent-orange' : 'bg-accent-blue'}`}></div>
      
      <div className="flex items-center gap-3 mb-4 border-b border-white/10 pb-3">
        {isTimeout ? (
          <div className="p-2 bg-accent-orange/20 rounded-lg text-accent-orange">
            <Pizza className="w-5 h-5" />
          </div>
        ) : (
          <div className="p-2 bg-accent-blue/20 rounded-lg text-accent-blue">
            <HelpCircle className="w-5 h-5" />
          </div>
        )}
        <div>
          <h2 className="text-xl font-display font-bold text-white">
            {isTimeout ? 'The Refuel Station' : 'Fan Zone Trivia'}
          </h2>
          <p className="text-xs text-gray-400 flex items-center gap-1">
            <Clock className="w-3 h-3" /> {latestEngagement.ball}
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
        <AnimatePresence mode="wait">
          <motion.div
            key={latestEngagement.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.4 }}
          >
            {isTimeout ? (
              <div className="space-y-4">
                <p className="text-sm text-gray-300 italic mb-4 border-l-2 border-accent-orange/50 pl-3">
                  Strategic Timeout! Time to grab a bite.
                </p>
                <div className="bg-primary/50 rounded-xl p-4 border border-white/5 shadow-inner">
                  <div className="text-sm text-gray-200 whitespace-pre-wrap font-medium leading-relaxed">
                    {/* The content comes directly from Gemini which formatted it nicely */}
                    {latestEngagement.content}
                  </div>
                </div>
                <button className="w-full mt-4 bg-gradient-to-r from-accent-orange to-red-500 hover:from-accent-orange/80 hover:to-red-500/80 text-white font-bold py-3 rounded-xl shadow-lg transition-all transform hover:scale-[1.02]">
                  Order Now via Swiggy 🛵
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-primary/50 rounded-xl p-4 border border-accent-blue/20 shadow-inner">
                  <h4 className="text-lg font-bold text-white mb-4">
                    {latestEngagement.content?.question || "Predict the next ball!"}
                  </h4>
                  <div className="space-y-2">
                    {latestEngagement.content?.options?.map((opt, idx) => (
                      <button 
                        key={idx}
                        className="w-full text-left p-3 rounded-lg bg-secondary border border-white/10 hover:border-accent-blue hover:bg-accent-blue/10 transition-colors text-sm text-gray-300"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
