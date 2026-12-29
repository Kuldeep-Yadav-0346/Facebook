import { useEffect, useRef } from 'react';
import './NetworkBackdrop.css';

function buildNodes(width, height, count) {
  const palette = ['#60a5fa', '#3b82f6', '#93c5fd', '#38bdf8'];
  return Array.from({ length: count }, (_, idx) => {
    const angle = (idx * 2.39996) % (Math.PI * 2);
    const speed = 0.16 + (idx % 5) * 0.055;
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 1.6 + (idx % 3) * 0.75,
      color: palette[idx % palette.length],
      phase: idx * 0.7,
    };
  });
}

export default function NetworkBackdrop({ intensity = 'default' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth || 1280;
    let height = window.innerHeight || 720;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const nodeCount = intensity === 'login' ? 46 : 38;
    const maxDistance = intensity === 'login' ? 175 : 155;
    let nodes = buildNodes(width, height, nodeCount);
    const pointer = { x: -9999, y: -9999 };
    let rafId = 0;

    const resize = () => {
      width = window.innerWidth || 1280;
      height = window.innerHeight || 720;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Keep nodes inside viewport on resize
      nodes = nodes.map((node) => ({
        ...node,
        x: Math.min(width, Math.max(0, node.x)),
        y: Math.min(height, Math.max(0, node.y)),
      }));
    };

    resize();

    const handlePointerMove = (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };

    const handlePointerLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
    };

    const drawFrame = (timeMs) => {
      ctx.clearRect(0, 0, width, height);
      const t = timeMs * 0.0012;
      const accentRgb =
        getComputedStyle(document.documentElement)
          .getPropertyValue('--sm-accent-rgb')
          .trim() || '59, 130, 246';
      const accentHex =
        getComputedStyle(document.documentElement)
          .getPropertyValue('--sm-accent')
          .trim() || '#3b82f6';

      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i];
        if (!reducedMotion) {
          n.x += n.vx;
          n.y += n.vy;

          if (n.x <= 0 || n.x >= width) {
            n.vx *= -1;
            n.x = Math.min(width, Math.max(0, n.x));
          }
          if (n.y <= 0 || n.y >= height) {
            n.vy *= -1;
            n.y = Math.min(height, Math.max(0, n.y));
          }
        }
      }

      // Draw dynamic interconnecting edges
      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);

          if (dist < maxDistance) {
            const strength = 1 - dist / maxDistance;
            const pulse = 0.78 + 0.22 * Math.sin(t * 1.4 + a.phase);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(${accentRgb}, ${(strength * 0.34 * pulse).toFixed(3)})`;
            ctx.lineWidth = 0.75 + strength * 0.9;
            ctx.stroke();

            // Traveling glowing signal dot along strong connections
            if (!reducedMotion && strength > 0.48 && (i + j) % 5 === 0) {
              const progress = (t * 0.42 + (i + j) * 0.17) % 1;
              const sx = a.x + (b.x - a.x) * progress;
              const sy = a.y + (b.y - a.y) * progress;
              ctx.beginPath();
              ctx.arc(sx, sy, 1.4, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(${accentRgb}, ${(strength * 0.85).toFixed(3)})`;
              ctx.fill();
            }
          }
        }

        // Subtle pointer interconnection
        if (pointer.x > 0) {
          const pdx = a.x - pointer.x;
          const pdy = a.y - pointer.y;
          const pdist = Math.hypot(pdx, pdy);
          if (pdist < maxDistance * 1.15) {
            const pStrength = 1 - pdist / (maxDistance * 1.15);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.strokeStyle = `rgba(${accentRgb}, ${(pStrength * 0.42).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }

      // Draw glowing nodes
      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i];
        const glowAlpha = 0.45 + 0.25 * Math.sin(t * 2 + n.phase);

        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius * 3.1, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${accentRgb}, ${(glowAlpha * 0.22).toFixed(3)})`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 === 0 ? accentHex : n.color;
        ctx.globalAlpha = 0.85;
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave);

    if (reducedMotion) {
      drawFrame(0);
    } else {
      rafId = window.requestAnimationFrame(drawFrame);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [intensity]);

  return (
    <div className={`sm-network-backdrop is-${intensity}`} aria-hidden="true">
      <div className="sm-backdrop-glow sm-backdrop-glow-a" />
      <div className="sm-backdrop-glow sm-backdrop-glow-b" />
      <canvas ref={canvasRef} className="sm-network-backdrop-canvas" />
    </div>
  );
}
