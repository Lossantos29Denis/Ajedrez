import { useCallback, useEffect, useRef, useState } from 'react';

export interface Timer {
  whiteTime: number;
  blackTime: number;
  isRunning: boolean;
  activePlayer: 'white' | 'black' | null;
  startTimer: (player: 'white' | 'black') => void;
  stopTimer: () => void;
  resetTimer: (initialTime?: number) => void;
  addTime: (player: 'white' | 'black', seconds: number) => void;
  setTimes: (white: number, black: number) => void;
  formatTime: (time: number) => string;
}

export const useChessTimer = (initialTime: number = 600, onTimeout?: (player: 'white' | 'black') => void): Timer => {
  const [whiteTime, setWhiteTime] = useState(initialTime);
  const [blackTime, setBlackTime] = useState(initialTime);
  const [isRunning, setIsRunning] = useState(false);
  const [activePlayer, setActivePlayer] = useState<'white' | 'black' | null>(null);

  const intervalId = useRef<number | null>(null);
  const lastUpdateTimeRef = useRef<number>(Date.now());

  const stopTimer = useCallback(() => {
    console.log('[useChessTimer] stopTimer called');
    setIsRunning(false);
    setActivePlayer(null);
    if (intervalId.current !== null) {
      clearInterval(intervalId.current);
      intervalId.current = null;
    }
  }, []);

  const startTimer = useCallback((player: 'white' | 'black') => {
    console.log(`[useChessTimer] startTimer called for ${player}`);
    // Detener el timer actual primero (inline para evitar dependencia circular)
    setIsRunning(false);
    if (intervalId.current !== null) {
      clearInterval(intervalId.current);
      intervalId.current = null;
    }
    
    // Iniciar nuevo timer
    setActivePlayer(player);
    setIsRunning(true);
    lastUpdateTimeRef.current = Date.now();

    intervalId.current = setInterval(() => {
      const now = Date.now();
      const elapsedSeconds = Math.floor((now - lastUpdateTimeRef.current) / 1000);

      if (elapsedSeconds > 0) {
        lastUpdateTimeRef.current = now;
        console.log(`[useChessTimer] tick - player=${player} elapsed=${elapsedSeconds}`);

        if (player === 'white') {
          setWhiteTime(prev => {
            const newTime = prev - elapsedSeconds;
            if (newTime <= 0) {
              console.log('[useChessTimer] white timed out');
              // Detener inline en lugar de llamar a stopTimer
              if (intervalId.current !== null) {
                clearInterval(intervalId.current);
                intervalId.current = null;
              }
              setIsRunning(false);
              setActivePlayer(null);
              onTimeout?.('white');
              return 0;
            }
            return newTime;
          });
        } else {
          setBlackTime(prev => {
            const newTime = prev - elapsedSeconds;
            if (newTime <= 0) {
              console.log('[useChessTimer] black timed out');
              // Detener inline en lugar de llamar a stopTimer
              if (intervalId.current !== null) {
                clearInterval(intervalId.current);
                intervalId.current = null;
              }
              setIsRunning(false);
              setActivePlayer(null);
              onTimeout?.('black');
              return 0;
            }
            return newTime;
          });
        }
      }
    }, 1000) as unknown as number;
  }, [onTimeout]);

  const resetTimer = useCallback((newInitialTime: number = initialTime) => {
    // Detener inline en lugar de llamar a stopTimer
    setIsRunning(false);
    setActivePlayer(null);
    if (intervalId.current !== null) {
      clearInterval(intervalId.current);
      intervalId.current = null;
    }
    setWhiteTime(newInitialTime);
    setBlackTime(newInitialTime);
  }, [initialTime]);

  const addTime = useCallback((player: 'white' | 'black', seconds: number) => {
    if (player === 'white') {
      setWhiteTime(prev => Math.max(0, prev + seconds));
    } else {
      setBlackTime(prev => Math.max(0, prev + seconds));
    }
  }, []);

  const setTimes = useCallback((white: number, black: number) => {
    setWhiteTime(white);
    setBlackTime(black);
  }, []);

  const formatTime = useCallback((time: number): string => {
    const minutes = Math.floor(time / 60);
    const seconds = time % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }, []);

  // Efecto para limpiar el intervalo cuando el componente se desmonta
  useEffect(() => {
    return () => {
      console.log('[useChessTimer] unmount cleanup');
      if (intervalId.current !== null) clearInterval(intervalId.current);
      setIsRunning(false);
      setActivePlayer(null);
    };
  }, []);

  return {
    whiteTime,
    blackTime,
    isRunning,
    activePlayer,
    startTimer,
    stopTimer,
    resetTimer,
    addTime,
    setTimes,
    formatTime
  };
};