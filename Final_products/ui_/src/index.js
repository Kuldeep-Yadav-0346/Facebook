import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';
import { registerUnauthorizedHandler } from './api/AxiosClient';
import { forceLogout } from './store/slices/authSlice';
import { store } from './store/store';

registerUnauthorizedHandler(() => {
  if (store.getState().auth.isAuthenticated) {
    store.dispatch(forceLogout());
  }
});

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Provider>
  </React.StrictMode>
);

reportWebVitals();
