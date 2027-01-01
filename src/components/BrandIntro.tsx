import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import './BrandIntro.css';

// Plays once per full page load; never replays on internal view switches
let introCompletedThisLoad = false;

// eslint-disable-next-line react-refresh/only-export-components
export function resetBrandIntroForTests(): void {
  introCompletedThisLoad = false;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

interface IntroCoords {
  centerX: number;
  centerY: number;
  w0: number;
  h0: number;
  hasTarget: boolean;
  dockX: number;
  dockY: number;
  dockScale: number;
}

function measurePositions(logoEl: HTMLDivElement): IntroCoords {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const w0 = logoEl.offsetWidth || 260;
  const h0 = logoEl.offsetHeight || 60;

  // Optical center for the opening title card
  const centerX = Math.round((vw - w0) / 2);
  const centerY = Math.round((vh - h0) / 2 - 12);

  const targetEl = document.querySelector('[data-brand-logo="true"]');
  if (!targetEl) {
    return {
      centerX,
      centerY,
      w0,
      h0,
      hasTarget: false,
      dockX: centerX,
      dockY: centerY - 24,
      dockScale: 0.94,
    };
  }

  const targetRect = targetEl.getBoundingClientRect();
  if (targetRect.width === 0 || targetRect.height === 0) {
    return {
      centerX,
      centerY,
      w0,
      h0,
      hasTarget: false,
      dockX: centerX,
      dockY: centerY - 24,
      dockScale: 0.94,
    };
  }

  const dockScale = w0 > 0 ? targetRect.width / w0 : 0.4;
  const dockX = targetRect.left;
  const dockY = targetRect.top + (targetRect.height - h0 * dockScale) / 2;

  return {
    centerX,
    centerY,
    w0,
    h0,
    hasTarget: true,
    dockX,
    dockY,
    dockScale,
  };
}

export function BrandIntro() {
  const shouldPlay = !introCompletedThisLoad && !prefersReducedMotion();
  const [phase, setPhase] = useState<'enter' | 'hold' | 'dock' | 'done'>(
    shouldPlay ? 'enter' : 'done',
  );
  const [coords, setCoords] = useState<IntroCoords | null>(null);
  const logoRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<number[]>([]);

  const finishIntro = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    introCompletedThisLoad = true;
    document.documentElement.setAttribute('data-intro-phase', 'done');
    setPhase('done');
  }, []);

  // Synchronize HTML attribute for coordinated reveal & header handoff
  useEffect(() => {
    if (phase === 'done') {
      document.documentElement.setAttribute('data-intro-phase', 'done');
    } else if (phase === 'dock') {
      document.documentElement.setAttribute('data-intro-phase', 'docking');
    } else {
      document.documentElement.setAttribute('data-intro-phase', 'title');
    }
  }, [phase]);

  // Run choreography: enter -> hold -> dock (FLIP glide into header) -> done
  useEffect(() => {
    if (!shouldPlay) {
      document.documentElement.setAttribute('data-intro-phase', 'done');
      return undefined;
    }

    let raf1 = 0;
    let raf2 = 0;

    raf1 = window.requestAnimationFrame(() => {
      const logoEl = logoRef.current;
      if (!logoEl) {
        finishIntro();
        return;
      }

      setCoords(measurePositions(logoEl));

      raf2 = window.requestAnimationFrame(() => {
        setPhase('hold');
      });

      const dockTimer = window.setTimeout(() => {
        const el = logoRef.current;
        if (el) {
          setCoords(measurePositions(el));
        }
        setPhase('dock');
      }, 1650);

      const doneTimer = window.setTimeout(() => {
        finishIntro();
      }, 3000);

      timersRef.current.push(dockTimer, doneTimer);
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        finishIntro();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
      window.removeEventListener('keydown', handleKeyDown);
      document.documentElement.setAttribute('data-intro-phase', 'done');
    };
  }, [shouldPlay, finishIntro]);

  if (phase === 'done') {
    return null;
  }

  const isHold = phase === 'hold';
  const isDock = phase === 'dock';

  let logoStyle: CSSProperties = {
    opacity: 0,
    transform: 'translate3d(-9999px, -9999px, 0)',
  };

  if (coords) {
    if (phase === 'enter') {
      logoStyle = {
        opacity: 0,
        transform: `translate3d(${coords.centerX}px, ${coords.centerY + 14}px, 0) scale(0.95)`,
        transition: 'none',
      };
    } else if (isHold) {
      logoStyle = {
        opacity: 1,
        transform: `translate3d(${coords.centerX}px, ${coords.centerY}px, 0) scale(1)`,
        transition:
          'transform 820ms cubic-bezier(0.22, 1, 0.36, 1), opacity 640ms ease-out',
      };
    } else if (isDock) {
      logoStyle = {
        opacity: coords.hasTarget ? 1 : 0,
        transform: `translate3d(${coords.dockX}px, ${coords.dockY}px, 0) scale(${coords.dockScale})`,
        transition: coords.hasTarget
          ? 'transform 1300ms cubic-bezier(0.22, 1, 0.36, 1)'
          : 'transform 680ms cubic-bezier(0.22, 1, 0.36, 1), opacity 600ms ease',
      };
    }
  }

  const topCaptionY = coords ? Math.max(24, coords.centerY - 32) : '40%';
  const bottomCaptionY = coords ? coords.centerY + coords.h0 + 16 : '56%';

  return (
    <div
      className={`palam-intro-overlay${isHold ? ' is-hold' : ''}${isDock ? ' is-docking' : ''}`}
      onClick={finishIntro}
      aria-hidden="true"
      data-testid="brand-intro-overlay"
    >
      <div className="palam-intro-backdrop" />

      <div className="palam-intro-frame">
        <span className="palam-intro-corner tl" />
        <span className="palam-intro-corner tr" />
        <span className="palam-intro-corner bl" />
        <span className="palam-intro-corner br" />
      </div>

      <div
        className="palam-intro-caption-top"
        style={{
          top: typeof topCaptionY === 'number' ? `${topCaptionY}px` : topCaptionY,
        }}
      >
        <span className="palam-intro-eyebrow">Palam · South West Delhi</span>
      </div>

      <div ref={logoRef} className="palam-intro-logo" style={logoStyle}>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="palam-intro-logo-svg"
        >
          <path
            d="M12 2.5C7.86 2.5 4.5 5.86 4.5 10c0 5.42 6.56 10.91 7.06 11.32a.7.7 0 0 0 .88 0C12.94 20.91 19.5 15.42 19.5 10c0-4.14-3.36-7.5-7.5-7.5Z"
            fill="#FFFFFF"
          />
          <path
            d="M12 6.6 8.2 9.8v4.2h2.6v-2.5h2.4V14h2.6V9.8L12 6.6Z"
            fill="#15803D"
          />
        </svg>
        <span>PalamNest</span>
      </div>

      <div
        className="palam-intro-caption-bottom"
        style={{
          top:
            typeof bottomCaptionY === 'number'
              ? `${bottomCaptionY}px`
              : bottomCaptionY,
        }}
      >
        <div className="palam-intro-rule" />
        <p className="palam-intro-tagline">
          Map-First Rental Discovery • Privacy-First Homes
        </p>
      </div>

      <div className="palam-intro-skip">Click or press Esc to skip</div>
    </div>
  );
}

export default BrandIntro;
