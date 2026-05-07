import React from 'react';
import { useLiveFeed } from './hooks/useLiveFeed';
import { LiveScoreHeader } from './components/LiveScoreHeader';
import { VibeMeter } from './components/VibeMeter';
import { CommentaryFeed } from './components/CommentaryFeed';
import { ChatPanel } from './components/ChatPanel';
import { EngagementWidget } from './components/EngagementWidget';
import { Sparkles } from 'lucide-react';

const TARGET_MATCH_ID = "LIVE"; // Sync dynamically pulled match

function App() {
  const liveEvents = useLiveFeed(TARGET_MATCH_ID);
  
  // Latest sentiment
  const currentSentiment = liveEvents.length > 0 ? liveEvents[0].sentiment : 5;

  return (
    <div className="min-h-screen bg-primary text-text-main p-4 md:p-6 lg:p-8 font-sans">
      <div className="max-w-7xl mx-auto flex flex-col h-[calc(100vh-4rem)]">
        
        {/* Top Header Row */}
        <header className="mb-6 flex space-x-6 items-stretch">
          <div className="flex-none flex items-center justify-center p-4 bg-secondary rounded-xl border border-white/5 shadow-lg relative overflow-hidden">
             <div className="absolute top-0 right-0 w-32 h-32 bg-accent-orange/5 rounded-full blur-3xl"></div>
             <h1 className="text-2xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-accent-blue to-accent-orange font-display">
                IPL<br/><span className="text-4xl text-white">FAN ZONE</span>
             </h1>
             <Sparkles className="absolute top-3 right-3 w-4 h-4 text-accent-blue opacity-50" />
          </div>
          
          <div className="flex-1">
            <LiveScoreHeader matchId={TARGET_MATCH_ID} />
          </div>
          
          <div className="flex-none w-72">
            <VibeMeter sentiment={currentSentiment} />
          </div>
        </header>

        {/* Main Split Layout */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">
          
          {/* Left Column: Commentary */}
          <main className="flex flex-col min-h-0 lg:col-span-4 relative group">
             <div className="absolute -inset-1 bg-gradient-to-r from-accent-blue/20 to-purple-500/20 rounded-2xl blur opacity-30 group-hover:opacity-50 transition duration-1000"></div>
             <div className="flex-1 flex flex-col min-h-0 relative bg-secondary/40 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden p-4">
                 <div className="flex items-center justify-between mb-4 border-b border-white/5 pb-3">
                    <h2 className="text-xl font-display font-bold text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-400 tracking-wide">Live Commentary</h2>
                    <div className="flex items-center gap-2 px-3 py-1 bg-accent-blue/10 rounded-full border border-accent-blue/20">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent-blue opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-accent-blue"></span>
                      </span>
                      <span className="text-[10px] text-accent-blue uppercase tracking-wider font-bold">Auto-sync</span>
                    </div>
                 </div>
                 {/* Filter out non-commentary events for the feed */}
                 <div className="flex-1 min-h-0">
                    <CommentaryFeed events={liveEvents.filter(e => e.type === 'WICKET_EVENT' || e.type === 'BIG_HIT_EVENT' || e.type === 'COMMENTARY' || (!e.type?.includes('TIMEOUT') && !e.type?.includes('TRIVIA')))} />
                 </div>
             </div>
          </main>

          {/* Center Column: Engagement Widget */}
          <section className="flex flex-col min-h-0 lg:col-span-5 relative group">
             <div className="absolute -inset-1 bg-gradient-to-r from-accent-orange/20 to-yellow-500/20 rounded-2xl blur opacity-30 group-hover:opacity-50 transition duration-1000"></div>
             <div className="flex-1 flex flex-col min-h-0 relative bg-secondary/40 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden p-4">
                <EngagementWidget events={liveEvents} />
             </div>
          </section>

          {/* Right Column: Live Chat */}
          <aside className="flex flex-col min-h-0 lg:col-span-3 relative group">
             <div className="absolute -inset-1 bg-gradient-to-r from-green-500/20 to-emerald-500/20 rounded-2xl blur opacity-30 group-hover:opacity-50 transition duration-1000"></div>
             <div className="flex-1 flex flex-col min-h-0 relative bg-secondary/40 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden p-4">
                <ChatPanel matchId={TARGET_MATCH_ID} />
             </div>
          </aside>

        </div>
      </div>
    </div>
  );
}

export default App;
