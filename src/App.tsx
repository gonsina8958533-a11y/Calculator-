/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { History, FlaskConical, ChevronLeft, Trash2, Copy, Check } from 'lucide-react';

type Operator = '+' | '-' | '×' | '÷' | '^' | null;

interface HistoryItem {
  calculation: string;
  result: string;
  timestamp: number;
}

export default function App() {
  const [display, setDisplay] = useState('0');
  const [prevValue, setPrevValue] = useState<number | null>(null);
  const [operator, setOperator] = useState<Operator>(null);
  const [waitingForOperand, setWaitingForOperand] = useState(false);
  const [isScientific, setIsScientific] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [copied, setCopied] = useState(false);
  
  const displayRef = useRef<HTMLDivElement>(null);
  const touchStart = useRef<number | null>(null);

  const handleDigit = (digit: string) => {
    if (waitingForOperand) {
      setDisplay(digit);
      setWaitingForOperand(false);
    } else {
      if (display.length >= 12 && !waitingForOperand) return; // Limit length
      setDisplay(display === '0' ? digit : display + digit);
    }
  };

  const handleDecimal = () => {
    if (waitingForOperand) {
      setDisplay('0.');
      setWaitingForOperand(false);
    } else if (!display.includes('.')) {
      setDisplay(display + '.');
    }
  };

  const handleClear = () => {
    setDisplay('0');
    setPrevValue(null);
    setOperator(null);
    setWaitingForOperand(false);
  };

  const handleToggleSign = () => {
    setDisplay((parseFloat(display) * -1).toString());
  };

  const handlePercent = () => {
    const value = parseFloat(display);
    setDisplay((value / 100).toString());
  };

  const performCalculation = (nextValue: number) => {
    if (prevValue === null || operator === null) return nextValue;

    let result = nextValue;
    switch (operator) {
      case '+': result = prevValue + nextValue; break;
      case '-': result = prevValue - nextValue; break;
      case '×': result = prevValue * nextValue; break;
      case '÷': result = prevValue / nextValue; break;
      case '^': result = Math.pow(prevValue, nextValue); break;
    }
    
    // Add to history
    const calculation = `${prevValue} ${operator} ${nextValue}`;
    setHistory(prev => [{ calculation, result: String(result), timestamp: Date.now() }, ...prev].slice(0, 20));
    
    return result;
  };

  const handleOperator = (nextOperator: Operator) => {
    const inputValue = parseFloat(display);

    if (prevValue === null) {
      setPrevValue(inputValue);
    } else if (operator) {
      const result = performCalculation(inputValue);
      setPrevValue(result);
      setDisplay(String(result));
    }

    setWaitingForOperand(true);
    setOperator(nextOperator);
  };

  const handleEqual = () => {
    const inputValue = parseFloat(display);

    if (operator && prevValue !== null) {
      const result = performCalculation(inputValue);
      setDisplay(String(result));
      setPrevValue(null);
      setOperator(null);
      setWaitingForOperand(false);
    }
  };

  // Scientific Functions
  const handleScientific = (func: string) => {
    const value = parseFloat(display);
    let result = value;

    switch (func) {
      case 'sin': result = Math.sin(value); break;
      case 'cos': result = Math.cos(value); break;
      case 'tan': result = Math.tan(value); break;
      case 'sqrt': result = Math.sqrt(value); break;
      case 'sq': result = Math.pow(value, 2); break;
      case 'cube': result = Math.pow(value, 3); break;
      case 'log': result = Math.log10(value); break;
      case 'ln': result = Math.log(value); break;
      case 'exp': result = Math.exp(value); break;
      case 'pi': result = Math.PI; break;
      case 'e': result = Math.E; break;
      case 'rand': result = Math.random(); break;
      case 'inv': result = 1 / value; break;
    }

    const formattedResult = String(Number(result.toFixed(8)));
    setDisplay(formattedResult);
    setHistory(prev => [{ calculation: `${func}(${value})`, result: formattedResult, timestamp: Date.now() }, ...prev].slice(0, 20));
  };

  // Swipe to delete
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStart.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStart.current === null) return;
    const touchEnd = e.changedTouches[0].clientX;
    const diff = touchStart.current - touchEnd;

    if (Math.abs(diff) > 50) { // Swipe threshold
      if (display.length > 1) {
        setDisplay(display.slice(0, -1));
      } else {
        setDisplay('0');
      }
    }
    touchStart.current = null;
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(display);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formattedDisplay = () => {
    if (display === 'NaN' || display === 'Infinity') return 'Error';
    const parts = display.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.join('.');
  };

  const Button = ({ 
    label, 
    onClick, 
    className = '', 
    variant = 'number',
    small = false
  }: { 
    label: string | React.ReactNode; 
    onClick: () => void; 
    className?: string;
    variant?: 'number' | 'operator' | 'utility' | 'zero' | 'sci';
    small?: boolean;
  }) => {
    const baseStyles = "flex items-center justify-center rounded-full font-medium transition-colors duration-100 active:opacity-70 select-none";
    const variants = {
      number: "bg-[#333333] text-white hover:bg-[#4d4d4d]",
      operator: `text-white hover:bg-[#ffb74d] ${operator === label && waitingForOperand ? 'bg-white text-[#ff9f0a]' : 'bg-[#ff9f0a]'}`,
      utility: "bg-[#a5a5a5] text-black hover:bg-[#d4d4d4]",
      zero: "bg-[#333333] text-white hover:bg-[#4d4d4d] col-span-2 !justify-start pl-8",
      sci: "bg-[#212121] text-white hover:bg-[#333333] text-sm"
    };

    const size = small ? "h-14 w-14 text-lg" : "h-20 w-20 text-3xl";

    return (
      <motion.button
        whileTap={{ scale: 0.92 }}
        onClick={onClick}
        className={`${baseStyles} ${variants[variant]} ${className} ${variant === 'zero' ? 'w-full h-20' : size}`}
      >
        {label}
      </motion.button>
    );
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4 font-sans selection:bg-[#ff9f0a]/30" id="app-container">
      <div className="w-full max-w-[400px] bg-black rounded-[50px] p-6 shadow-2xl border border-white/10 relative overflow-hidden" id="calculator-body">
        
        {/* Top Controls */}
        <div className="flex justify-between items-center mb-4 px-2" id="top-controls">
          <button 
            onClick={() => setShowHistory(true)}
            className="p-2 rounded-full bg-white/5 text-white/60 hover:text-white transition-colors"
            title="History"
          >
            <History size={20} />
          </button>
          <button 
            onClick={() => setIsScientific(!isScientific)}
            className={`p-2 rounded-full transition-colors ${isScientific ? 'bg-[#ff9f0a] text-white' : 'bg-white/5 text-white/60 hover:text-white'}`}
            title="Scientific Mode"
          >
            <FlaskConical size={20} />
          </button>
        </div>

        {/* Display Area */}
        <div 
          className="h-40 flex flex-col justify-end items-end pb-4 cursor-pointer group relative" 
          id="display-container"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onClick={copyToClipboard}
        >
          <div className="absolute top-0 right-0 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-2 text-white/40 text-xs">
            {copied ? <Check size={12} className="text-green-500" /> : <Copy size={12} />}
            {copied ? 'Copied' : 'Click to copy'}
          </div>
          
          <AnimatePresence mode="wait">
            <motion.div
              key={display}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`text-white font-light tracking-tight text-right break-all transition-all duration-200 ${display.length > 8 ? 'text-5xl' : 'text-7xl'}`}
              id="display-value"
            >
              {formattedDisplay()}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Scientific Panel */}
        <AnimatePresence>
          {isScientific && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="grid grid-cols-4 gap-2 mb-4 overflow-hidden"
              id="scientific-panel"
            >
              <Button label="sin" onClick={() => handleScientific('sin')} variant="sci" small />
              <Button label="cos" onClick={() => handleScientific('cos')} variant="sci" small />
              <Button label="tan" onClick={() => handleScientific('tan')} variant="sci" small />
              <Button label="xʸ" onClick={() => handleOperator('^')} variant="sci" small />
              
              <Button label="√" onClick={() => handleScientific('sqrt')} variant="sci" small />
              <Button label="x²" onClick={() => handleScientific('sq')} variant="sci" small />
              <Button label="ln" onClick={() => handleScientific('ln')} variant="sci" small />
              <Button label="log" onClick={() => handleScientific('log')} variant="sci" small />
              
              <Button label="π" onClick={() => handleScientific('pi')} variant="sci" small />
              <Button label="e" onClick={() => handleScientific('e')} variant="sci" small />
              <Button label="1/x" onClick={() => handleScientific('inv')} variant="sci" small />
              <Button label="Rand" onClick={() => handleScientific('rand')} variant="sci" small />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Standard Buttons Grid */}
        <div className="grid grid-cols-4 gap-3" id="buttons-grid">
          <Button label={display === '0' ? "AC" : "C"} onClick={handleClear} variant="utility" />
          <Button label="+/-" onClick={handleToggleSign} variant="utility" />
          <Button label="%" onClick={handlePercent} variant="utility" />
          <Button label="÷" onClick={() => handleOperator('÷')} variant="operator" />

          <Button label="7" onClick={() => handleDigit('7')} />
          <Button label="8" onClick={() => handleDigit('8')} />
          <Button label="9" onClick={() => handleDigit('9')} />
          <Button label="×" onClick={() => handleOperator('×')} variant="operator" />

          <Button label="4" onClick={() => handleDigit('4')} />
          <Button label="5" onClick={() => handleDigit('5')} />
          <Button label="6" onClick={() => handleDigit('6')} />
          <Button label="-" onClick={() => handleOperator('-')} variant="operator" />

          <Button label="1" onClick={() => handleDigit('1')} />
          <Button label="2" onClick={() => handleDigit('2')} />
          <Button label="3" onClick={() => handleDigit('3')} />
          <Button label="+" onClick={() => handleOperator('+')} variant="operator" />

          <Button label="0" onClick={() => handleDigit('0')} variant="zero" />
          <Button label="." onClick={handleDecimal} />
          <Button label="=" onClick={handleEqual} variant="operator" />
        </div>
        
        {/* Home Indicator */}
        <div className="mt-8 flex justify-center">
          <div className="w-32 h-1 bg-white/20 rounded-full" id="home-indicator"></div>
        </div>

        {/* History Drawer */}
        <AnimatePresence>
          {showHistory && (
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="absolute inset-0 bg-black z-50 flex flex-col p-6"
              id="history-drawer"
            >
              <div className="flex justify-between items-center mb-6">
                <button 
                  onClick={() => setShowHistory(false)}
                  className="flex items-center gap-2 text-[#ff9f0a] font-medium"
                >
                  <ChevronLeft size={24} />
                  Back
                </button>
                <h2 className="text-white text-xl font-semibold">History</h2>
                <button 
                  onClick={() => setHistory([])}
                  className="text-red-500 hover:text-red-400 transition-colors"
                  title="Clear History"
                >
                  <Trash2 size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
                {history.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-white/20">
                    <History size={48} className="mb-4" />
                    <p>No history yet</p>
                  </div>
                ) : (
                  history.map((item) => (
                    <motion.div 
                      key={item.timestamp}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white/5 rounded-2xl p-4 cursor-pointer hover:bg-white/10 transition-colors"
                      onClick={() => {
                        setDisplay(item.result);
                        setShowHistory(false);
                      }}
                    >
                      <div className="text-white/40 text-sm mb-1">{item.calculation}</div>
                      <div className="text-white text-2xl font-medium">{item.result}</div>
                    </motion.div>
                  ))
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }
      `}} />
    </div>
  );
}
