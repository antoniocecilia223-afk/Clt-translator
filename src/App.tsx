/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from 'react';
import { 
  Languages, 
  ArrowRightLeft, 
  Copy, 
  Check, 
  Volume2, 
  Trash2, 
  Loader2,
  Mic,
  MicOff,
  History,
  Star,
  Settings2,
  Search
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LANGUAGES } from './constants';
import { translateText } from './services/geminiService';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [sourceText, setSourceText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [fromLang, setFromLang] = useState('auto');
  const [toLang, setToLang] = useState('en');
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showLangSelector, setShowLangSelector] = useState<'from' | 'to' | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);
  const [history, setHistory] = useState<{
    id: string;
    sourceText: string;
    translatedText: string;
    fromLang: string;
    toLang: string;
    timestamp: number;
  }[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    const savedHistory = localStorage.getItem('clt_history');
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error('Failed to parse history', e);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('clt_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = fromLang === 'auto' ? 'pt-BR' : fromLang;

      rec.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }
        
        if (finalTranscript) {
          setSourceText(prev => prev + (prev ? ' ' : '') + finalTranscript);
        }
      };

      rec.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      setRecognition(rec);
    }
  }, [fromLang]);

  const toggleListening = () => {
    if (!recognition) {
      alert('Seu navegador não suporta reconhecimento de voz.');
      return;
    }

    if (isListening) {
      recognition.stop();
      setIsListening(false);
    } else {
      recognition.start();
      setIsListening(true);
    }
  };

  const handleTranslate = useCallback(async () => {
    if (!sourceText.trim()) {
      setTranslatedText('');
      return;
    }

    setIsLoading(true);
    try {
      const result = await translateText(sourceText, fromLang, toLang);
      setTranslatedText(result);
      
      // Add to history
      const newItem = {
        id: crypto.randomUUID(),
        sourceText,
        translatedText: result,
        fromLang,
        toLang,
        timestamp: Date.now(),
      };
      setHistory(prev => [newItem, ...prev.slice(0, 49)]); // Keep last 50
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  }, [sourceText, fromLang, toLang]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (sourceText) handleTranslate();
    }, 800);

    return () => clearTimeout(timer);
  }, [sourceText, fromLang, toLang, handleTranslate]);

  const swapLanguages = () => {
    if (fromLang === 'auto') return;
    setFromLang(toLang);
    setToLang(fromLang);
    setSourceText(translatedText);
    setTranslatedText(sourceText);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(translatedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const speak = (text: string, lang: string) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === 'auto' ? 'en-US' : lang;
    window.speechSynthesis.speak(utterance);
  };

  const filteredLanguages = LANGUAGES.filter(lang => 
    lang.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    lang.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#202124] font-sans selection:bg-blue-100">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-4 py-3 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-sm">
              <Languages size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-gray-900">CLT</h1>
              <p className="text-[10px] uppercase tracking-widest font-semibold text-blue-600 -mt-1">Dr. Tradução</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setShowHistory(true)}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500"
              title="Histórico"
            >
              <History size={20} />
            </button>
            <button className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500">
              <Star size={20} />
            </button>
            <button className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500">
              <Settings2 size={20} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 relative">
          
          {/* Source Language Section */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col min-h-[400px]">
            <div className="flex items-center border-b border-gray-100 px-4 py-2 bg-gray-50/50">
              <button 
                onClick={() => setShowLangSelector('from')}
                className="flex items-center gap-2 px-3 py-1.5 hover:bg-white rounded-lg transition-all text-sm font-medium text-gray-700"
              >
                {LANGUAGES.find(l => l.code === fromLang)?.name}
                <Search size={14} className="opacity-40" />
              </button>
              
              <div className="ml-auto flex items-center gap-1">
                <button 
                  onClick={() => setSourceText('')}
                  className="p-2 hover:bg-white rounded-lg transition-colors text-gray-400 hover:text-red-500"
                  title="Limpar"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>

            <textarea
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value)}
              placeholder="Digite ou cole o texto aqui..."
              className="flex-1 p-6 text-xl resize-none focus:outline-none placeholder:text-gray-300 leading-relaxed"
            />

            <div className="p-4 border-t border-gray-50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => speak(sourceText, fromLang)}
                  disabled={!sourceText}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-500 disabled:opacity-30"
                >
                  <Volume2 size={20} />
                </button>
                <button 
                  onClick={toggleListening}
                  className={cn(
                    "p-2 rounded-lg transition-all relative",
                    isListening ? "bg-red-50 text-red-600 animate-pulse" : "hover:bg-gray-100 text-gray-500"
                  )}
                  title={isListening ? "Parar de ouvir" : "Ditar texto"}
                >
                  {isListening ? <MicOff size={20} /> : <Mic size={20} />}
                  {isListening && (
                    <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-600 rounded-full" />
                  )}
                </button>
              </div>
              <span className="text-xs text-gray-400 font-medium">
                {sourceText.length} / 5000
              </span>
            </div>
          </div>

          {/* Swap Button (Desktop) */}
          <div className="hidden lg:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
            <button 
              onClick={swapLanguages}
              className="w-12 h-12 bg-white border border-gray-200 rounded-full shadow-lg flex items-center justify-center text-gray-600 hover:text-blue-600 hover:border-blue-200 transition-all active:scale-90"
            >
              <ArrowRightLeft size={20} />
            </button>
          </div>

          {/* Target Language Section */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col min-h-[400px]">
            <div className="flex items-center border-b border-gray-100 px-4 py-2 bg-gray-50/50">
              <button 
                onClick={() => setShowLangSelector('to')}
                className="flex items-center gap-2 px-3 py-1.5 hover:bg-white rounded-lg transition-all text-sm font-medium text-gray-700"
              >
                {LANGUAGES.find(l => l.code === toLang)?.name}
                <Search size={14} className="opacity-40" />
              </button>
            </div>

            <div className="flex-1 p-6 relative">
              {isLoading && (
                <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] flex items-center justify-center z-10">
                  <Loader2 className="animate-spin text-blue-600" size={32} />
                </div>
              )}
              <div className={cn(
                "text-xl leading-relaxed whitespace-pre-wrap min-h-full",
                !translatedText && "text-gray-300 italic"
              )}>
                {translatedText || "Tradução aparecerá aqui..."}
              </div>
            </div>

            <div className="p-4 border-t border-gray-50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => speak(translatedText, toLang)}
                  disabled={!translatedText}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-500 disabled:opacity-30"
                >
                  <Volume2 size={20} />
                </button>
                <button 
                  onClick={copyToClipboard}
                  disabled={!translatedText}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-500 disabled:opacity-30 relative"
                >
                  {copied ? <Check size={20} className="text-green-500" /> : <Copy size={20} />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Features Grid */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { icon: <Languages className="text-blue-600" />, title: "100+ Idiomas", desc: "Traduza instantaneamente entre mais de 100 idiomas globais." },
            { icon: <Volume2 className="text-emerald-600" />, title: "Voz Realista", desc: "Ouça a pronúncia correta com nossa tecnologia de síntese de voz." },
            { icon: <History className="text-orange-600" />, title: "Histórico Inteligente", desc: "Acesse suas traduções recentes e salve as mais importantes." }
          ].map((feature, i) => (
            <div key={i} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-gray-50 flex items-center justify-center mb-4">
                {feature.icon}
              </div>
              <h3 className="font-bold text-gray-900 mb-2">{feature.title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{feature.desc}</p>
            </div>
          ))}
        </div>
      </main>

      {/* Language Selector Modal */}
      <AnimatePresence>
        {showLangSelector && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowLangSelector(null)}
              className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[60]"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed inset-x-4 top-20 bottom-20 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-[600px] bg-white rounded-3xl shadow-2xl z-[70] flex flex-col overflow-hidden"
            >
              <div className="p-6 border-b border-gray-100">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold">Selecionar Idioma</h2>
                  <button 
                    onClick={() => setShowLangSelector(null)}
                    className="p-2 hover:bg-gray-100 rounded-full"
                  >
                    <Trash2 size={20} className="rotate-45" />
                  </button>
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input 
                    autoFocus
                    type="text"
                    placeholder="Pesquisar idiomas..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                  />
                </div>
              </div>
              
              <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 md:grid-cols-3 gap-2">
                {filteredLanguages.map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => {
                      if (showLangSelector === 'from') setFromLang(lang.code);
                      else setToLang(lang.code);
                      setShowLangSelector(null);
                      setSearchQuery('');
                    }}
                    className={cn(
                      "px-4 py-3 rounded-xl text-left text-sm transition-all",
                      (showLangSelector === 'from' ? fromLang === lang.code : toLang === lang.code)
                        ? "bg-blue-50 text-blue-600 font-bold"
                        : "hover:bg-gray-50 text-gray-600"
                    )}
                  >
                    {lang.name}
                  </button>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* History Modal */}
      <AnimatePresence>
        {showHistory && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowHistory(false)}
              className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[60]"
            />
            <motion.div 
              initial={{ opacity: 0, x: 400 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 400 }}
              className="fixed right-0 top-0 bottom-0 w-full md:w-[400px] bg-white shadow-2xl z-[70] flex flex-col"
            >
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <History size={24} className="text-blue-600" />
                  Histórico
                </h2>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => {
                      if (confirm('Limpar todo o histórico?')) setHistory([]);
                    }}
                    className="p-2 hover:bg-gray-100 rounded-full text-gray-400 hover:text-red-500 transition-colors"
                    title="Limpar tudo"
                  >
                    <Trash2 size={20} />
                  </button>
                  <button 
                    onClick={() => setShowHistory(false)}
                    className="p-2 hover:bg-gray-100 rounded-full"
                  >
                    <Trash2 size={20} className="rotate-45" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {history.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-gray-400 gap-4">
                    <History size={48} strokeWidth={1} />
                    <p className="text-sm font-medium">Nenhuma tradução recente</p>
                  </div>
                ) : (
                  history.map((item) => (
                    <div 
                      key={item.id}
                      className="p-4 rounded-2xl border border-gray-100 hover:border-blue-100 hover:bg-blue-50/30 transition-all cursor-pointer group relative"
                      onClick={() => {
                        setSourceText(item.sourceText);
                        setTranslatedText(item.translatedText);
                        setFromLang(item.fromLang);
                        setToLang(item.toLang);
                        setShowHistory(false);
                      }}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                          <span>{LANGUAGES.find(l => l.code === item.fromLang)?.name}</span>
                          <ArrowRightLeft size={10} />
                          <span>{LANGUAGES.find(l => l.code === item.toLang)?.name}</span>
                        </div>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            setHistory(prev => prev.filter(h => h.id !== item.id));
                          }}
                          className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-50 rounded text-red-400 transition-all"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <p className="text-sm font-medium text-gray-900 line-clamp-2 mb-1">{item.sourceText}</p>
                      <p className="text-sm text-gray-500 line-clamp-2">{item.translatedText}</p>
                      <div className="mt-2 text-[10px] text-gray-300">
                        {new Date(item.timestamp).toLocaleString()}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <footer className="max-w-7xl mx-auto px-4 py-12 border-t border-gray-100 mt-12">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2 opacity-50">
            <Languages size={20} />
            <span className="text-sm font-medium">CLT - Dr. Tradução © 2026</span>
          </div>
          <div className="flex items-center gap-8 text-sm font-medium text-gray-400">
            <a href="#" className="hover:text-blue-600 transition-colors">Privacidade</a>
            <a href="#" className="hover:text-blue-600 transition-colors">Termos</a>
            <a href="#" className="hover:text-blue-600 transition-colors">Ajuda</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
