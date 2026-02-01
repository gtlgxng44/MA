
import React, { useState, useMemo, useEffect } from 'react';
import { AppSection, Beat, User } from './types';
import { Navbar } from './components/Navbar';
import { BeatCard } from './components/BeatCard';
import { AudioPlayer } from './components/AudioPlayer';
import { AIAssistant } from './components/AIAssistant';
import { FilterBar } from './components/FilterBar';
import { AddBeatModal } from './components/AddBeatModal';
import { AuthScreen } from './components/AuthScreen';
import { LyricLab } from './components/LyricLab';
import { BeatStream } from './components/BeatStream';
import { CheckoutModal } from './components/CheckoutModal';
import { subscribeToBeats, saveBeat, deleteBeat as deleteBeatFromStorage, getAllBeats } from './services/storageService';

const AUTH_STORAGE_KEY = 'gtl_current_artist_supabase';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem(AUTH_STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  });

  const [beats, setBeats] = useState<Beat[]>([]);
  const [isLoadingBeats, setIsLoadingBeats] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<AppSection>(AppSection.BROWSE);
  const [currentBeat, setCurrentBeat] = useState<Beat | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [suggestedBeatIds, setSuggestedBeatIds] = useState<string[]>([]);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  
  const [checkoutData, setCheckoutData] = useState<{ beat: Beat; license: string; price: number } | null>(null);

  const fetchBeats = async () => {
    setIsLoadingBeats(true);
    setDbError(null);
    try {
      const data = await getAllBeats();
      setBeats(data);
    } catch (err: any) {
      if (err.message === "RLS_ERROR") {
        setDbError("RLS_BLOCKED");
      } else {
        setDbError("CONNECTION_ERROR");
      }
    } finally {
      setIsLoadingBeats(false);
    }
  };

  useEffect(() => {
    let cleanup: (() => void) | undefined;
    
    if (currentUser) {
      cleanup = subscribeToBeats((realTimeBeats) => {
        setBeats(realTimeBeats);
        setIsLoadingBeats(false);
        setDbError(null);
      });
    }

    return () => {
      if (cleanup) cleanup();
    };
  }, [currentUser]);

  const handleAuthSuccess = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem(AUTH_STORAGE_KEY);
    setCurrentBeat(null);
    setIsPlaying(false);
  };

  const [searchText, setSearchText] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('All Genres');
  const [sortBy, setSortBy] = useState('newest');

  const genres = useMemo(() => {
    const set = new Set(beats.map(b => b.genre));
    return Array.from(set);
  }, [beats]);

  const handlePlay = (beat: Beat) => {
    if (currentBeat?.id === beat.id) {
      setIsPlaying(true);
    } else {
      setCurrentBeat(beat);
      setIsPlaying(true);
    }
  };

  const handleAddBeat = async (newBeat: Beat, audioBlob?: Blob, coverBlob?: Blob) => {
    try {
      await saveBeat(newBeat, audioBlob, coverBlob);
      setIsUploadModalOpen(false);
    } catch (err: any) {
      alert(`CLOUD REJECTION:\n${err.message}`);
      setIsHelpOpen(true);
    }
  };

  const handleDeleteBeat = async (id: string) => {
    try {
      await deleteBeatFromStorage(id);
      if (currentBeat?.id === id) {
        setCurrentBeat(null);
        setIsPlaying(false);
      }
    } catch (err) {
      alert("Failed to delete track.");
    }
  };

  const filteredAndSortedBrowseBeats = useMemo(() => {
    let result = [...beats];
    if (searchText) {
      const lowSearch = searchText.toLowerCase();
      result = result.filter(b => 
        b.title.toLowerCase().includes(lowSearch) || 
        b.producer.toLowerCase().includes(lowSearch)
      );
    }
    if (selectedGenre !== 'All Genres') {
      result = result.filter(b => b.genre === selectedGenre);
    }
    result.sort((a, b) => {
      switch (sortBy) {
        case 'price-low': return a.price - b.price;
        case 'price-high': return b.price - a.price;
        case 'bpm-low': return a.bpm - b.bpm;
        case 'bpm-high': return b.bpm - a.bpm;
        default: return 0;
      }
    });
    return result;
  }, [beats, searchText, selectedGenre, sortBy]);

  if (!currentUser) {
    return <AuthScreen onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans pb-40 overflow-x-hidden">
      {(activeSection === AppSection.BROWSE || activeSection === AppSection.AI_MATCH) && (
        <div className="bg-cyan-600/10 border-b border-cyan-500/20 py-2 overflow-hidden relative z-[60]">
          <div className="flex animate-[marquee_40s_linear_infinite] whitespace-nowrap items-center gap-12">
            {[...Array(12)].map((_, i) => (
              <span key={i} className="text-[10px] font-black uppercase tracking-widest text-cyan-400 flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-pulse"></span>
                GTL RECORDS PRODUCTION • BYTEBEATZ44 OFFICIAL CATALOG • SUPABASE REALTIME ENABLED
              </span>
            ))}
          </div>
        </div>
      )}

      <Navbar 
        activeSection={activeSection} 
        setActiveSection={setActiveSection} 
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      <main className={`${activeSection === AppSection.STREAM ? 'max-w-full px-0 py-0' : 'max-w-7xl mx-auto px-6 py-12'} relative z-10 transition-all duration-500`}>
        <div className="animate-in fade-in duration-1000">
          {activeSection === AppSection.BROWSE && (
            <section>
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-16">
                <div className="max-w-3xl">
                  <div className="flex items-center gap-3 mb-6">
                    <span className={`text-[11px] font-black px-3 py-1 rounded-full uppercase tracking-tighter shadow-xl ${
                      currentUser.isAdmin ? 'bg-amber-500 text-black shadow-amber-500/20' : 'bg-cyan-500 text-black shadow-cyan-500/20'
                    }`}>
                      {currentUser.isAdmin ? 'Cloud Producer Control' : 'Authorized Artist Access'}
                    </span>
                    {currentUser.isAdmin && (
                       <div className="flex gap-2">
                         <button onClick={fetchBeats} className="text-[9px] font-black text-amber-500 uppercase tracking-widest bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/20 hover:bg-amber-500/20 transition-all">
                          Sync DB
                         </button>
                         <button onClick={() => setIsHelpOpen(true)} className="text-[9px] font-black text-white uppercase tracking-widest bg-zinc-800 px-3 py-1 rounded-full border border-zinc-700 hover:bg-zinc-700 transition-all flex items-center gap-1">
                          <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
                          SQL Fix Guide
                         </button>
                       </div>
                    )}
                  </div>
                  <h1 className="text-6xl lg:text-9xl font-black mb-6 tracking-tighter bg-gradient-to-b from-white to-zinc-700 bg-clip-text text-transparent italic leading-[0.9]">
                    {beats.length > 0 ? 'Market' : 'Empty'}
                  </h1>
                </div>
                {currentUser.isAdmin && (
                  <button onClick={() => setIsUploadModalOpen(true)} className="bg-cyan-500 text-black font-black px-12 py-6 rounded-3xl flex items-center gap-3 hover:bg-white transition-all transform hover:scale-105 active:scale-95 shadow-2xl shadow-cyan-500/30 group">
                    <svg className="group-hover:rotate-90 transition-transform" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                    New Drop
                  </button>
                )}
              </div>

              {beats.length > 0 && (
                <FilterBar 
                  searchText={searchText} setSearchText={setSearchText}
                  selectedGenre={selectedGenre} setSelectedGenre={setSelectedGenre}
                  sortBy={sortBy} setSortBy={setSortBy} genres={genres}
                />
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                {isLoadingBeats ? (
                  <div className="col-span-full py-40 text-center flex flex-col items-center">
                    <div className="w-16 h-16 border-[6px] border-zinc-900 border-t-cyan-500 rounded-full animate-spin mb-6"></div>
                    <p className="text-zinc-500 font-bold uppercase tracking-widest text-xs">Syncing Cloud Vault...</p>
                  </div>
                ) : dbError === "RLS_BLOCKED" ? (
                  <div className="col-span-full py-32 bg-red-500/5 border border-red-500/20 rounded-[64px] text-center p-12">
                    <h3 className="text-3xl font-black text-red-500 mb-4 uppercase italic">Security Blocked Access</h3>
                    <p className="text-zinc-400 max-w-lg mx-auto mb-8 font-bold text-sm leading-relaxed">
                      Your Supabase database has Row Level Security (RLS) enabled but no public access policies. <br/><br/>
                      <span className="text-white">TO FIX THIS:</span> Click the <span className="text-amber-500">"SQL Fix Guide"</span> button at the top.
                    </p>
                    <div className="flex justify-center gap-4">
                      <button onClick={() => setIsHelpOpen(true)} className="bg-amber-500 text-black font-black px-10 py-4 rounded-2xl uppercase text-xs shadow-lg shadow-amber-500/20">Open Setup Guide</button>
                      <button onClick={fetchBeats} className="bg-white text-black font-black px-10 py-4 rounded-2xl uppercase text-xs">Retry Connection</button>
                    </div>
                  </div>
                ) : filteredAndSortedBrowseBeats.length > 0 ? (
                  filteredAndSortedBrowseBeats.map((beat) => (
                    <BeatCard 
                      key={beat.id} beat={beat} onPlay={handlePlay} 
                      isPlaying={isPlaying && currentBeat?.id === beat.id} 
                      currentUser={currentUser} onDelete={handleDeleteBeat}
                      onCheckout={(beat, license, price) => setCheckoutData({ beat, license, price })}
                    />
                  ))
                ) : (
                  <div className="col-span-full py-32 text-center border-2 border-dashed border-zinc-800 rounded-[64px] flex flex-col items-center justify-center bg-zinc-900/5 hover:bg-zinc-900/10 transition-all">
                    <h3 className="text-4xl font-black text-white mb-4 tracking-tighter uppercase italic">No Tracks Found</h3>
                    <p className="text-zinc-500 max-w-sm mb-8 font-bold uppercase tracking-widest text-[10px]">
                      {currentUser.isAdmin ? "Database is empty. Ensure 'beats' table exists and RLS is configured." : "Adjust filters or contact BYTEBEATZ44 for custom production."}
                    </p>
                    {currentUser.isAdmin && (
                      <div className="flex gap-4">
                        <button onClick={() => setIsUploadModalOpen(true)} className="bg-cyan-500 text-black font-black px-8 py-3 rounded-xl uppercase text-[10px]">Upload First Beat</button>
                        <button onClick={() => setIsHelpOpen(true)} className="bg-zinc-800 text-white font-black px-8 py-3 rounded-xl uppercase text-[10px]">Setup Guide</button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>
          )}

          {activeSection === AppSection.STREAM && (
            <BeatStream beats={beats} onPlay={handlePlay} currentBeat={currentBeat} isPlaying={isPlaying} />
          )}

          {activeSection === AppSection.AI_MATCH && (
            <section className="animate-in fade-in slide-in-from-bottom-8 duration-700 px-4">
               <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
                 <AIAssistant beats={beats} onSuggestBeats={(ids) => setSuggestedBeatIds(ids)} />
                 <div className="space-y-8">
                    <h2 className="text-4xl font-black uppercase tracking-tighter italic border-b-2 border-cyan-500 w-fit pr-8 pb-2">AI Match Results</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      {beats.filter(b => suggestedBeatIds.includes(b.id)).length > 0 ? 
                        beats.filter(b => suggestedBeatIds.includes(b.id)).map((beat) => (
                          <BeatCard key={beat.id} beat={beat} onPlay={handlePlay} isPlaying={isPlaying && currentBeat?.id === beat.id} currentUser={currentUser} onCheckout={(beat, license, price) => setCheckoutData({ beat, license, price })} />
                        )) : (
                        <div className="col-span-full p-12 bg-zinc-900/40 rounded-[32px] border border-zinc-800 text-center">
                           <p className="text-zinc-500 font-bold uppercase text-[10px] tracking-widest">Speak to the A&R bot to discover hidden tracks.</p>
                        </div>
                      )}
                    </div>
                 </div>
               </div>
            </section>
          )}

          {activeSection === AppSection.LYRIC_LAB && (
            <div className="px-4">
              <LyricLab beats={beats} />
            </div>
          )}
        </div>
      </main>

      <AddBeatModal isOpen={isUploadModalOpen} onClose={() => setIsUploadModalOpen(false)} onAdd={handleAddBeat} />
      
      {/* Help Modal */}
      {isHelpOpen && (
        <div className="fixed inset-0 z-[250] bg-black/95 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="bg-zinc-900 border border-zinc-800 w-full max-w-2xl rounded-[40px] overflow-hidden shadow-2xl max-h-[90vh] flex flex-col">
            <div className="p-8 border-b border-zinc-800 flex justify-between items-center bg-zinc-950/50">
              <h2 className="text-2xl font-black text-amber-500 uppercase italic">Supabase Master Setup</h2>
              <button onClick={() => setIsHelpOpen(false)} className="text-zinc-500 hover:text-white p-2">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </div>
            <div className="p-8 overflow-y-auto space-y-8 flex-1 custom-scrollbar">
              
              <div className="p-6 bg-red-500/10 border border-red-500/20 rounded-3xl">
                <h3 className="text-white font-black text-lg mb-4 flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-red-500 text-white flex items-center justify-center text-sm font-black tracking-tighter">1</span>
                  Fixing Upload Rejections
                </h3>
                <p className="text-zinc-400 text-sm leading-relaxed mb-4">
                  Even if buckets are "Public", you must add an **Insert Policy**. Go to **Storage > Policies**. Click **"New Policy"** for both <code className="text-white">audio</code> and <code className="text-white">covers</code>.
                  <br/><br/>
                  Choose **"For Authenticated Users"** (or Anon), and when it asks for the **Expression**, type:
                </p>
                <div className="bg-black py-4 rounded-xl border border-zinc-800 text-center">
                   <code className="text-amber-500 text-4xl font-black uppercase tracking-[0.2em]">true</code>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-white font-black text-lg flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-amber-500 text-black flex items-center justify-center text-sm italic font-brand">2</span>
                  The "Master Fix" (SQL Editor)
                </h3>
                <p className="text-zinc-400 text-sm leading-relaxed ml-11">
                  Run this in the **SQL Editor** to bypass all security blocks forever:
                </p>
                <div className="ml-11 bg-black p-5 rounded-2xl border border-zinc-800 font-mono text-[10px] text-cyan-400 whitespace-pre overflow-x-auto custom-scrollbar">
{`ALTER TABLE beats DISABLE ROW LEVEL SECURITY;
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;

-- Allow storage uploads
CREATE POLICY "Public Upload" ON storage.objects FOR INSERT WITH CHECK (true);
CREATE POLICY "Public Read" ON storage.objects FOR SELECT USING (true);`}
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-white font-black text-lg flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-amber-500 text-black flex items-center justify-center text-sm italic font-brand">3</span>
                  Check Bucket Visibility
                </h3>
                <p className="text-zinc-400 text-sm leading-relaxed ml-11">
                  In **Storage**, verify the <code className="text-white">audio</code> and <code className="text-white">covers</code> buckets have the <span className="text-green-500 font-bold">"Public"</span> badge next to their names.
                </p>
              </div>
            </div>
            <div className="p-8 bg-black/40 text-center">
              <button onClick={() => setIsHelpOpen(false)} className="bg-white text-black font-black px-12 py-4 rounded-2xl uppercase text-xs hover:bg-amber-500 transition-all">Retry Upload</button>
            </div>
          </div>
        </div>
      )}

      <CheckoutModal 
        isOpen={!!checkoutData} 
        onClose={() => setCheckoutData(null)}
        beat={checkoutData?.beat || null}
        licenseType={checkoutData?.license || ''}
        price={checkoutData?.price || 0}
        currentUser={currentUser}
      />
      <AudioPlayer currentBeat={currentBeat} isPlaying={isPlaying} setIsPlaying={setIsPlaying} />
      
      <style>{`
        @keyframes marquee { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #18181b; border-radius: 10px; }
      `}</style>
    </div>
  );
};

export default App;
