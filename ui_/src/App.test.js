import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router';
import { isSafeUrl, resolveMediaUrl } from './api/AxiosClient';
import AppRoutes from './routes/AppRoutes';
import { store } from './store/store';

test('renders Soulmate login screen on /login when unauthenticated', async () => {
  store.dispatch({ type: 'auth/fetchCurrentUser/rejected' });

  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/login']}>
        <AppRoutes />
      </MemoryRouter>
    </Provider>
  );

  expect(await screen.findByText(/Welcome Back/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();
});

test('redirects protected route /feed to /login when unauthenticated', async () => {
  store.dispatch({ type: 'auth/fetchCurrentUser/rejected' });

  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/feed']}>
        <AppRoutes />
      </MemoryRouter>
    </Provider>
  );

  expect(await screen.findByText(/Welcome Back/i)).toBeInTheDocument();
});

test('blocks unsafe javascript: and data: URLs in media sanitization', () => {
  expect(isSafeUrl('javascript:alert(1)')).toBe(false);
  expect(isSafeUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
  expect(isSafeUrl('//evil.example.com/x.png')).toBe(false);
  expect(isSafeUrl('/uploads/group-media/photo.png')).toBe(true);
  expect(isSafeUrl('https://cdn.example.com/avatar.jpg')).toBe(true);
  expect(resolveMediaUrl('javascript:alert(1)')).toBe('');
});
