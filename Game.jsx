import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Sparkles, Zap, Shield, Move, MousePointer2 } from 'lucide-react';

const App = () => {
  const canvasRef = useRef(null);
  const requestRef = useRef(null);
  const [hero, setHero] = useState('mega'); // 'mega' or 'turbo'
  const [isMouseDown, setIsMouseDown] = useState(false);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  
  // Mouse state for physics
  const mouse = useRef({ x: 0, y: 0, vx: 0, vy: 0, lastX: 0, lastY: 0 });
  
  // Particles container
  const particles = useRef([]);
  const backgroundStars = useRef([]);

  // Initialize
  useEffect(() => {
    const handleResize = () => {
      setDimensions({
        width: window.innerWidth,
        height: window.innerHeight
      });
      // Re-init stars on resize
      initStars(window.innerWidth, window.innerHeight);
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Initialize Background Stars
  const initStars = (w, h) => {
    backgroundStars.current = [];
    const starCount = 150;
    for (let i = 0; i < starCount; i++) {
      backgroundStars.current.push({
        x: Math.random() * w,
        y: Math.random() * h,
        size: Math.random() * 2,
        alpha: Math.random(),
        blinkSpeed: 0.005 + Math.random() * 0.02
      });
    }
  };

  // Initialize Particles based on Hero
  const initParticles = useCallback((mode) => {
    particles.current = [];
    const { width, height } = dimensions;
    if (width === 0) return;

    if (mode === 'mega') {
      // Create heavy ancient stones/runes
      const count = 40;
      for (let i = 0; i < count; i++) {
        particles.current.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.5,
          vy: (Math.random() - 0.5) * 0.5,
          size: 10 + Math.random() * 20,
          rotation: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.02,
          type: 'rock',
          rune: Math.random() > 0.5 ? '⚡' : '✦'
        });
      }
    } else {
      // Turbo mode particles are generated dynamically on movement,
      // but we add some ambient static charge
      const count = 20;
      for (let i = 0; i < count; i++) {
        particles.current.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 10,
          vy: (Math.random() - 0.5) * 10,
          life: 1.0,
          type: 'spark'
        });
      }
    }
  }, [dimensions]);

  useEffect(() => {
    initParticles(hero);
  }, [hero, initParticles]);

  // Animation Loop
  const animate = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { width, height } = dimensions;

    // Clear canvas with trail effect
    ctx.fillStyle = hero === 'mega' 
      ? 'rgba(10, 5, 20, 0.2)'  // Deep Purple/Black trail
      : 'rgba(5, 15, 30, 0.3)'; // Deep Blue/Black trail
    ctx.fillRect(0, 0, width, height);

    // Draw Background Stars
    backgroundStars.current.forEach(star => {
      star.alpha += star.blinkSpeed;
      if (star.alpha > 1 || star.alpha < 0.2) star.blinkSpeed *= -1;
      
      ctx.fillStyle = `rgba(255, 255, 255, ${star.alpha})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fill();
    });

    // Update Mouse Velocity
    mouse.current.vx = mouse.current.x - mouse.current.lastX;
    mouse.current.vy = mouse.current.y - mouse.current.lastY;
    mouse.current.lastX = mouse.current.x;
    mouse.current.lastY = mouse.current.y;

    // TURBO MODE: Generate sparks on movement
    if (hero === 'turbo') {
      const speed = Math.sqrt(mouse.current.vx**2 + mouse.current.vy**2);
      if (speed > 2) {
        // Create lightning trail
        for(let i=0; i < Math.min(speed, 5); i++) {
          particles.current.push({
            x: mouse.current.x + (Math.random() - 0.5) * 20,
            y: mouse.current.y + (Math.random() - 0.5) * 20,
            vx: -mouse.current.vx * 0.5 + (Math.random() - 0.5) * 5,
            vy: -mouse.current.vy * 0.5 + (Math.random() - 0.5) * 5,
            life: 1.0,
            size: Math.random() * 3,
            type: 'spark',
            color: Math.random() > 0.5 ? '#00ffff' : '#ffffff'
          });
        }
      }
    }

    // Process Particles
    particles.current.forEach((p, index) => {
      if (p.type === 'rock') {
        // MEGA PHYSICS: Gravity Well
        const dx = mouse.current.x - p.x;
        const dy = mouse.current.y - p.y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        
        if (isMouseDown) {
          // Repulse (Blast)
          const force = 500 / (dist + 1);
          p.vx -= (dx / dist) * force * 0.2;
          p.vy -= (dy / dist) * force * 0.2;
        } else {
          // Attract (Orbit)
          if (dist < 400) {
            const force = 2;
            p.vx += (dx / dist) * force * 0.05;
            p.vy += (dy / dist) * force * 0.05;
          }
        }

        // Friction
        p.vx *= 0.95;
        p.vy *= 0.95;
        
        // Update Pos
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.rotSpeed;

        // Bounce off walls
        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;

        // Draw Rock
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        
        // Glow
        ctx.shadowBlur = 15;
        ctx.shadowColor = 'rgba(147, 51, 234, 0.5)'; // Purple glow
        
        // Shape
        ctx.strokeStyle = '#a78bfa';
        ctx.lineWidth = 2;
        ctx.fillStyle = 'rgba(30, 20, 40, 0.8)';
        ctx.beginPath();
        const s = p.size;
        ctx.moveTo(-s, -s);
        ctx.lineTo(s, -s);
        ctx.lineTo(s*0.8, s);
        ctx.lineTo(-s*0.8, s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Rune text
        ctx.fillStyle = '#fbbf24'; // Bronze/Gold
        ctx.font = `${Math.floor(s)}px monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.rune, 0, 0);
        
        ctx.restore();
      } 
      else if (p.type === 'spark') {
        // TURBO PHYSICS: Decay
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.05;
        p.size *= 0.95;

        if (p.life <= 0) {
          particles.current.splice(index, 1);
          return;
        }

        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#00ffff';
        ctx.fillStyle = p.color || '#00ffff';
        
        // Draw lightning bolt shape roughly
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.vx * 2, p.y + p.vy * 2);
        ctx.lineWidth = p.size;
        ctx.strokeStyle = p.color || '#00ffff';
        ctx.stroke();
        
        ctx.restore();
      }
    });

    requestRef.current = requestAnimationFrame(animate);
  }, [dimensions, hero, isMouseDown]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current);
  }, [animate]);

  // Mouse Handlers
  const handleMouseMove = (e) => {
    mouse.current.x = e.clientX;
    mouse.current.y = e.clientY;
  };

  const handleTouchMove = (e) => {
    mouse.current.x = e.touches[0].clientX;
    mouse.current.y = e.touches[0].clientY;
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-black font-sans select-none">
      {/* Canvas Layer */}
      <canvas
        ref={canvasRef}
        width={dimensions.width}
        height={dimensions.height}
        onMouseMove={handleMouseMove}
        onMouseDown={() => setIsMouseDown(true)}
        onMouseUp={() => setIsMouseDown(false)}
        onTouchMove={handleTouchMove}
        onTouchStart={() => setIsMouseDown(true)}
        onTouchEnd={() => setIsMouseDown(false)}
        className="absolute top-0 left-0 z-0 cursor-crosshair"
      />

      {/* UI Overlay */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-10 flex flex-col justify-between p-6">
        
        {/* Header / Logo Area */}
        <div className="flex flex-col items-center pt-4 animate-fade-in-down">
            <div className={`relative transition-all duration-500 ${hero === 'mega' ? 'scale-100' : 'scale-90'}`}>
                {/* The E Logo (CSS constructed) */}
                <div className="relative w-24 h-24 md:w-32 md:h-32">
                    <div className={`absolute inset-0 border-8 ${hero === 'mega' ? 'border-purple-500 shadow-[0_0_30px_rgba(168,85,247,0.6)]' : 'border-cyan-400 shadow-[0_0_30px_rgba(34,211,238,0.6)]'} transform skew-x-12 rounded-sm bg-opacity-20 bg-black backdrop-blur-sm flex items-center justify-center`}>
                         <div className={`text-6xl md:text-8xl font-black ${hero === 'mega' ? 'text-transparent bg-clip-text bg-gradient-to-br from-purple-300 to-blue-600' : 'text-transparent bg-clip-text bg-gradient-to-br from-white to-cyan-400'}`}>
                             E
                         </div>
                         {/* Cracks */}
                         <div className="absolute w-full h-[2px] bg-white opacity-40 top-1/3 rotate-12"></div>
                         <div className="absolute w-full h-[2px] bg-white opacity-40 bottom-1/3 -rotate-12"></div>
                    </div>
                </div>
                <div className="text-center mt-2">
                    <h1 className="text-2xl md:text-4xl font-bold tracking-[0.2em] text-yellow-500 uppercase drop-shadow-lg" style={{ fontFamily: 'serif' }}>
                        Generation
                    </h1>
                </div>
            </div>
        </div>

        {/* Interactive Prompt */}
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none opacity-60">
             {hero === 'mega' && (
                 <div className="flex flex-col items-center text-purple-200">
                     <Move className="w-12 h-12 mb-2 animate-pulse" />
                     <p className="text-lg uppercase tracking-widest">Move to Attract. Click to Blast.</p>
                 </div>
             )}
             {hero === 'turbo' && (
                 <div className="flex flex-col items-center text-cyan-200">
                     <MousePointer2 className="w-12 h-12 mb-2 animate-bounce" />
                     <p className="text-lg uppercase tracking-widest">Move Fast to Generate Power.</p>
                 </div>
             )}
        </div>

        {/* Controls Footer */}
        <div className="flex flex-col md:flex-row items-center justify-center gap-8 pb-8 pointer-events-auto">
            
            {/* Mega Button */}
            <button 
                onClick={() => setHero('mega')}
                className={`group relative px-8 py-4 rounded-xl transition-all duration-300 overflow-hidden ${hero === 'mega' ? 'scale-110 ring-2 ring-purple-500' : 'opacity-60 hover:opacity-100'}`}
            >
                <div className="absolute inset-0 bg-gradient-to-br from-blue-900 to-purple-900 opacity-90 group-hover:opacity-100"></div>
                <div className="relative flex items-center gap-3">
                    <Shield className={`w-6 h-6 ${hero === 'mega' ? 'text-purple-300' : 'text-gray-400'}`} />
                    <div className="text-left">
                        <p className="text-xs text-purple-300 font-bold tracking-wider">GUARDIAN</p>
                        <p className="text-xl font-black text-white">MEGA</p>
                    </div>
                </div>
                {/* Quote */}
                {hero === 'mega' && (
                    <div className="absolute -top-16 left-1/2 transform -translate-x-1/2 w-64 text-center">
                        <p className="text-purple-300 text-sm italic bg-black/50 backdrop-blur-md p-2 rounded-lg border border-purple-500/30">
                            "Strength is not given. It awakens."
                        </p>
                    </div>
                )}
            </button>

            {/* Turbo Button */}
            <button 
                onClick={() => setHero('turbo')}
                className={`group relative px-8 py-4 rounded-xl transition-all duration-300 overflow-hidden ${hero === 'turbo' ? 'scale-110 ring-2 ring-cyan-400' : 'opacity-60 hover:opacity-100'}`}
            >
                <div className="absolute inset-0 bg-gradient-to-br from-gray-800 to-cyan-900 opacity-90 group-hover:opacity-100"></div>
                <div className="relative flex items-center gap-3">
                    <Zap className={`w-6 h-6 ${hero === 'turbo' ? 'text-cyan-300' : 'text-gray-400'}`} />
                    <div className="text-left">
                        <p className="text-xs text-cyan-300 font-bold tracking-wider">SPEEDSTER</p>
                        <p className="text-xl font-black text-white">TURBO</p>
                    </div>
                </div>
                {/* Quote */}
                {hero === 'turbo' && (
                    <div className="absolute -top-16 left-1/2 transform -translate-x-1/2 w-64 text-center">
                        <p className="text-cyan-300 text-sm italic bg-black/50 backdrop-blur-md p-2 rounded-lg border border-cyan-500/30">
                            "Faster than fear. Quicker than fate."
                        </p>
                    </div>
                )}
            </button>

        </div>
      </div>
      
      {/* Overlay FX Layer for Vignette/Scanlines */}
      <div className="absolute inset-0 pointer-events-none z-20 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.6)_100%)]"></div>
      <div className="absolute inset-0 pointer-events-none z-20 bg-[linear-gradient(rgba(18,16,20,0)_50%,rgba(0,0,0,0.1)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_4px,3px_100%]"></div>

      <style>{`
        @keyframes fade-in-down {
          0% { opacity: 0; transform: translateY(-20px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in-down {
          animation: fade-in-down 1s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default App;