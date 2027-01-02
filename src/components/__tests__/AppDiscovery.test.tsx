import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../App';

vi.mock('../PalamMap', () => ({
  PalamMap: ({
    listings,
    onSelectListing,
  }: {
    listings: Array<{ id: string; title: string }>;
    onSelectListing: (id: string) => void;
  }) => (
    <div data-testid="mock-map">
      <span>Pins: {listings.length}</span>
      {listings.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onSelectListing(item.id)}
        >
          Map pin {item.id}
        </button>
      ))}
    </div>
  ),
}));

describe('App discovery flows (Demo Mode)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({ configured: false, mode: 'demo' }),
      }),
    );
  });

  it('loads demo listings, filters by amenity keyword, and saves homes', async () => {
    render(<App />);

    expect(
      await screen.findByText(/Sunlit 2 BHK Builder Floor/i),
    ).toBeInTheDocument();

    // Search by amenity ("Elevator access" exists only on Manglapuri demo listing)
    const searchInput = screen.getByLabelText(/Search Palam locality/i);
    fireEvent.change(searchInput, { target: { value: 'Elevator' } });

    await waitFor(() => {
      expect(screen.getByText(/2 BHK Upper Floor with Lift/i)).toBeInTheDocument();
      expect(
        screen.queryByText(/Sunlit 2 BHK Builder Floor/i),
      ).not.toBeInTheDocument();
    });

    // Save the listing and verify Saved count increments
    const saveBtn = screen.getByRole('button', { name: 'Save home' });
    fireEvent.click(saveBtn);
    expect(screen.getByRole('button', { name: /Saved \(1\)/i })).toBeInTheDocument();

    // Clear search and filter by Saved only
    fireEvent.click(screen.getByRole('button', { name: /Clear/i }));
    fireEvent.click(screen.getByRole('button', { name: /Saved \(1\)/i }));
    expect(screen.getByText(/2 BHK Upper Floor with Lift/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/Sunlit 2 BHK Builder Floor/i),
    ).not.toBeInTheDocument();
  });

  it('opens detail panel, closes modal with Escape, and submits demo contact request', async () => {
    render(<App />);

    const cardBtn = await screen.findByText(/Sunlit 2 BHK Builder Floor/i);
    fireEvent.click(cardBtn);

    expect(
      await screen.findByRole('button', { name: /Request owner contact/i }),
    ).toBeInTheDocument();

    // Open Location Privacy modal and close with Escape
    fireEvent.click(screen.getByRole('button', { name: 'Location Privacy' }));
    expect(
      screen.getByRole('heading', { name: /Location & Contact Privacy/i }),
    ).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(
        screen.queryByRole('heading', { name: /Location & Contact Privacy/i }),
      ).not.toBeInTheDocument();
    });

    // Submit demo contact request
    fireEvent.click(
      screen.getByRole('button', { name: /Request owner contact/i }),
    );
    fireEvent.change(screen.getByLabelText(/Your name/i), {
      target: { value: 'Rohan Verma' },
    });
    fireEvent.change(screen.getByLabelText(/Introduction/i), {
      target: { value: 'Interested in viewing this weekend.' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /Send contact request/i }),
    );

    expect(
      await screen.findByText(/Demo contact request recorded/i),
    ).toBeInTheDocument();
  });

  it('renders a single Sign In button in the header and segregates roles inside the modal', async () => {
    render(<App />);
    await screen.findByText(/Sunlit 2 BHK Builder Floor/i);

    expect(
      screen.queryByRole('button', { name: 'Renter Login' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Owner Login' }),
    ).not.toBeInTheDocument();

    const signInBtn = screen.getByRole('button', { name: 'Sign In' });
    fireEvent.click(signInBtn);

    expect(
      screen.getByRole('heading', { name: /Renter Sign In/i }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Property Owner/i }));
    expect(
      screen.getByRole('heading', { name: /Property Owner Sign In/i }),
    ).toBeInTheDocument();
  });
});
