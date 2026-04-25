import React, { useState, useEffect, useCallback } from 'react';
import { Car, Clock, Coffee, Share2, RefreshCw, CloudRain, TrendingUp, MapPin, MessageSquare, X, Send } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useJsApiLoader } from '@react-google-maps/api';
import { GoogleGenerativeAI } from "@google/generative-ai";

function cn(...inputs) {
  return twMerge(clsx(inputs));
}

const LOCATIONS = [
  { id: 'current', label: '📍 Current Location', lat: null, lng: null },
  { id: 'caloocan', label: 'Caloocan', lat: 14.6507, lng: 120.9753 },
  { id: 'laspinas', label: 'Las Piñas', lat: 14.4445, lng: 120.9939 },
  { id: 'makati', label: 'Makati', lat: 14.5547, lng: 121.0244 },
  { id: 'malabon', label: 'Malabon', lat: 14.6681, lng: 120.9658 },
  { id: 'mandaluyong', label: 'Mandaluyong', lat: 14.5794, lng: 121.0359 },
  { id: 'manila', label: 'Manila', lat: 14.5995, lng: 120.9842 },
  { id: 'marikina', label: 'Marikina', lat: 14.6507, lng: 121.1029 },
  { id: 'muntinlupa', label: 'Muntinlupa', lat: 14.4081, lng: 121.0415 },
  { id: 'navotas', label: 'Navotas', lat: 14.6732, lng: 120.9436 },
  { id: 'paranaque', label: 'Parañaque', lat: 14.4793, lng: 121.0198 },
  { id: 'pasay', label: 'Pasay', lat: 14.5378, lng: 121.0014 },
  { id: 'pasig', label: 'Pasig', lat: 14.5764, lng: 121.0851 },
  { id: 'pateros', label: 'Pateros', lat: 14.5454, lng: 121.0687 },
  { id: 'qc', label: 'Quezon City', lat: 14.6760, lng: 121.0437 },
  { id: 'sanjuan', label: 'San Juan', lat: 14.6019, lng: 121.0355 },
  { id: 'taguig', label: 'Taguig', lat: 14.5204, lng: 121.0536 },
  { id: 'valenzuela', label: 'Valenzuela', lat: 14.7011, lng: 120.9830 },
];

const formatTimeStr = (totalMinutes) => {
  if (totalMinutes < 60) return `${totalMinutes} mins`;
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return m > 0 ? `${h} hr ${m} mins` : `${h} hr`;
};

const formatTimeParts = (totalMinutes) => {
  if (totalMinutes < 60) return { main: totalMinutes, sub: 'min' };
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return { main: m > 0 ? `${h}h ${m}` : `${h}h`, sub: m > 0 ? 'm' : '' };
};

export default function App() {
  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "",
  });

  const [pointA, setPointA] = useState('current');
  const [pointB, setPointB] = useState('makati');
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);

  // Chatbot State
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Hi! I'm your Biyahe-Check AI. Ask me anything about your route!" }
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const getGenAI = () => new GoogleGenerativeAI(import.meta.env.VITE_GEMINI_API_KEY || "dummy");

  const handleSendMessage = async (e) => {
    e?.preventDefault();
    if (!inputText.trim() || isTyping) return;
    
    const userMsg = { role: 'user', content: inputText };
    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);

    try {
      const model = getGenAI().getGenerativeModel({ model: "gemini-2.5-pro" }); 
      const prompt = `You are a helpful travel assistant for a Manila Traffic app named Biyahe-Check. Keep answers concise.
Current Route: ${LOCATIONS.find(l=>l.id===pointA)?.label} to ${LOCATIONS.find(l=>l.id===pointB)?.label}
Current Travel Time: ${formatTimeStr(stats.timeNow)}. Time if they wait 1 hour: ${formatTimeStr(stats.timeIn1Hour)}.
Distance: ${stats.distanceText}. Recommendation: ${stats.decision}.
User says: ${inputText}`;

      const result = await model.generateContent(prompt);
      const text = result.response.text();
      setMessages(prev => [...prev, { role: 'assistant', content: text }]);
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { role: 'assistant', content: `API Error: ${err.message}` }]);
    }
    setIsTyping(false);
  };
  
  const [stats, setStats] = useState({
    timeNow: 45,
    timeIn1Hour: 45,
    timeSaved: 0,
    distanceText: '0 km',
    decision: 'GO'
  });

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const fetchTrafficData = useCallback(async () => {
    if (!isLoaded || !window.google) return;
    setIsCalculating(true);
    
    try {
      let origin = LOCATIONS.find(l => l.id === pointA);
      let destination = LOCATIONS.find(l => l.id === pointB);
      
      let originPos = { lat: origin.lat, lng: origin.lng };
      let destPos = { lat: destination.lat, lng: destination.lng };

      // Helper to get current position
      const getCurrentPosition = () => new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject);
      });

      if (pointA === 'current') {
        try {
          const pos = await getCurrentPosition();
          originPos = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        } catch (e) {
          console.warn("Could not get location, using Manila", e);
          originPos = { lat: 14.5995, lng: 120.9842 }; 
        }
      }
      
      if (pointB === 'current') {
        try {
          const pos = await getCurrentPosition();
          destPos = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        } catch (e) {
          console.warn("Could not get location, using Manila", e);
          destPos = { lat: 14.5995, lng: 120.9842 }; 
        }
      }

      if (originPos.lat === destPos.lat && originPos.lng === destPos.lng) {
        setStats({ timeNow: 5, timeIn1Hour: 5, timeSaved: 0, decision: 'GO' });
        setIsCalculating(false);
        return;
      }

      const directionsService = new window.google.maps.DirectionsService();

      const nowRequest = {
        origin: originPos,
        destination: destPos,
        travelMode: 'DRIVING',
        drivingOptions: {
          departureTime: new Date(Date.now()),
          trafficModel: 'bestguess'
        }
      };

      const laterRequest = {
        origin: originPos,
        destination: destPos,
        travelMode: 'DRIVING',
        drivingOptions: {
          departureTime: new Date(Date.now() + 3600000), // 1 hour from now
          trafficModel: 'bestguess'
        }
      };

      const [resNow, resLater] = await Promise.all([
        directionsService.route(nowRequest),
        directionsService.route(laterRequest)
      ]);

      const getDuration = (res) => {
        const leg = res.routes[0]?.legs[0];
        if (!leg) return 40;
        return Math.round((leg.duration_in_traffic?.value || leg.duration?.value) / 60);
      };

      let timeNow = getDuration(resNow);
      let timeLater = getDuration(resLater);
      
      // Fallback heuristic if API doesn't return traffic variations (e.g. without billing enabled)
      if (timeNow === timeLater) {
         const hours = new Date().getHours();
         const isPeak = (hours >= 6 && hours <= 9) || (hours >= 17 && hours <= 20);
         const isPeakLater = ((hours + 1) >= 6 && (hours + 1) <= 9) || ((hours + 1) >= 17 && (hours + 1) <= 20);
         
         if (isPeak && !isPeakLater) timeLater = Math.round(timeNow * 0.6);
         else if (!isPeak && isPeakLater) timeLater = Math.round(timeNow * 1.6);
      }

      const distanceMeters = resNow.routes[0]?.legs[0]?.distance?.value || 0;
      let distanceText = "0 m";
      if (distanceMeters < 1000) {
        distanceText = `${distanceMeters} m`;
      } else {
        distanceText = `${(distanceMeters / 1000).toFixed(1)} km`;
      }

      const timeSaved = Math.max(0, timeNow - timeLater);

      setStats({
        timeNow,
        timeIn1Hour: timeLater,
        timeSaved,
        distanceText,
        decision: timeSaved > 30 ? 'STAY' : 'GO'
      });

    } catch (err) {
      console.error("Failed to fetch directions", err);
      setStats({
        timeNow: 40,
        timeIn1Hour: 40,
        timeSaved: 0,
        distanceText: '0 km',
        decision: 'GO'
      });
    }
    
    setIsCalculating(false);
  }, [isLoaded, pointA, pointB]);

  useEffect(() => {
    fetchTrafficData();
  }, [fetchTrafficData]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    setCurrentTime(new Date());
    await fetchTrafficData();
    setIsRefreshing(false);
  };

  const isStay = stats.decision === "STAY";
  const maxTime = Math.max(stats.timeNow, stats.timeIn1Hour) * 1.2 || 1;
  const nowHeight = (stats.timeNow / maxTime) * 100;
  const laterHeight = (stats.timeIn1Hour / maxTime) * 100;

  return (
    <div className="min-h-screen bg-background text-slate-100 font-sans selection:bg-primary/30 flex justify-center">
      <div className="w-full max-w-md bg-[#0b1120] min-h-screen shadow-2xl relative overflow-hidden flex flex-col">
        {/* Background Gradients */}
        <div className="absolute top-[-10%] left-[-20%] w-96 h-96 bg-primary/20 rounded-full blur-[100px] pointer-events-none" />
        <div className={cn("absolute bottom-[-10%] right-[-20%] w-96 h-96 rounded-full blur-[100px] pointer-events-none transition-colors duration-700", isStay ? "bg-danger/20" : "bg-success/20")} />

        {/* Header Section */}
        <header className="px-6 pt-12 pb-6 flex justify-between items-center relative z-10">
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-slate-100 to-slate-400 bg-clip-text text-transparent">Biyahe-Check</h1>
            <p className="text-slate-400 text-sm font-medium mt-1">Manila Traffic Optimizer</p>
          </div>
          <button 
            onClick={handleRefresh}
            disabled={isRefreshing || isCalculating}
            className="p-3 rounded-full bg-surface/50 hover:bg-surface border border-white/5 transition-all active:scale-95 disabled:opacity-50"
            aria-label="Refresh Data"
          >
            <RefreshCw className={cn("w-5 h-5 text-primary", (isRefreshing || isCalculating) && "animate-spin")} />
          </button>
        </header>

        <main className="flex-1 px-6 pb-28 space-y-8 relative z-10 overflow-y-auto">
          
          {loadError && (
            <div className="p-4 bg-danger/10 border border-danger/20 text-danger rounded-xl text-sm font-medium text-center">
              Failed to load Google Maps API. Please check your VITE_GOOGLE_MAPS_API_KEY.
            </div>
          )}
          {!import.meta.env.VITE_GOOGLE_MAPS_API_KEY && (
            <div className="p-4 bg-warning/10 border border-warning/20 text-warning rounded-xl text-sm font-medium text-center">
              ⚠️ Missing VITE_GOOGLE_MAPS_API_KEY in .env file.
            </div>
          )}

          {/* Status Vibe Card */}
          <div className={cn(
            "rounded-3xl p-8 text-center relative overflow-hidden transition-all duration-500 border border-white/10 shadow-2xl group",
            isStay ? "bg-gradient-to-br from-amber-500/20 to-danger/30" : "bg-gradient-to-br from-success/20 to-emerald-500/30"
          )}>
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjgiPgo8cmVjdCB3aWR0aD0iOCIgaGVpZ2h0PSI4IiBmaWxsPSIjZmZmIiBmaWxsLW9wYWNpdHk9IjAuMDUiLz4KPHBhdGggZD0iTTAgMEw4IDhaTTAgOEw4IDBaIiBzdHJva2U9IiNmZmYiIHN0cm9rZS1vcGFjaXR5PSIwLjA1IiBzdHJva2Utd2lkdGg9IjEiLz4KPC9zdmc+')] opacity-20 mix-blend-overlay"></div>
            
            <div className="relative z-10">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-white/10 backdrop-blur-md mb-4 shadow-inner">
                {isCalculating ? (
                  <RefreshCw className="w-8 h-8 text-white/80 animate-spin" />
                ) : isStay ? (
                  <Coffee className="w-8 h-8 text-amber-400" />
                ) : (
                  <Car className="w-8 h-8 text-emerald-400" />
                )}
              </div>
              <h2 className={cn(
                "text-4xl font-black tracking-tight mb-2 drop-shadow-md",
                isCalculating ? "text-slate-300" : isStay ? "text-amber-400" : "text-emerald-400"
              )}>
                {isCalculating ? "CALCULATING..." : isStay ? "STAY & CHILL" : "LEAVE NOW"}
              </h2>
              <p className="text-slate-300 font-medium text-lg">
                {isCalculating 
                  ? "Checking live traffic data..."
                  : isStay 
                  ? `You'll save ${formatTimeStr(stats.timeSaved)} by waiting an hour.` 
                  : "Traffic is as good as it gets. Hit the road!"}
              </p>
            </div>
          </div>

          {/* Route Selector */}
          <div className="glass-panel p-5 space-y-2 relative">
            {/* Vertical connection line */}
            <div className="absolute left-[39px] top-12 bottom-12 w-0.5 border-l-2 border-dashed border-white/10"></div>
            
            <div className="flex items-center gap-4 relative z-10">
              <div className="p-2.5 bg-blue-500/20 rounded-full text-blue-400 ring-4 ring-[#0b1120]">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <label className="text-[10px] font-bold text-blue-400 uppercase tracking-wider mb-1 block">Point A (Origin)</label>
                <select 
                  value={pointA} 
                  onChange={(e) => setPointA(e.target.value)}
                  className="w-full bg-surface border border-white/5 rounded-xl p-3 text-slate-200 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all appearance-none cursor-pointer"
                  style={{ backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`, backgroundPosition: `right 0.5rem center`, backgroundRepeat: `no-repeat`, backgroundSize: `1.5em 1.5em` }}
                >
                  {LOCATIONS.map(loc => (
                    <option key={loc.id} value={loc.id}>{loc.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-4 relative z-10 pt-2">
              <div className="p-2.5 bg-danger/20 rounded-full text-danger ring-4 ring-[#0b1120]">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <label className="text-[10px] font-bold text-danger uppercase tracking-wider mb-1 block">Point B (Destination)</label>
                <select 
                  value={pointB} 
                  onChange={(e) => setPointB(e.target.value)}
                  className="w-full bg-surface border border-white/5 rounded-xl p-3 text-slate-200 text-sm focus:outline-none focus:border-danger focus:ring-1 focus:ring-danger transition-all appearance-none cursor-pointer"
                  style={{ backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`, backgroundPosition: `right 0.5rem center`, backgroundRepeat: `no-repeat`, backgroundSize: `1.5em 1.5em` }}
                >
                  {LOCATIONS.map(loc => (
                    <option key={loc.id} value={loc.id}>{loc.label}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Cost of Traffic Visual */}
          <div className="glass-panel p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4" /> Cost of Traffic
              </h3>
              <span className="text-xs font-bold text-slate-300 bg-white/5 px-2.5 py-1 rounded-full border border-white/10 flex items-center gap-1.5">
                <MapPin className="w-3 h-3 text-primary" /> {stats.distanceText}
              </span>
            </div>
            
            <div className="flex items-end justify-center gap-8 h-32 mt-2">
              {/* Bar 1: Now */}
              <div className="flex flex-col items-center gap-2 w-16">
                <div className="text-xl font-bold text-slate-200 whitespace-nowrap">
                  {formatTimeParts(stats.timeNow).main}<span className="text-xs text-slate-500 font-normal ml-0.5">{formatTimeParts(stats.timeNow).sub}</span>
                </div>
                <div className="w-full bg-surface rounded-t-lg relative overflow-hidden h-full flex items-end justify-center">
                  <div 
                    className={cn("w-full rounded-t-lg transition-all duration-700 ease-out relative", 
                      isCalculating ? "bg-surface" : "bg-gradient-to-t from-danger/80 to-amber-400/80")}
                    style={{ height: `${isCalculating ? 0 : nowHeight}%` }}
                  >
                    <div className="absolute inset-0 bg-white/10 opacity-0 hover:opacity-100 transition-opacity"></div>
                  </div>
                </div>
                <span className="text-xs font-medium text-slate-400 whitespace-nowrap">Leave Now</span>
              </div>

              {/* Bar 2: In 1 Hour */}
              <div className="flex flex-col items-center gap-2 w-16">
                <div className="text-xl font-bold text-slate-200 whitespace-nowrap">
                  {formatTimeParts(stats.timeIn1Hour).main}<span className="text-xs text-slate-500 font-normal ml-0.5">{formatTimeParts(stats.timeIn1Hour).sub}</span>
                </div>
                <div className="w-full bg-surface rounded-t-lg relative overflow-hidden h-full flex items-end justify-center">
                  <div 
                    className={cn("w-full rounded-t-lg transition-all duration-700 ease-out relative", 
                      isCalculating ? "bg-surface" : "bg-gradient-to-t from-emerald-500/80 to-teal-400/80")}
                    style={{ height: `${isCalculating ? 0 : laterHeight}%` }}
                  >
                    <div className="absolute inset-0 bg-white/10 opacity-0 hover:opacity-100 transition-opacity"></div>
                  </div>
                </div>
                <span className="text-xs font-medium text-slate-400 whitespace-nowrap">In 1 Hour</span>
              </div>
            </div>
          </div>

          {/* Live Stats */}
          <div className="grid grid-cols-2 gap-4">
             <div className="glass-panel p-4 flex items-center gap-4">
                <div className="p-3 bg-blue-500/20 rounded-full text-blue-400">
                  <CloudRain className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-slate-400 font-semibold uppercase">Weather</p>
                  <p className="text-sm font-bold text-slate-200">Clear</p>
                </div>
             </div>
             <div className="glass-panel p-4 flex items-center gap-4">
                <div className="p-3 bg-danger/20 rounded-full text-danger">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-slate-400 font-semibold uppercase">Gas Price</p>
                  <p className="text-sm font-bold text-slate-200">Surging</p>
                </div>
             </div>
          </div>

        </main>

        {/* Chat Widget Panel */}
        <div className={cn(
          "absolute bottom-0 left-0 right-0 bg-surface/95 backdrop-blur-xl border-t border-white/10 rounded-t-3xl transition-all duration-500 z-50 flex flex-col shadow-[0_-10px_40px_rgba(0,0,0,0.5)]",
          isChatOpen ? "h-[85%]" : "translate-y-full h-[85%]"
        )}>
          <div className="flex items-center justify-between p-5 border-b border-white/10">
            <h3 className="font-bold text-slate-100 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
              Biyahe Assistant
            </h3>
            <button onClick={() => setIsChatOpen(false)} className="p-2 bg-white/5 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((msg, i) => (
              <div key={i} className={cn("flex", msg.role === 'user' ? "justify-end" : "justify-start")}>
                <div className={cn(
                  "max-w-[85%] p-3.5 rounded-2xl text-sm leading-relaxed",
                  msg.role === 'user' 
                    ? "bg-primary text-white rounded-br-sm" 
                    : "bg-white/10 text-slate-200 rounded-bl-sm border border-white/5"
                )}>
                  {msg.content}
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-white/10 p-4 rounded-2xl rounded-bl-sm border border-white/5 flex gap-1">
                  <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></div>
                  <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                  <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSendMessage} className="p-4 border-t border-white/10 bg-[#0b1120] rounded-t-2xl shadow-[0_-10px_20px_rgba(0,0,0,0.2)] z-10 relative">
            <div className="flex gap-2">
              <input 
                type="text" 
                value={inputText}
                onChange={e => setInputText(e.target.value)}
                placeholder="Ask about traffic, weather, tips..."
                className="flex-1 bg-surface border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-primary"
              />
              <button 
                type="submit"
                disabled={!inputText.trim() || isTyping}
                className="bg-primary text-white p-3 rounded-xl disabled:opacity-50 hover:bg-primary/90 transition-colors"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </form>
        </div>

        {/* Floating Actions Wrapper */}
        <div className="absolute bottom-6 left-0 right-0 px-6 z-20">
          <button 
            onClick={() => setIsChatOpen(true)}
            className="w-full py-4 rounded-2xl bg-primary hover:bg-primary/90 text-white font-bold text-lg shadow-[0_0_40px_-10px_rgba(59,130,246,0.6)] flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
          >
            <MessageSquare className="w-5 h-5" />
            Chat with AI Assistant
          </button>
        </div>
      </div>
    </div>
  );
}
