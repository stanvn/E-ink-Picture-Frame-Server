import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import App from './App';
import AppProviders from './providers/AppProviders';

function mockApi() {
  return vi.spyOn(global, 'fetch').mockImplementation((input, init) => {
    const url = typeof input === 'string' ? input : input.url;

    if (url.includes('/api/frames')) {
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({ data: [] })
      });
    }

    if (url.includes('/api/photos')) {
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({ data: [] })
      });
    }

    return Promise.resolve({
      ok: true,
      status: 200,
      json: async () => ({})
    });
  });
}

function renderWithProviders(initialEntries = ['/']) {
  const fetchMock = mockApi();

  const utils = render(
    <MemoryRouter initialEntries={initialEntries}>
      <AppProviders>
        <App />
      </AppProviders>
    </MemoryRouter>
  );

  return { ...utils, fetchMock };
}

describe('App routing', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders the dashboard heading', async () => {
    renderWithProviders(['/']);
    await waitFor(() => expect(screen.getByRole('heading', { name: /overview/i })).toBeInTheDocument());
  });

  it('renders the frames page when navigating to /frames', async () => {
    renderWithProviders(['/frames']);
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: /frames/i, level: 1 })).toBeInTheDocument()
    );
  });
});
