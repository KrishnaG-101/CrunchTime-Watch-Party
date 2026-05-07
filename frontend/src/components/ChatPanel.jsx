import React, { useState, useEffect, useRef } from 'react';

export function ChatPanel({ matchId }) {
  const [messages, setMessages] = useState(() => {
    const saved = localStorage.getItem(`ipl_chat_${matchId}`);
    return saved ? JSON.parse(saved) : [];
  });
  const [inputText, setInputText] = useState('');
  const [username, setUsername] = useState(localStorage.getItem('ipl_username') || '');
  const [tempName, setTempName] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    // Save messages to local storage whenever they change
    localStorage.setItem(`ipl_chat_${matchId}`, JSON.stringify(messages));
  }, [messages, matchId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleJoin = (e) => {
    e.preventDefault();
    if (tempName.trim()) {
      setUsername(tempName.trim());
      localStorage.setItem('ipl_username', tempName.trim());
    }
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!inputText.trim() || !username) return;

    const newMessage = {
      id: `msg_${Date.now()}`,
      text: inputText.trim(),
      user: username,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, newMessage]);
    setInputText('');
  };

  if (!username) {
    return (
      <div className="flex flex-col h-full justify-center items-center">
        <h2 className="text-2xl font-display font-bold text-white mb-2">Join the Watch Party</h2>
        <p className="text-gray-400 text-sm mb-6 text-center">Enter a display name to start your local chat session!</p>
        <form onSubmit={handleJoin} className="w-full max-w-sm flex flex-col gap-3">
          <input 
            type="text" 
            placeholder="Your Display Name" 
            value={tempName}
            onChange={(e) => setTempName(e.target.value)}
            className="bg-primary border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-accent-blue"
            maxLength={20}
          />
          <button 
            type="submit"
            className="bg-accent-blue hover:bg-accent-blue/80 text-black font-bold py-2 rounded-lg transition-colors"
          >
            Join Session
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full relative">
      <div className="flex justify-between items-center mb-3 px-2 border-b border-white/10 pb-3">
        <h2 className="text-xl font-display font-medium text-gray-200">Local Session Log</h2>
        <span className="text-xs text-gray-400 bg-primary px-2 py-1 rounded">As: {username}</span>
      </div>

      <div className="flex-1 overflow-y-auto mb-4 space-y-3 pr-2 custom-scrollbar min-h-0">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 py-10 text-sm">Be the first to log a message!</div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className={`flex flex-col ${msg.user === username ? 'items-end' : 'items-start'}`}>
              <span className="text-[10px] text-gray-500 ml-1 mr-1 mb-0.5">{msg.user}</span>
              <div className={`px-3 py-2 rounded-xl max-w-[85%] text-sm ${msg.user === username ? 'bg-accent-blue/20 text-blue-100 rounded-tr-sm border border-accent-blue/30' : 'bg-primary/80 text-gray-200 rounded-tl-sm border border-white/5'}`}>
                {msg.text}
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSendMessage} className="flex gap-2">
        <input 
          type="text" 
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Jot down your thoughts..." 
          className="flex-1 bg-primary border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-accent-blue"
        />
        <button 
          type="submit" 
          disabled={!inputText.trim()}
          className="bg-accent-orange hover:bg-accent-orange/80 disabled:opacity-50 disabled:cursor-not-allowed text-black font-bold px-4 rounded-lg transition-colors text-sm"
        >
          Send
        </button>
      </form>
    </div>
  );
}
