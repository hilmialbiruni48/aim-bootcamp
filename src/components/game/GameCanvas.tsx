import { useRef, useEffect, useCallback, useState } from 'react';
import { Target } from '@/types/game';

interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface HitMarker {
  id: string;
  x: number;
  y: number;
  startTime: number;
}

interface GameCanvasProps {
  targets: Target[];
  targetRadius: number;
  onHit: (id: string) => void;
  onMiss: () => void;
  gameState: 'idle' | 'playing' | 'finished';
}

interface CrosshairProps {
  offsetTop: number;
}

export const GameCanvas = ({ targets, targetRadius, onHit, onMiss, gameState }: GameCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number>();
  const particlesRef = useRef<Particle[]>([]);
  const hitMarkersRef = useRef<HitMarker[]>([]);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  
  // Colors from design system
  const colors = {
    primary: '#22d3ee', // cyan
    primaryGlow: 'rgba(34, 211, 238, 0.3)',
    destructive: '#f43f5e', // rose
    background: '#0f172a',
    muted: 'rgba(34, 211, 238, 0.1)',
  };

  // Update dimensions on resize - account for HUD offset (pt-16 = 64px)
  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        // Canvas starts below HUD, so height is window height minus HUD
        setDimensions({ 
          width: rect.width, 
          height: window.innerHeight - 64 // Account for pt-16 HUD offset
        });
      }
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  // Spawn particles on hit
  const spawnParticles = useCallback((x: number, y: number, isHit: boolean) => {
    const color = isHit ? colors.primary : colors.destructive;
    const particleCount = isHit ? 12 : 6;
    
    for (let i = 0; i < particleCount; i++) {
      const angle = (Math.PI * 2 * i) / particleCount + Math.random() * 0.3;
      const speed = 3 + Math.random() * 4;
      
      particlesRef.current.push({
        id: `${Date.now()}-${i}`,
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 30,
        maxLife: 30,
        size: 3 + Math.random() * 3,
        color,
      });
    }

    if (isHit) {
      hitMarkersRef.current.push({
        id: `hit-${Date.now()}`,
        x,
        y,
        startTime: Date.now(),
      });
    }
  }, [colors.primary, colors.destructive]);

  // Handle canvas click
  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (gameState !== 'playing') return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Check if clicked on any target
    let hitTarget = false;
    for (const target of targets) {
      const dx = x - target.x;
      const dy = y - target.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance <= targetRadius) {
        hitTarget = true;
        spawnParticles(target.x, target.y, true);
        onHit(target.id);
        break;
      }
    }

    if (!hitTarget) {
      spawnParticles(x, y, false);
      onMiss();
    }
  }, [gameState, targets, targetRadius, onHit, onMiss, spawnParticles]);

  // Main render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      // Clear canvas
      ctx.fillStyle = 'transparent';
      ctx.clearRect(0, 0, dimensions.width, dimensions.height);

      // Draw grid
      ctx.strokeStyle = colors.muted;
      ctx.lineWidth = 1;
      const gridSize = 50;
      
      for (let x = 0; x < dimensions.width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, dimensions.height);
        ctx.stroke();
      }
      for (let y = 0; y < dimensions.height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(dimensions.width, y);
        ctx.stroke();
      }

      // Draw targets
      if (gameState === 'playing') {
        targets.forEach(target => {
          const age = performance.now() - target.spawnTime;
          const scale = Math.min(1, age / 150); // Spawn animation

          // Outer glow
          const gradient = ctx.createRadialGradient(
            target.x, target.y, 0,
            target.x, target.y, targetRadius * 2
          );
          gradient.addColorStop(0, colors.primaryGlow);
          gradient.addColorStop(1, 'transparent');
          
          ctx.beginPath();
          ctx.arc(target.x, target.y, targetRadius * 2 * scale, 0, Math.PI * 2);
          ctx.fillStyle = gradient;
          ctx.fill();

          // Main target
          ctx.beginPath();
          ctx.arc(target.x, target.y, targetRadius * scale, 0, Math.PI * 2);
          ctx.fillStyle = colors.primary;
          ctx.fill();

          // Inner highlight
          ctx.beginPath();
          ctx.arc(target.x, target.y, targetRadius * 0.4 * scale, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
          ctx.fill();

          // Center dot
          ctx.beginPath();
          ctx.arc(target.x, target.y, 3 * scale, 0, Math.PI * 2);
          ctx.fillStyle = colors.background;
          ctx.fill();
        });
      }

      // Update and draw particles
      particlesRef.current = particlesRef.current.filter(p => p.life > 0);
      particlesRef.current.forEach(particle => {
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.vx *= 0.95;
        particle.vy *= 0.95;
        particle.life--;

        const alpha = particle.life / particle.maxLife;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size * alpha, 0, Math.PI * 2);
        ctx.fillStyle = particle.color.replace(')', `, ${alpha})`).replace('rgb', 'rgba');
        ctx.fill();
      });

      // Draw hit markers
      const now = Date.now();
      hitMarkersRef.current = hitMarkersRef.current.filter(h => now - h.startTime < 200);
      hitMarkersRef.current.forEach(marker => {
        const age = now - marker.startTime;
        const progress = age / 200;
        const alpha = 1 - progress;
        const size = 10 + progress * 30;

        ctx.save();
        ctx.translate(marker.x, marker.y);
        ctx.rotate(Math.PI / 4);
        
        ctx.strokeStyle = `rgba(34, 211, 238, ${alpha})`;
        ctx.lineWidth = 3;
        
        // Draw X hitmarker
        ctx.beginPath();
        ctx.moveTo(-size / 2, -size / 2);
        ctx.lineTo(size / 2, size / 2);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(size / 2, -size / 2);
        ctx.lineTo(-size / 2, size / 2);
        ctx.stroke();
        
        ctx.restore();
      });

      animationRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [dimensions, targets, gameState, targetRadius, colors]);

  // The canvas starts at pt-16 (64px) from top, so the offset for crosshair accuracy
  const HUD_OFFSET = 64;

  return (
    <div 
      ref={containerRef}
      className="fixed inset-0 pt-16 cursor-none"
      style={{ background: colors.background }}
    >
      <canvas
        ref={canvasRef}
        width={dimensions.width}
        height={dimensions.height}
        onClick={handleClick}
        className="w-full h-full"
      />
      
      {/* Custom crosshair cursor */}
      {gameState === 'playing' && <Crosshair offsetTop={HUD_OFFSET} />}
    </div>
  );
};

// Custom crosshair component that follows the cursor
const Crosshair = ({ offsetTop }: CrosshairProps) => {
  const [position, setPosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setPosition({ x: e.clientX, y: e.clientY });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div
      className="fixed pointer-events-none z-[100]"
      style={{
        left: position.x,
        top: position.y,
        transform: 'translate(-50%, -50%)',
      }}
    >
      {/* Simple dot crosshair for precise aiming */}
      <div 
        className="w-2 h-2 rounded-full bg-purple-500"
        style={{
          boxShadow: '0 0 8px rgba(168, 85, 247, 0.8), 0 0 16px rgba(168, 85, 247, 0.4)',
        }}
      />
    </div>
  );
};
