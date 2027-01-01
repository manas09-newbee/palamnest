import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthModal } from '../AuthModal';
import * as authService from '../../services/authService';
import type { Session, User } from '@supabase/supabase-js';

vi.mock('../../services/authService', () => ({
  signInUser: vi.fn(),
  signUpUser: vi.fn(),
  signOutUser: vi.fn(),
  loadUserProfile: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  resendConfirmationEmail: vi.fn(),
}));

function getSubmitButton(): HTMLButtonElement {
  const btn = document.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (!btn) throw new Error('Submit button not found');
  return btn;
}

describe('AuthModal segregated Renter / Property Owner portals', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('opens directly to Property Owner portal with simple Sign In/Sign Up labels and no footer hint', () => {
    render(
      <AuthModal
        isOpen={true}
        mode="supabase"
        initialPortal="owner"
        onClose={vi.fn()}
        onAuthSuccess={vi.fn()}
      />,
    );

    expect(
      screen.getByRole('heading', { name: /Property Owner Sign In/i }),
    ).toBeInTheDocument();
    expect(getSubmitButton()).toHaveTextContent('Sign In');
    expect(
      screen.queryByText(/Owners submit & pin flats on the map/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Admins may use either portal/i),
    ).not.toBeInTheDocument();

    // Switch to Sign Up tab -> simplified label without redundant Owner prefix
    fireEvent.click(screen.getByRole('button', { name: 'Sign Up' }));
    expect(
      screen.getByRole('heading', { name: /Property Owner Sign Up/i }),
    ).toBeInTheDocument();
    expect(getSubmitButton()).toHaveTextContent('Sign Up');

    // Switch portal to Renter
    fireEvent.click(screen.getByRole('button', { name: /Renter/i }));
    expect(
      screen.getByRole('heading', { name: /Renter Sign Up/i }),
    ).toBeInTheDocument();
    expect(getSubmitButton()).toHaveTextContent('Sign Up');
  });

  it('shows honest Demo Mode notice and disables submission when Supabase is not configured', () => {
    render(
      <AuthModal
        isOpen={true}
        mode="demo"
        initialPortal="owner"
        onClose={vi.fn()}
        onAuthSuccess={vi.fn()}
      />,
    );

    expect(screen.getByRole('note')).toHaveTextContent(/Demo Mode/i);
    expect(getSubmitButton()).toBeDisabled();
  });

  it('signs out and offers 1-click switch when a Renter logs into the Property Owner portal', async () => {
    const fakeSession = {
      user: { id: 'u1', email: 'renter@example.com' } as User,
    } as Session;
    vi.mocked(authService.signInUser).mockResolvedValue(fakeSession);
    vi.mocked(authService.loadUserProfile).mockResolvedValue({
      id: 'u1',
      email: 'renter@example.com',
      fullName: 'Priya',
      phone: null,
      accountType: 'renter',
      profileVerified: true,
    });
    vi.mocked(authService.signOutUser).mockResolvedValue();

    const onAuthSuccess = vi.fn();
    render(
      <AuthModal
        isOpen={true}
        mode="supabase"
        initialPortal="owner"
        onClose={vi.fn()}
        onAuthSuccess={onAuthSuccess}
      />,
    );

    fireEvent.change(screen.getByLabelText(/Email address/i), {
      target: { value: 'renter@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'secret123' },
    });
    fireEvent.click(getSubmitButton());

    expect(
      await screen.findByText(/registered as a Renter account/i),
    ).toBeInTheDocument();
    expect(authService.signOutUser).toHaveBeenCalledTimes(1);
    expect(onAuthSuccess).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole('button', { name: /Switch to Renter Login/i }),
    );
    expect(
      screen.getByRole('heading', { name: /Renter Sign In/i }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Email address/i)).toHaveValue(
      'renter@example.com',
    );
  });

  it('passes verified owner profile and portal on successful Property Owner sign-in', async () => {
    const fakeSession = {
      user: { id: 'o1', email: 'owner@example.com' } as User,
    } as Session;
    const ownerProfile = {
      id: 'o1',
      email: 'owner@example.com',
      fullName: 'Rajesh',
      phone: null,
      accountType: 'owner' as const,
      profileVerified: true,
    };
    vi.mocked(authService.signInUser).mockResolvedValue(fakeSession);
    vi.mocked(authService.loadUserProfile).mockResolvedValue(ownerProfile);

    const onAuthSuccess = vi.fn();
    const onClose = vi.fn();
    render(
      <AuthModal
        isOpen={true}
        mode="supabase"
        initialPortal="owner"
        onClose={onClose}
        onAuthSuccess={onAuthSuccess}
      />,
    );

    fireEvent.change(screen.getByLabelText(/Email address/i), {
      target: { value: 'owner@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'secret123' },
    });
    fireEvent.click(getSubmitButton());

    await waitFor(() => {
      expect(onAuthSuccess).toHaveBeenCalledWith(ownerProfile, 'owner');
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });
});
