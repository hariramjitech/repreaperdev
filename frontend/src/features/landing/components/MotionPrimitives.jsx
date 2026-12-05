import React, { useEffect, useId, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

gsap.registerPlugin(ScrollTrigger);

/**
 * Top-edge crimson scroll progress indicator
 */
export function ScrollProgressBar() {
  const barRef = useRef(null);

  useEffect(() => {
    const update = () => {
      if (!barRef.current) return;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      barRef.current.style.transform = `scaleX(${progress})`;
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <div
      className="fixed top-0 left-0 right-0 h-[2px] z-50 pointer-events-none bg-transparent"
      aria-hidden="true"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left bg-[#E10600]"
        style={{ transform: 'scaleX(0)' }}
      />
    </div>
  );
}

/**
 * 01. Dot Matrix Reveal
 * Reveals headlines or visuals through an animated staggered dot-matrix grid on scroll.
 */
export function DotMatrixReveal({
  children,
  className = '',
  cols = 12,
  rows = 4,
  dotColor = '#080808',
  accentColor = '#E10600',
}) {
  const containerRef = useRef(null);
  const reduced = usePrefersReducedMotion();
  const [revealedState, setRevealedState] = useState(false);
  const revealed = reduced || revealedState;

  useEffect(() => {
    if (reduced) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setRevealedState(true);
          observer.disconnect();
        }
      },
      { threshold: 0.18 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reduced]);

  const total = cols * rows;

  return (
    <div ref={containerRef} className={`relative overflow-hidden ${className}`}>
      <div
        className="transition-all duration-700 ease-out"
        style={{
          opacity: revealed ? 1 : 0.08,
          transform: revealed ? 'translateY(0px)' : 'translateY(10px)',
        }}
      >
        {children}
      </div>

      {!reduced && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 grid"
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
          }}
        >
          {Array.from({ length: total }).map((_, idx) => {
            const c = idx % cols;
            const r = Math.floor(idx / cols);
            const delay = (c * 24 + r * 42) % 360;
            const isAccent = (c + r) % 7 === 0;
            return (
              <span
                key={idx}
                className={`block w-full h-full ${revealed ? 'rr-dot-cell-revealed' : ''}`}
                style={{
                  backgroundColor: isAccent && !revealed ? accentColor : dotColor,
                  opacity: revealed ? undefined : isAccent ? 0.25 : 0.92,
                  animationDelay: `${delay}ms`,
                }}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * 02. Liquid Distortion
 * Subtle SVG turbulence displacement on hover/interaction for visual layers.
 * Keeps overlaid text outside the filter so typography stays razor-sharp.
 */
export function LiquidDistortion({ children, className = '', intensity = 14 }) {
  const filterId = useId().replace(/:/g, '');
  const turbRef = useRef(null);
  const dispRef = useRef(null);
  const reduced = usePrefersReducedMotion();

  const handleEnter = () => {
    if (reduced || !dispRef.current || !turbRef.current) return;
    gsap.to(dispRef.current, {
      attr: { scale: intensity },
      duration: 0.45,
      ease: 'power2.out',
    });
    gsap.to(turbRef.current, {
      attr: { baseFrequency: '0.018 0.032' },
      duration: 0.55,
      ease: 'power2.out',
    });
  };

  const handleLeave = () => {
    if (reduced || !dispRef.current || !turbRef.current) return;
    gsap.to(dispRef.current, {
      attr: { scale: 0 },
      duration: 0.6,
      ease: 'power3.out',
    });
    gsap.to(turbRef.current, {
      attr: { baseFrequency: '0.01 0.015' },
      duration: 0.6,
      ease: 'power3.out',
    });
  };

  return (
    <div
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      className={`relative ${className}`}
    >
      {!reduced && (
        <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
          <defs>
            <filter id={`liquid-${filterId}`}>
              <feTurbulence
                ref={turbRef}
                type="fractalNoise"
                baseFrequency="0.01 0.015"
                numOctaves="2"
                result="noise"
              />
              <feDisplacementMap
                ref={dispRef}
                in="SourceGraphic"
                in2="noise"
                scale="0"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>
      )}
      <div
        className="w-full h-full"
        style={reduced ? undefined : { filter: `url(#liquid-${filterId})` }}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * 03. Particle Morph
 * Canvas particle system that morphs between RepReaper telemetry targets:
 * "2800+", "1800+", "42", and "PR".
 */
export function ParticleMorph({ activeTarget = '2800+', className = '' }) {
  const canvasRef = useRef(null);
  const reduced = usePrefersReducedMotion();
  const targetRef = useRef(activeTarget);

  useEffect(() => {
    targetRef.current = activeTarget;
  }, [activeTarget]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = canvas.offsetWidth * Math.min(window.devicePixelRatio || 1, 2));
    let height = (canvas.height = canvas.offsetHeight * Math.min(window.devicePixelRatio || 1, 2));

    const PARTICLE_COUNT = 260;
    const particles = Array.from({ length: PARTICLE_COUNT }).map((_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      tx: width * 0.5,
      ty: height * 0.5,
      vx: 0,
      vy: 0,
      size: 1.4 + (i % 3) * 0.85,
      isCrimson: i % 5 === 0,
    }));

    const pointer = { x: -9999, y: -9999 };

    function samplePointsForText(text) {
      const off = document.createElement('canvas');
      off.width = width;
      off.height = height;
      const octx = off.getContext('2d');
      if (!octx) return [];

      octx.clearRect(0, 0, width, height);
      const fontSize = Math.min(width * 0.28, height * 0.52);
      octx.font = `900 ${Math.round(fontSize)}px Anton, "Bebas Neue", sans-serif`;
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      octx.fillStyle = '#FFFFFF';
      octx.fillText(text, width / 2, height / 2);

      const img = octx.getImageData(0, 0, width, height).data;
      const pts = [];
      const step = Math.max(4, Math.floor(Math.sqrt((width * height) / 1800)));

      for (let y = 0; y < height; y += step) {
        for (let x = 0; x < width; x += step) {
          const alpha = img[(y * width + x) * 4 + 3];
          if (alpha > 128) {
            pts.push({ x, y });
          }
        }
      }
      return pts;
    }

    function assignTargets(text) {
      const pts = samplePointsForText(text);
      if (pts.length === 0) return;
      for (let i = 0; i < particles.length; i++) {
        const pt = pts[(i * 7) % pts.length];
        particles[i].tx = pt.x;
        particles[i].ty = pt.y;
      }
    }

    assignTargets(targetRef.current);
    let lastText = targetRef.current;

    const handleMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const dpr = width / Math.max(1, rect.width);
      pointer.x = (e.clientX - rect.left) * dpr;
      pointer.y = (e.clientY - rect.top) * dpr;
    };

    const handleLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
    };

    const handleResize = () => {
      width = canvas.width = canvas.offsetWidth * Math.min(window.devicePixelRatio || 1, 2);
      height = canvas.height = canvas.offsetHeight * Math.min(window.devicePixelRatio || 1, 2);
      assignTargets(targetRef.current);
    };

    canvas.addEventListener('mousemove', handleMove);
    canvas.addEventListener('mouseleave', handleLeave);
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    const render = () => {
      if (targetRef.current !== lastText) {
        lastText = targetRef.current;
        assignTargets(lastText);
      }

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (reduced) {
          p.x = p.tx;
          p.y = p.ty;
        } else {
          const dx = p.tx - p.x;
          const dy = p.ty - p.y;
          p.vx = p.vx * 0.82 + dx * 0.09;
          p.vy = p.vy * 0.82 + dy * 0.09;

          const pdx = p.x - pointer.x;
          const pdy = p.y - pointer.y;
          const dist = Math.hypot(pdx, pdy);
          if (dist < 72 && dist > 0.1) {
            const force = ((72 - dist) / 72) * 5.2;
            p.vx += (pdx / dist) * force;
            p.vy += (pdy / dist) * force;
          }

          p.x += p.vx;
          p.y += p.vy;
        }

        ctx.fillStyle = p.isCrimson ? '#E10600' : 'rgba(255, 255, 255, 0.86)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reduced) {
        rafId = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('mousemove', handleMove);
      canvas.removeEventListener('mouseleave', handleLeave);
      window.removeEventListener('resize', handleResize);
    };
  }, [reduced, activeTarget]);

  return (
    <canvas
      ref={canvasRef}
      className={`w-full h-full block ${className}`}
      aria-label={`Particle morph visualization showing ${activeTarget}`}
    />
  );
}

/**
 * 05. Rift Transition
 * Cinematic clip-path reveal driven by GSAP ScrollTrigger.
 */
export function RiftTransition({ children, className = '' }) {
  const ref = useRef(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        {
          clipPath: 'polygon(0 8%, 100% 0%, 100% 92%, 0% 100%)',
          opacity: 0.35,
        },
        {
          clipPath: 'polygon(0 0%, 100% 0%, 100% 100%, 0% 100%)',
          opacity: 1,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 84%',
            once: true,
          },
        }
      );
    }, ref);

    return () => ctx.revert();
  }, [reduced]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/**
 * 06. Floral Scramble
 * Kinetic character scramble resolving into crisp final text on scroll entrance.
 */
const SCRAMBLE_GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#+-';

export function FloralScramble({ text, className = '', as: Component = 'span' }) {
  const ref = useRef(null);
  const [scrambled, setScrambled] = useState(null);
  const triggeredRef = useRef(false);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const runScramble = () => {
      if (triggeredRef.current) return;
      triggeredRef.current = true;
      let frame = 0;
      const totalFrames = 22;

      const tick = () => {
        frame += 1;
        const progress = frame / totalFrames;
        const resolvedCount = Math.floor(progress * text.length);

        const next = text
          .split('')
          .map((ch, idx) => {
            if (ch === ' ' || ch === '·' || ch === '/') return ch;
            if (idx < resolvedCount) return ch;
            return SCRAMBLE_GLYPHS[Math.floor(Math.random() * SCRAMBLE_GLYPHS.length)];
          })
          .join('');

        setScrambled(next);
        if (frame < totalFrames) {
          requestAnimationFrame(tick);
        } else {
          setScrambled(null);
        }
      };

      requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          runScramble();
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [text, reduced]);

  return (
    <Component ref={ref} className={className}>
      {reduced ? text : (scrambled ?? text)}
    </Component>
  );
}

/**
 * Magnetic CTA Wrapper
 */
export function MagneticButton({ children, className = '', strength = 0.28 }) {
  const ref = useRef(null);
  const reduced = usePrefersReducedMotion();

  const onMove = (e) => {
    if (reduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    ref.current.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
  };

  const onLeave = () => {
    if (!ref.current) return;
    ref.current.style.transform = 'translate3d(0, 0, 0)';
  };

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className={`inline-block transition-transform duration-300 ease-out ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * 3D Perspective Tilt Card
 */
export function TiltCard({ children, className = '', maxTilt = 7 }) {
  const ref = useRef(null);
  const reduced = usePrefersReducedMotion();

  const handleMove = (e) => {
    if (reduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    ref.current.style.transform = `perspective(900px) rotateX(${(-ny * maxTilt).toFixed(2)}deg) rotateY(${(nx * maxTilt).toFixed(2)}deg) translateY(-2px)`;
  };

  const handleLeave = () => {
    if (!ref.current) return;
    ref.current.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)';
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`transition-transform duration-200 ease-out will-change-transform ${className}`}
    >
      {children}
    </div>
  );
}
