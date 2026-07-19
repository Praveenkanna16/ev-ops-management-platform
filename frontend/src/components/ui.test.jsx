import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { Badge, StatCard } from './ui';

describe('UI primitives', () => {
  it('renders badge text', () => {
    render(<Badge>open</Badge>);
    expect(screen.getByText('open')).toBeTruthy();
  });

  it('renders stat card value', () => {
    render(<StatCard label="Open tickets" value={12} hint="3 breaches" />);
    expect(screen.getByText('Open tickets')).toBeTruthy();
    expect(screen.getByText('12')).toBeTruthy();
  });
});

vi.mock('../lib/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ data: { tools: [{ name: 'dealer_scorecard', description: 'Rank dealers' }] } }),
    post: vi.fn(),
  },
}));

describe('Ask VoltPulse page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('explains whitelist safety to the user', async () => {
    const AskPage = (await import('../pages/AskPage')).default;
    render(
      <MemoryRouter>
        <AskPage />
      </MemoryRouter>
    );
    expect(screen.getByText('Ask VoltPulse')).toBeTruthy();
    expect(screen.getByText(/whitelisted Mongo aggregation/i)).toBeTruthy();
  });
});
