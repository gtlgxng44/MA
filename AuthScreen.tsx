
import React, { useState } from 'react';
import { User } from '../types';
import { registerUser, getUser } from '../services/storageService';

interface AuthScreenProps {
  onAuthSuccess: (user: User) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthSuccess }) => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [isProducerMode, setIsProducerMode] = useState(false);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const [rlsFixVisible, setRlsFixVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // MASTER CREDENTIALS
  const ADMIN_EMAIL = 'GTLGXNG44@GMAIL.COM';
  const ADMIN_PASSCODE = 'GTL-PRO-2025';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setRlsFixVisible(false);
    setIsLoading(true);

    try {
      if (isProducerMode) {
        if (email.trim().toUpperCase() !== ADMIN_EMAIL.toUpperCase()) {
          throw new Error('This ID is not authorized for producer access.');
        }

        if (passcode !== ADMIN_PASSCODE) {
          throw new Error('Master Passcode Incorrect.');
        }
        
        const adminUser: User = {
          id: 'admin_master',
          username: 'BYTEBEATZ44',
          email: ADMIN_EMAIL,
          isAdmin: true
        };
        
        await registerUser(adminUser);
        onAuthSuccess(adminUser);
        return;
      }

      if (isRegistering) {
        if (!username.trim()) throw new Error("Stage name required.");
        
        const newUser: User = {
          id: `ARTIST_${Date.now()}`,
          username: username.trim(),
          email: email.trim().toLowerCase(),
          isAdmin: false
        };
        await registerUser(newUser);
        onAuthSuccess(newUser);
      } else {
        const existingUser = await getUser(email.trim());
        if (existingUser) {
          onAuthSuccess(existingUser);
        } else {
          setError('Artist not found. Sign up to join the market.');
          setIsRegistering(true);
        }
      }
    } catch (err: any) {
      if (err.message === "PROFILES_RLS_BLOCKED") {
        setError('DATABASE SECURITY BLOCK (RLS ERROR)');
        setRlsFixVisible(true);
      } else {
        setError(err.message || 'System error. Check connection.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] bg-black flex items-center justify-center p-6 overflow-hidden">
      {/* Dynamic Background Effects */}
      <div className="absolute inset-0 opacity-20 pointer-events-none">
        <div className={`absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full blur-[120px] animate-pulse transition-colors duration-1000 ${isProducerMode ? 'bg-amber-500' : 'bg-cyan-500'}`}></div>
        <div className={`absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full blur-[120px] animate-pulse delay-1000 transition-colors duration-1000 ${isProducerMode ? 'bg-orange-600' : 'bg-purple-600'}`}></div>
      </div>

      <div className="w-full max-w-md relative z-10 animate-in fade-in zoom-in-95 duration-700">
        <div className="text-center mb-10">
          <div className={`w-20 h-20 rounded-[28px] flex items-center justify-center font-bold text-3xl text-white italic mx-auto mb-6 shadow-2xl transition-all duration-500 ${isProducerMode ? 'bg-gradient-to-tr from-amber-500 to-orange-600 shadow-amber-500/40 rotate-12' : 'bg-gradient-to-tr from-cyan-500 to-purple-600 shadow-cyan-500/20'}`}>
            GTL
          </div>
          <h1 className="text-4xl font-black tracking-tighter text-white mb-2 uppercase italic">Records Market</h1>
          <p className={`font-bold uppercase tracking-widest text-[10px] transition-colors duration-500 ${isProducerMode ? 'text-amber-500' : 'text-zinc-500'}`}>
            {isProducerMode ? 'MASTER CONTROL CONSOLE' : 'AUTHORIZED ARTIST ENTRANCE'}
          </p>
        </div>

        <div className={`bg-zinc-900/50 backdrop-blur-3xl border transition-all duration-500 p-8 rounded-[40px] shadow-2xl ${isProducerMode ? 'border-amber-500/40 shadow-amber-500/20' : 'border-zinc-800 shadow-cyan-500/5'}`}>
          {rlsFixVisible ? (
            <div className="animate-in zoom-in-95 duration-300 space-y-6">
              <div className="bg-red-500/10 border border-red-500/30 p-5 rounded-3xl">
                <h3 className="text-red-500 font-black uppercase text-xs mb-2">Security Block Fix</h3>
                <p className="text-zinc-400 text-[10px] leading-relaxed font-bold">
                  When Supabase asks for an <span className="text-white">"SQL Expression"</span>, type:
                </p>
                <div className="bg-black py-3 px-4 rounded-xl border border-zinc-800 text-center mt-2">
                   <code className="text-amber-500 text-xl font-black uppercase tracking-widest">true</code>
                </div>
              </div>
              
              <div className="space-y-4">
                <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest text-center">-- OR RUN THIS SQL COMMAND --</p>
                <div className="bg-black/50 p-4 rounded-2xl border border-zinc-800 font-mono text-[9px] text-cyan-500">
                   ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;
                </div>
                <p className="text-[9px] text-zinc-400 italic text-center">Paste into Supabase > SQL Editor > Run</p>
              </div>

              <button 
                onClick={() => setRlsFixVisible(false)}
                className="w-full bg-white text-black font-black py-4 rounded-2xl uppercase text-xs shadow-xl shadow-white/10"
              >
                Fixed! Re-Try Entrance
              </button>
            </div>
          ) : (
            <>
              {!isProducerMode && (
                <div className="flex bg-black p-1 rounded-2xl mb-8">
                  <button 
                    type="button"
                    onClick={() => { setIsRegistering(false); setError(''); }}
                    className={`flex-1 py-3 text-sm font-bold rounded-xl transition-all ${!isRegistering ? 'bg-zinc-800 text-white shadow-lg' : 'text-zinc-500 hover:text-zinc-300'}`}
                  >
                    Entrance
                  </button>
                  <button 
                    type="button"
                    onClick={() => { setIsRegistering(true); setError(''); }}
                    className={`flex-1 py-3 text-sm font-bold rounded-xl transition-all ${isRegistering ? 'bg-zinc-800 text-white shadow-lg' : 'text-zinc-500 hover:text-zinc-300'}`}
                  >
                    Join
                  </button>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                {isRegistering && !isProducerMode && (
                  <div className="animate-in slide-in-from-top-2 duration-300">
                    <label className="block text-xs font-black text-zinc-500 uppercase mb-2 ml-1 tracking-widest">Stage Name</label>
                    <input 
                      required
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full bg-black border border-zinc-800 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-cyan-500 outline-none transition-all placeholder:text-zinc-700 font-bold"
                      placeholder="e.g. Young King"
                    />
                  </div>
                )}
                
                <div>
                  <label className={`block text-xs font-black uppercase mb-2 ml-1 tracking-widest ${isProducerMode ? 'text-amber-500' : 'text-zinc-500'}`}>
                    {isProducerMode ? 'Authorized Admin ID' : 'Email Address'}
                  </label>
                  <input 
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`w-full bg-black border rounded-2xl px-5 py-4 text-white outline-none transition-all placeholder:text-zinc-800 font-bold ${
                      isProducerMode ? 'border-amber-500/30 focus:ring-2 focus:ring-amber-500' : 'border-zinc-800 focus:ring-2 focus:ring-cyan-500'
                    }`}
                    placeholder={isProducerMode ? "master@gtlrecords.com" : "artist@email.com"}
                  />
                </div>

                {isProducerMode && (
                  <div className="animate-in slide-in-from-bottom-2 duration-300">
                    <label className="block text-xs font-black text-amber-500 uppercase mb-2 ml-1 tracking-widest">Master Access Key</label>
                    <input 
                      required
                      type="password"
                      value={passcode}
                      onChange={(e) => setPasscode(e.target.value)}
                      className="w-full bg-black border border-amber-500/30 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-amber-500 outline-none transition-all font-mono tracking-[0.5em]"
                      placeholder="••••••••"
                    />
                  </div>
                )}

                {error && (
                  <p className="text-red-400 text-[11px] text-center font-bold uppercase tracking-tight bg-red-500/10 py-3 px-4 rounded-xl border border-red-500/20">
                    {error}
                  </p>
                )}

                <button 
                  disabled={isLoading}
                  type="submit"
                  className={`w-full font-black text-lg py-5 rounded-2xl transition-all active:scale-95 shadow-xl mt-4 flex items-center justify-center gap-3 uppercase tracking-tighter ${
                    isProducerMode 
                      ? 'bg-amber-500 text-black hover:bg-amber-400 shadow-amber-500/40' 
                      : 'bg-white text-black hover:bg-cyan-500 hover:text-white shadow-cyan-500/10'
                  }`}
                >
                  {isLoading ? (
                    <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    isProducerMode ? 'Initialize Studio' : isRegistering ? 'Join Market' : 'Enter Market'
                  )}
                </button>
              </form>
            </>
          )}

          <div className="mt-8 pt-6 border-t border-zinc-800/50 flex flex-col items-center">
             <button 
              type="button"
              onClick={() => {
                setIsProducerMode(!isProducerMode);
                setIsRegistering(false);
                setError('');
                setEmail('');
                setPasscode('');
                setRlsFixVisible(false);
              }}
              className={`group flex flex-col items-center gap-2 transition-all duration-300 ${
                isProducerMode ? 'text-zinc-500 hover:text-white' : 'text-zinc-700 hover:text-amber-500'
              }`}
             >
               <div className={`p-3 rounded-full border transition-all duration-500 ${isProducerMode ? 'bg-zinc-800 border-zinc-700 group-hover:bg-zinc-700' : 'bg-amber-500/10 border-amber-500/20 group-hover:bg-amber-500/20'}`}>
                {isProducerMode ? (
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path></svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
                )}
               </div>
               <span className="text-[10px] font-black uppercase tracking-[0.2em]">
                 {isProducerMode ? 'Switch to Artist Entrance' : 'STAFF LOGIN (PRODUCER)'}
               </span>
             </button>
          </div>
        </div>
      </div>
    </div>
  );
};
