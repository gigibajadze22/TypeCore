import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';

const DICTIONARY = {
  level1: ['DO', 'IF', 'IT', 'MY', 'GO', 'UP', 'BE', 'AM', 'NO', 'SO'],
  level2: ['SKY', 'RED', 'SUN', 'FLY', 'RUN', 'TOP', 'KEY', 'WEB', 'LOG', 'BIT', 'NET', 'HUB', 'CPU', 'DEV', 'APP', 'WIN', 'CAT', 'DOG', 'BOX', 'ICE'],
  level3: ['CODE', 'DATA', 'BASE', 'USER', 'CHIP', 'HOST', 'PORT', 'LINK', 'FLOW', 'SYNC', 'NEON', 'CORE', 'VOID', 'NODE', 'FIRE', 'WIND', 'BLUE', 'FAST'],
  level4: ['CYBER', 'PROXY', 'CLOUD', 'LIGHT', 'BRAIN', 'SMART', 'PIXEL', 'SPACE', 'DREAM', 'WORLD', 'POWER', 'SHIFT', 'INPUT', 'LOGIC', 'MATCH'],
  level5: ['SERVER', 'SYSTEM', 'MOBILE', 'GLOBAL', 'SEARCH', 'PLAYER', 'ONLINE', 'FUTURE', 'ACTION', 'SCREEN', 'BINARY', 'ENCODE', 'UPDATE'],
  level6: ['TERMINAL', 'PROTOCOL', 'FIREWALL', 'DATABASE', 'SECURITY', 'SOFTWARE', 'NETWORK', 'BROWSER', 'FUNCTION', 'VARIABLE', 'CONSTANT'],
  level7: ['VULNERABILITY', 'BLOCKCHAIN', 'INFRASTRUCTURE', 'ARCHITECTURE', 'AUTHENTICATION', 'DECRYPTION', 'ALGORITHM', 'CYBERSECURITY']
};

const KEYBOARD_LAYOUT = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M', '⌫'],
  ['SPACE']
];

const App = () => {
  const [gameState, setGameState] = useState('SETUP');
  const [targetName, setTargetName] = useState('');
  const [currentWord, setCurrentWord] = useState('');
  const [userInput, setUserInput] = useState('');
  const [steps, setSteps] = useState(0); 
  const [timeLeft, setTimeLeft] = useState(100);
  const [lastWords, setLastWords] = useState([]);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1100);
  
  const [deathCount, setDeathCount] = useState(0);
  const [crazySDK, setCrazySDK] = useState(null);
  
  const [hasUsedReward, setHasUsedReward] = useState(false);

  const TOTAL_STEPS = 40; 

  // ბანერის მოთხოვნის ცალკე ფუნქცია ოპტიმიზაციისთვის
  const requestGameBanner = useCallback(() => {
    if (window.CrazyGames && window.CrazyGames.SDK && window.CrazyGames.SDK.banner) {
      try {
        window.CrazyGames.SDK.banner.requestBanner({
          id: 'crazy-banner-container',
          width: 320,
          height: 50
        });
        console.log("Banner requested");
      } catch (e) {
        console.warn("Banner request failed", e);
      }
    }
  }, []);

  useEffect(() => {
    const initSDK = async () => {
      if (window.CrazyGames && window.CrazyGames.SDK) {
        const sdk = window.CrazyGames.SDK;
        try {
          await sdk.init(); 
          setCrazySDK(sdk);
          sdk.game.loadingStop(); 
          console.log("SDK Initialized");
          // პირველი ბანერის გამოძახება
          requestGameBanner();
        } catch (e) {
          console.warn("SDK initialization skipped", e);
        }
      }
    };
    initSDK();
    const handleResize = () => setIsMobile(window.innerWidth < 1100);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [requestGameBanner]);

  const getNextWord = useCallback((currentSteps) => {
    let pool;
    if (currentSteps < 5) pool = DICTIONARY.level1;
    else if (currentSteps < 10) pool = DICTIONARY.level2;
    else if (currentSteps < 15) pool = DICTIONARY.level3;
    else if (currentSteps < 22) pool = DICTIONARY.level4;
    else if (currentSteps < 28) pool = DICTIONARY.level5;
    else if (currentSteps < 35) pool = DICTIONARY.level6;
    else pool = DICTIONARY.level7;

    const available = pool.filter(w => !lastWords.includes(w));
    const word = available.length > 0 ? available[Math.floor(Math.random() * available.length)] : pool[0];
    setLastWords(prev => [...prev.slice(-10), word]);
    return word;
  }, [lastWords]);

  const safePause = () => {
    if (!crazySDK) return;
    if (crazySDK.game.sdkGamePause) crazySDK.game.sdkGamePause();
    else if (crazySDK.game.gamePause) crazySDK.game.gamePause();
  };

  const safeContinue = () => {
    if (!crazySDK) return;
    if (crazySDK.game.sdkGameContinue) crazySDK.game.sdkGameContinue();
    else if (crazySDK.game.gameContinue) crazySDK.game.gameContinue();
  };

  const startGame = () => {
    if (!targetName.trim()) return;
    if (deathCount >= 5 && crazySDK) {
      safePause();
      try {
        crazySDK.ad.requestAd('midroll', {
          adStarted: () => console.log("Midroll started"),
          adFinished: () => {
            safeContinue();
            setDeathCount(0);
            requestGameBanner(); // ბანერის დაბრუნება Midroll-ის მერე
            actualStart();
          },
          adError: () => {
            safeContinue();
            requestGameBanner();
            actualStart();
          }
        });
      } catch (e) {
        safeContinue();
        actualStart();
      }
    } else {
      actualStart();
    }
  };

  const actualStart = () => {
    if (crazySDK) crazySDK.game.gameplayStart();
    setGameState('PLAYING');
    setSteps(0);
    setTimeLeft(100);
    setCurrentWord(getNextWord(0));
    setUserInput('');
    setHasUsedReward(false);
  };

  const watchAdToContinue = () => {
    if (crazySDK && !hasUsedReward) {
      safePause();
      try {
        crazySDK.ad.requestAd('rewarded', {
          adStarted: () => console.log("Rewarded ad started"),
          adFinished: () => {
            safeContinue();
            setHasUsedReward(true);
            requestGameBanner(); // ბანერის დაბრუნება Rewarded-ის მერე
            const newSteps = Math.max(0, steps - 1);
            setSteps(newSteps);
            setGameState('PLAYING');
            setTimeLeft(100);
            setUserInput('');
            setCurrentWord(getNextWord(newSteps));
          },
          adError: (error) => {
            safeContinue();
            requestGameBanner();
            console.error("Ad failed", error);
            alert("Ad currently unavailable");
          }
        });
      } catch (e) {
        safeContinue();
        console.log("SDK not ready");
      }
    } else {
      alert("Reward already used or not available");
    }
  };

  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 0) { 
          if (crazySDK) {
            try { crazySDK.game.gameplayStop(); } catch(e) {}
          }
          setGameState('GAMEOVER'); 
          setDeathCount(d => d + 1);
          return 0; 
        }
        const balancedSpeed = 0.55 * (1 + steps / 15);
        return prev - balancedSpeed;
      });
    }, 100);
    return () => clearInterval(timer);
  }, [gameState, steps, crazySDK]);

  const handleKeyInput = useCallback((key) => {
    const char = key === 'SPACE' ? ' ' : key;
    if (window.navigator.vibrate) window.navigator.vibrate(15);
    
    if (gameState === 'SETUP') {
      if (char === '⌫') setTargetName(prev => prev.slice(0, -1));
      else if (targetName.length < 18) setTargetName(prev => prev + char);
      return;
    }
    if (gameState === 'PLAYING') {
      if (char === '⌫') {
        setUserInput(prev => prev.slice(0, -1));
        return;
      }
      const nextInput = userInput + char;
      if (currentWord.startsWith(nextInput)) {
        setUserInput(nextInput);
        if (nextInput === currentWord) {
          if (steps + 1 >= TOTAL_STEPS) {
            if (crazySDK) { try { crazySDK.game.gameplayStop(); } catch(e) {} }
            setGameState('WIN');
          } else {
            if (crazySDK) crazySDK.game.happytime(); 
            setSteps(s => s + 1);
            const recovery = Math.max(100 - (steps * 1.1), 60);
            setTimeLeft(recovery);
            setCurrentWord(getNextWord(steps + 1));
            setUserInput('');
          }
        }
      }
    }
  }, [gameState, userInput, currentWord, steps, getNextWord, targetName, crazySDK]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (isMobile && window.innerWidth < 1100) return; 
      if (e.key === 'Backspace') { e.preventDefault(); handleKeyInput('⌫'); }
      else if (e.key === ' ') { e.preventDefault(); handleKeyInput('SPACE'); }
      else if (e.key.length === 1) handleKeyInput(e.key.toUpperCase());
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyInput, isMobile]);

  const Cursor = () => (
    <motion.span
      animate={{ opacity: [0, 1, 0] }}
      transition={{ repeat: Infinity, duration: 0.8 }}
      style={{ display: 'inline-block', width: '2px', height: '1.2em', background: '#38bdf8', marginLeft: '2px', verticalAlign: 'middle' }}
    />
  );

  return (
    <div style={{ width: '100vw', height: '100vh', background: '#020617', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontFamily: '"Fira Code", monospace', overflow: 'hidden' }}>
      <div style={{ width: isMobile ? '100%' : '1100px', height: isMobile ? '100%' : '700px', display: 'flex', flexDirection: isMobile ? 'column' : 'row', background: '#050a1a', overflow: 'hidden' }}>
        
        {isMobile ? (
          <>
            <div style={{ height: '8%', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', borderBottom: '1px solid #1e293b', background: '#020617' }}>
              <div id="crazy-banner-container" style={{ width: '320px', height: '50px' }}></div>
            </div>
            <div style={{ height: '18%', width: '100%', position: 'relative', background: '#050a1a', overflow: 'hidden' }}>
               <div style={{ position: 'absolute', top: '8px', left: '50%', transform: 'translateX(-50%)', zIndex: 10 }}>
                 <div style={{ padding: '4px 15px', border: '1px solid #38bdf8', color: '#38bdf8', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold', background: '#050a1a', minWidth: '140px', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                   {targetName || 'ENTER TARGET'}
                   {gameState === 'SETUP' && <Cursor />}
                 </div>
               </div>
               <div style={{ position: 'absolute', bottom: '15px', left: '50%', transform: 'translateX(-50%)', width: '300px', height: '100px' }}>
                  <div style={{ position: 'relative', width: '100%', height: '100%' }}>
                    {[...Array(TOTAL_STEPS)].map((_, i) => (
                      <div key={i} style={{ position: 'absolute', bottom: i * 2.2, left: i * 6.5, width: '18px', height: '2.5px', background: i < steps ? '#38bdf8' : '#1e293b', boxShadow: i < steps ? '0 0 10px #38bdf8' : 'none' }} />
                    ))}
                    <motion.div animate={{ bottom: steps * 2.2, left: steps * 6.5 }} transition={{ type: 'spring', stiffness: 100 }} style={{ position: 'absolute', fontSize: '20px', zIndex: 5, transform: 'translateY(-10px)' }}>🏃‍♂️</motion.div>
                  </div>
               </div>
            </div>
            <div style={{ height: '22%', width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0 20px', textAlign: 'center' }}>
              {gameState === 'SETUP' && (
                <button onClick={() => setGameState('START')} style={{ padding: '12px 35px', background: '#38bdf8', borderRadius: '8px', fontWeight: 'bold', color: '#000', border: 'none' }}>CONFIRM</button>
              )}
              {gameState === 'START' && <button onClick={startGame} style={{ padding: '12px 45px', background: '#38bdf8', borderRadius: '8px', fontWeight: 'bold', color: '#000', border: 'none' }}>START</button>}
              {gameState === 'PLAYING' && (
                <>
                  <div style={{ fontSize: '3.5rem', fontWeight: '900', letterSpacing: '4px' }}>
                    {currentWord.split('').map((char, index) => (
                      <span key={index} style={{ color: index < userInput.length ? '#fff' : '#1e293b' }}>{char}</span>
                    ))}
                  </div>
                  <div style={{ width: '85%', height: '8px', background: '#1e293b', marginTop: '15px', borderRadius: '4px', overflow: 'hidden' }}>
                    <motion.div animate={{ width: `${timeLeft}%` }} transition={{ duration: 0.1, ease: 'linear' }} style={{ height: '100%', background: timeLeft < 30 ? '#fb7185' : '#38bdf8' }} />
                  </div>
                </>
              )}
              {(gameState === 'WIN' || gameState === 'GAMEOVER') && (
                 <div style={{ animation: 'fadeIn 0.5s', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ color: gameState === 'WIN' ? '#38bdf8' : '#fb7185', fontWeight: 'bold', fontSize: '1.4rem' }}>
                      {gameState === 'WIN' ? 'MISSION ACCOMPLISHED' : 'SYSTEM FAILED'}
                    </div>
                    {gameState === 'GAMEOVER' && steps > 0 && !hasUsedReward && (
                      <button onClick={watchAdToContinue} style={{ padding: '10px 20px', background: '#fb7185', borderRadius: '8px', fontWeight: 'bold', border: 'none', color: '#fff', fontSize: '12px' }}>
                        📺 KEEP LEVEL (1 CHANCE ONLY)
                      </button>
                    )}
                    <button onClick={gameState === 'WIN' ? () => {setGameState('SETUP'); setTargetName(''); setSteps(0)} : startGame} style={{ padding: '12px 40px', background: '#fff', borderRadius: '8px', fontWeight: 'bold', border: 'none', color: '#000' }}>
                      {gameState === 'WIN' ? 'NEW GAME' : 'RETRY'}
                    </button>
                 </div>
              )}
            </div>
            <div style={{ height: '52%', width: '100%', display: 'flex', flexDirection: 'column', gap: '8px', padding: '15px 10px', paddingBottom: 'calc(40px + env(safe-area-inset-bottom))', background: '#0f172a', justifyContent: 'flex-start', borderTop: '2px solid #1e293b' }}>
              {KEYBOARD_LAYOUT.map((row, rowIndex) => (
                <div key={rowIndex} style={{ display: 'flex', justifyContent: 'center', gap: '6px', height: '16%' }}>
                  {row.map(key => (
                    <button key={key} onClick={() => handleKeyInput(key)} style={{ flex: key === 'SPACE' ? '5' : (key === '⌫' ? '1.8' : '1.2'), background: '#1e293b', border: '1px solid #334155', color: '#fff', borderRadius: '10px', fontSize: key === 'SPACE' ? '14px' : '1.3rem', fontWeight: 'bold', touchAction: 'manipulation', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 0 #020617', maxWidth: key === 'SPACE' ? '400px' : '75px' }}>
                      {key}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <div style={{ flex: 1.2, padding: '60px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', borderRight: '1px solid #1e293b', position: 'relative' }}>
              <div id="crazy-banner-container" style={{ width: '320px', height: '50px', position: 'absolute', top: '20px' }}></div>
              {gameState === 'SETUP' && (
                <div style={{ textAlign: 'center' }}>
                  <h2 style={{ fontSize: '1.5rem', color: '#38bdf8', marginBottom: '10px' }}>NEW MISSION</h2>
                  <div style={{ background: '#020617', border: '2px solid #1e293b', color: '#fff', padding: '15px', borderRadius: '8px', width: '350px', height: '55px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>
                    {targetName || <span style={{color: '#334155'}}>TYPE TARGET...</span>}
                    <Cursor />
                  </div>
                  <br /><button onClick={() => setGameState('START')} style={{ marginTop: '30px', padding: '15px 40px', background: '#38bdf8', color: '#000', fontWeight: 'bold', borderRadius: '12px' }}>CONFIRM</button>
                </div>
              )}
              {gameState === 'START' && (
                <div style={{ textAlign: 'center' }}>
                  <h1 style={{ fontSize: '3.5rem', fontWeight: '900' }}>NEON_TYPE</h1>
                  <p style={{ color: '#38bdf8' }}>TARGET: {targetName}</p>
                  <button onClick={startGame} style={{ marginTop: '40px', padding: '18px 60px', background: '#38bdf8', color: '#000', fontWeight: 'bold', borderRadius: '12px' }}>START</button>
                </div>
              )}
              {gameState === 'PLAYING' && (
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '15px' }}>{TOTAL_STEPS - steps} STEPS REMAINING</div>
                  <div style={{ fontSize: '5.5rem', fontWeight: '900', letterSpacing: '6px' }}>
                    {currentWord.split('').map((char, index) => (
                      <span key={index} style={{ color: index < userInput.length ? '#fff' : '#1e293b' }}>{char}</span>
                    ))}
                  </div>
                  <div style={{ width: '450px', height: '12px', background: '#1e293b', marginTop: '70px', borderRadius: '10px', overflow: 'hidden' }}>
                    <motion.div animate={{ width: `${timeLeft}%` }} transition={{ duration: 0.1, ease: 'linear' }} style={{ height: '100%', background: timeLeft < 30 ? '#fb7185' : '#38bdf8' }} />
                  </div>
                </div>
              )}
              {(gameState === 'GAMEOVER' || gameState === 'WIN') && (
                <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '15px' }}>
                  <h1 style={{ fontSize: '3.5rem', color: gameState === 'WIN' ? '#38bdf8' : '#fb7185' }}>{gameState === 'WIN' ? 'MISSION ACCOMPLISHED' : 'FAILED'}</h1>
                  <p>{gameState === 'WIN' ? `YOU REACHED ${targetName}` : 'SYSTEM SHUTDOWN'}</p>
                  {gameState === 'GAMEOVER' && steps > 0 && !hasUsedReward && (
                    <button onClick={watchAdToContinue} style={{ padding: '10px 25px', background: '#fb7185', borderRadius: '8px', fontWeight: 'bold', border: 'none', color: '#fff' }}>
                      📺 WATCH AD TO CONTINUE (1 CHANCE ONLY)
                    </button>
                  )}
                  <button onClick={() => {setGameState('SETUP'); setTargetName(''); setSteps(0)}} style={{ padding: '15px 45px', background: '#fff', borderRadius: '10px', fontWeight: 'bold', color: '#000' }}>NEW GAME</button>
                </div>
              )}
            </div>
            <div style={{ flex: 1, background: 'linear-gradient(to top, #020617, #0f172a)', position: 'relative' }}>
                <div style={{ position: 'absolute', top: '50px', left: '50%', transform: 'translateX(-50%)', width: '100%', textAlign: 'center' }}>
                   <div style={{ padding: '10px 20px', border: '1px solid #38bdf8', color: '#38bdf8', borderRadius: '8px', fontWeight: 'bold', display: 'inline-block' }}>{targetName}</div>
                </div>
                <div style={{ position: 'absolute', bottom: '40px', left: '40px', width: '100%' }}>
                  {[...Array(TOTAL_STEPS)].map((_, i) => (
                    <div key={i} style={{ position: 'absolute', bottom: i * 15, left: i * 8, width: '50px', height: '4px', background: i < steps ? '#38bdf8' : '#1e293b' }} />
                  ))}
                  <motion.div animate={{ bottom: steps * 15, left: steps * 8 }} style={{ position: 'absolute', fontSize: '40px' }}>🏃‍♂️</motion.div>
                </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default App;