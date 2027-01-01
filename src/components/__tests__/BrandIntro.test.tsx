import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BrandIntro, resetBrandIntroForTests } from '../BrandIntro';

function mockMatchMedia(reducedMotion: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: reducedMotion && query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe('BrandIntro FLIP animation', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    resetBrandIntroForTests();
    mockMatchMedia(false);
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      return window.setTimeout(() => cb(performance.now()), 0);
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
      window.clearTimeout(id);
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.documentElement.removeAttribute('data-intro-phase');
  });

  it('plays through title -> docking -> done phases and reveals overlay wordmark', () => {
    render(
      <>
        <div data-brand-logo="true">PalamNest</div>
        <BrandIntro />
      </>,
    );

    expect(screen.getByTestId('brand-intro-overlay')).toBeInTheDocument();
    expect(document.documentElement.getAttribute('data-intro-phase')).toBe(
      'title',
    );

    act(() => {
      vi.advanceTimersByTime(20);
    });
    expect(screen.getByTestId('brand-intro-overlay')).toHaveClass('is-hold');

    act(() => {
      vi.advanceTimersByTime(1700);
    });
    expect(document.documentElement.getAttribute('data-intro-phase')).toBe(
      'docking',
    );
    expect(screen.getByTestId('brand-intro-overlay')).toHaveClass('is-docking');

    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(document.documentElement.getAttribute('data-intro-phase')).toBe(
      'done',
    );
    expect(screen.queryByTestId('brand-intro-overlay')).not.toBeInTheDocument();
  });

  it('skips immediately when clicked or Escape is pressed', () => {
    const { unmount } = render(<BrandIntro />);
    expect(screen.getByTestId('brand-intro-overlay')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('brand-intro-overlay'));
    expect(document.documentElement.getAttribute('data-intro-phase')).toBe(
      'done',
    );
    expect(screen.queryByTestId('brand-intro-overlay')).not.toBeInTheDocument();
    unmount();

    resetBrandIntroForTests();
    render(<BrandIntro />);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(document.documentElement.getAttribute('data-intro-phase')).toBe(
      'done',
    );
    expect(screen.queryByTestId('brand-intro-overlay')).not.toBeInTheDocument();
  });

  it('does not render when prefers-reduced-motion is enabled', () => {
    mockMatchMedia(true);
    render(<BrandIntro />);
    expect(screen.queryByTestId('brand-intro-overlay')).not.toBeInTheDocument();
    expect(document.documentElement.getAttribute('data-intro-phase')).toBe(
      'done',
    );
  });
});
