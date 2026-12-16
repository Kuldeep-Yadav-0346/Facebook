import AuthApiClient from '../../../service/authApiClient';
import { useState } from 'react';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import {
  AlertCircle,
  ArrowRight,
  AtSign,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import './login.css';

const signupSchema = Yup.object({
  username: Yup.string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be at most 30 characters')
    .matches(
      /^[a-zA-Z0-9_]+$/,
      'Username can only contain letters, numbers, and underscores'
    )
    .required('Username is required'),
  name: Yup.string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(60, 'Full name must be at most 60 characters')
    .required('Full name is required'),
  email: Yup.string()
    .trim()
    .email('Enter a valid email address')
    .required('Email address is required'),
  password: Yup.string()
    .min(8, 'Password must be at least 8 characters')
    .matches(/[A-Z]/, 'Include at least one uppercase letter')
    .matches(/[a-z]/, 'Include at least one lowercase letter')
    .matches(/[0-9]/, 'Include at least one number')
    .matches(/[^A-Za-z0-9]/, 'Include at least one special character')
    .required('Password is required'),
});

const loginSchema = Yup.object({
  identifier: Yup.string()
    .trim()
    .required('Username or email is required')
    .test(
      'username-or-email',
      'Enter a valid username (3+ chars) or email address',
      (value) => {
        if (!value) return false;
        const trimmed = value.trim();
        if (trimmed.includes('@')) {
          return Yup.string().email().isValidSync(trimmed);
        }
        return /^[a-zA-Z0-9_]{3,30}$/.test(trimmed);
      }
    ),
  password: Yup.string()
    .min(6, 'Password must be at least 6 characters')
    .required('Password is required'),
});

const nodes = [
  { id: 'tithi', name: 'Tithi', x: 60, y: 55, faded: true, shirt: '#6B7280', hair: '#1E2430', female: true },
  { id: 'jeet', name: 'Jeet', x: 210, y: 68, faded: false, shirt: '#3B82F6', hair: '#111827', glasses: true },
  { id: 'tamali', name: 'Tamali', x: 360, y: 55, faded: true, shirt: '#7C3AED', hair: '#1E2430', female: true },
  { id: 'sam', name: 'Sam', x: 60, y: 205, faded: false, shirt: '#EA580C', hair: '#1E2430', female: true },
  { id: 'ankita', name: 'Ankita', x: 210, y: 218, faded: false, shirt: '#10B981', hair: '#111827', female: true },
  { id: 'kunal', name: 'Kunal', x: 360, y: 205, faded: false, shirt: '#3B82F6', hair: '#1E2430' },
  { id: 'diya', name: 'Diya', x: 60, y: 355, faded: true, shirt: '#4B5563', hair: '#1E2430', female: true },
  { id: 'rohit', name: 'Rohit', x: 210, y: 368, faded: true, shirt: '#4B5563', hair: '#1E2430' },
  { id: 'sourav', name: 'Sourav', x: 360, y: 355, faded: true, shirt: '#4B5563', hair: '#1E2430' },
];

const edges = [
  ['tithi', 'jeet'],
  ['jeet', 'tamali'],
  ['sam', 'ankita'],
  ['ankita', 'kunal'],
  ['diya', 'rohit'],
  ['rohit', 'sourav'],
  ['tithi', 'sam'],
  ['sam', 'diya'],
  ['jeet', 'ankita'],
  ['ankita', 'rohit'],
  ['tamali', 'kunal'],
  ['kunal', 'sourav'],
];

function CircleAvatar({ node }) {
  return (
    <div className="sm-circle-wrap">
      <div className="sm-circle-avatar">
        <svg viewBox="0 0 100 100" width="100%" height="100%">
          {node.female && (
            <path
              d="M24 46 C24 18, 76 18, 76 46 L80 82 C68 86, 32 86, 20 82 Z"
              fill={node.hair}
            />
          )}

          <path d="M16 100 C16 75, 84 75, 84 100 Z" fill={node.shirt} />
          <rect x="41" y="60" width="18" height="20" rx="6" fill="#F1C27D" />
          <circle cx="50" cy="44" r="21" fill="#F1C27D" />

          <path
            d={
              node.female
                ? 'M29 42 C30 22, 70 22, 71 42 C64 30, 46 28, 29 42 Z'
                : 'M28 40 C28 19, 72 19, 72 40 C66 28, 34 28, 28 40 Z'
            }
            fill={node.hair}
          />

          {node.glasses ? (
            <g stroke="#111827" strokeWidth="2.4" fill="none">
              <rect x="35" y="38" width="12" height="9" rx="2.5" />
              <rect x="53" y="38" width="12" height="9" rx="2.5" />
              <line x1="47" y1="42" x2="53" y2="42" />
            </g>
          ) : (
            <>
              <circle cx="42.5" cy="43" r="2.3" fill="#111827" />
              <circle cx="57.5" cy="43" r="2.3" fill="#111827" />
            </>
          )}

          <path
            d="M43.5 53 Q50 58 56.5 53"
            stroke="#111827"
            strokeWidth="2.2"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <span className="sm-status-dot" />
    </div>
  );
}

export default function SoulmateAuth({ onAuthSuccess }) {
  const [selectedId, setSelectedId] = useState('kunal');
  const [mode, setMode] = useState('signup');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [authResult, setAuthResult] = useState(null);
  const [apiError, setApiError] = useState(null);

  const nodeMap = Object.fromEntries(
    nodes.map((node) => [node.id, node])
  );

  const persistAuthToken = (response) => {
    const token =
      response?.token ||
      response?.accessToken ||
      response?.data?.token ||
      response?.data?.accessToken;
    if (!token) return;
    try {
      window.localStorage?.setItem('token', token);
    } catch (_) {
      // Ignore storage access failures in restricted environments
    }
  };

  const applyApiError = (err, setErrors, fallbackMessage) => {
    if (err?.fieldErrors && typeof setErrors === 'function') {
      setErrors(err.fieldErrors);
    }
    setApiError(err?.message || fallbackMessage);
  };

  const signupFormik = useFormik({
    initialValues: {
      username: '',
      name: '',
      email: '',
      password: '',
    },
    validationSchema: signupSchema,
    onSubmit: async (values, { setSubmitting, setErrors }) => {
      setApiError(null);
      setAuthResult(null);
      const payload = {
        username: values.username.trim(),
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      };

      try {
        const response = await AuthApiClient.register(payload);
        persistAuthToken(response);
        const userProfile = {
          username: response?.user?.username || payload.username,
          name: response?.user?.name || payload.name,
          email: response?.user?.email || payload.email,
        };
        setAuthResult({
          type: 'signup',
          title: 'Account created!',
          message:
            response?.message ||
            `Welcome, ${payload.name}. Your Soulmate profile is ready.`,
          payload: {
            ...payload,
            password: '••••••••',
          },
        });
        onAuthSuccess?.(userProfile);
      } catch (err) {
        applyApiError(
          err,
          setErrors,
          'Unable to create account. Please try again.'
        );
      } finally {
        setSubmitting(false);
      }
    },
  });

  const loginFormik = useFormik({
    initialValues: {
      identifier: '',
      password: '',
    },
    validationSchema: loginSchema,
    onSubmit: async (values, { setSubmitting, setErrors }) => {
      setApiError(null);
      setAuthResult(null);
      const trimmed = values.identifier.trim();
      const isEmail = trimmed.includes('@');
      const payload = {
        ...(isEmail ? { email: trimmed } : { username: trimmed }),
        password: values.password,
      };

      try {
        const response = await AuthApiClient.login(payload);
        persistAuthToken(response);
        const resolvedUsername =
          response?.user?.username ||
          (isEmail ? trimmed.split('@')[0] : trimmed);
        const userProfile = {
          username: resolvedUsername,
          name: response?.user?.name || resolvedUsername,
          email: response?.user?.email || (isEmail ? trimmed : ''),
        };
        setAuthResult({
          type: 'login',
          title: 'Signed in successfully',
          message:
            response?.message ||
            `Authenticated via ${isEmail ? 'email' : 'username'}.`,
          payload: {
            ...payload,
            password: '••••••••',
          },
        });
        onAuthSuccess?.(userProfile);
      } catch (err) {
        applyApiError(
          err,
          setErrors,
          'Unable to sign in. Please check your credentials.'
        );
      } finally {
        setSubmitting(false);
      }
    },
  });

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setAuthResult(null);
    setApiError(null);
    if (nextMode === 'signup') {
      signupFormik.resetForm();
    } else {
      loginFormik.resetForm();
    }
  };

  const renderFieldError = (formik, fieldName) =>
    formik.touched[fieldName] && formik.errors[fieldName] ? (
      <p className="sm-error-text" role="alert">
        <AlertCircle size={13} aria-hidden="true" />
        <span>{formik.errors[fieldName]}</span>
      </p>
    ) : null;

  return (
    <div className="sm-auth-container">
      <div className="sm-showcase">
        <div className="sm-network-stage">

          <svg className="sm-network-svg" viewBox="0 0 420 420">
            {edges.map(([sourceId, targetId]) => {
              const a = nodeMap[sourceId];
              const b = nodeMap[targetId];

              const isActive =
                selectedId === sourceId || selectedId === targetId;

              return (
                <line
                  key={`${sourceId}-${targetId}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  className={`sm-edge-line ${isActive ? 'is-active' : ''
                    }`}
                />
              );
            })}
          </svg>

          {nodes.map((node) => {
            const isSelected = selectedId === node.id;

            const isConnected = edges.some(
              ([a, b]) =>
                (a === selectedId && b === node.id) ||
                (b === selectedId && a === node.id)
            );

            return (
              <button
                key={node.id}
                type="button"
                aria-label={`${node.name} network node`}
                onClick={() => setSelectedId(node.id)}
                style={{
                  left: `${node.x}px`,
                  top: `${node.y}px`,
                }}
                className={`sm-node-card ${isSelected ? 'is-selected' : ''
                  } ${node.faded && !isSelected && !isConnected
                    ? 'is-faded'
                    : ''
                  }`}
              >
                <CircleAvatar node={node} />
                <span className="sm-node-label">
                  {node.name}
                </span>
              </button>
            );
          })}
        </div>

        <div className="sm-showcase-copy">
          <h1>
            Find New Friends
            <br />
            With Soulmate!
          </h1>

          <p>
            With soulmate you will find new friends from various
            countries and regions throughout the region.
          </p>
        </div>
      </div>

      <div className="sm-form-panel">
        <div className="sm-form-wrapper">
          <div className="sm-auth-tabs" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              className={`sm-auth-tab ${mode === 'signup' ? 'is-active' : ''}`}
              onClick={() => switchMode('signup')}
            >
              Sign Up
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`sm-auth-tab ${mode === 'login' ? 'is-active' : ''}`}
              onClick={() => switchMode('login')}
            >
              Login
            </button>
          </div>

          <div className="sm-form-header">
            <h2>{mode === 'signup' ? 'Create an Account' : 'Welcome Back'}</h2>
            <p>
              {mode === 'signup' ? (
                <>
                  Already have an account?{' '}
                  <button type="button" onClick={() => switchMode('login')}>
                    Login
                  </button>
                </>
              ) : (
                <>
                  New to Soulmate?{' '}
                  <button type="button" onClick={() => switchMode('signup')}>
                    Sign Up
                  </button>
                </>
              )}
            </p>
          </div>

          {apiError && (
            <div className="sm-status sm-status-error" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{apiError}</span>
            </div>
          )}

          {authResult && (
            <div className="sm-status sm-status-success" role="status">
              <div className="sm-status-head">
                <CheckCircle2 size={18} aria-hidden="true" />
                <div>
                  <strong>{authResult.title}</strong>
                  <p>{authResult.message}</p>
                </div>
              </div>
              <pre className="sm-payload-preview">
                {JSON.stringify(authResult.payload, null, 2)}
              </pre>
              {authResult.type === 'signup' && (
                <button
                  type="button"
                  className="sm-inline-action"
                  onClick={() => switchMode('login')}
                >
                  <span>Test Login</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              )}
            </div>
          )}

          {mode === 'signup' ? (
            <form className="sm-form" onSubmit={signupFormik.handleSubmit} noValidate>
              <div className="sm-field">
                <label htmlFor="signup-username">Username</label>
                <div className="sm-input-icon-wrap">
                  <AtSign size={16} className="sm-input-icon" aria-hidden="true" />
                  <input
                    id="signup-username"
                    name="username"
                    type="text"
                    placeholder="guru_dev"
                    autoComplete="username"
                    className={`sm-has-icon ${signupFormik.touched.username && signupFormik.errors.username
                        ? 'is-invalid'
                        : ''
                      }`}
                    value={signupFormik.values.username}
                    onChange={signupFormik.handleChange}
                    onBlur={signupFormik.handleBlur}
                  />
                </div>
                {renderFieldError(signupFormik, 'username')}
              </div>

              <div className="sm-field">
                <label htmlFor="signup-name">Full Name</label>
                <div className="sm-input-icon-wrap">
                  <User size={16} className="sm-input-icon" aria-hidden="true" />
                  <input
                    id="signup-name"
                    name="name"
                    type="text"
                    placeholder="guru"
                    autoComplete="name"
                    className={`sm-has-icon ${signupFormik.touched.name && signupFormik.errors.name
                        ? 'is-invalid'
                        : ''
                      }`}
                    value={signupFormik.values.name}
                    onChange={signupFormik.handleChange}
                    onBlur={signupFormik.handleBlur}
                  />
                </div>
                {renderFieldError(signupFormik, 'name')}
              </div>

              <div className="sm-field">
                <label htmlFor="signup-email">Email Address</label>
                <div className="sm-input-icon-wrap">
                  <Mail size={16} className="sm-input-icon" aria-hidden="true" />
                  <input
                    id="signup-email"
                    name="email"
                    type="email"
                    placeholder="guruday7801@gmail.com"
                    autoComplete="email"
                    className={`sm-has-icon ${signupFormik.touched.email && signupFormik.errors.email
                        ? 'is-invalid'
                        : ''
                      }`}
                    value={signupFormik.values.email}
                    onChange={signupFormik.handleChange}
                    onBlur={signupFormik.handleBlur}
                  />
                </div>
                {renderFieldError(signupFormik, 'email')}
              </div>

              <div className="sm-field">
                <label htmlFor="signup-password">Password</label>
                <div className="sm-input-icon-wrap">
                  <Lock size={16} className="sm-input-icon" aria-hidden="true" />
                  <input
                    id="signup-password"
                    name="password"
                    type={showSignupPassword ? 'text' : 'password'}
                    placeholder="Gautam@123"
                    autoComplete="new-password"
                    className={`sm-has-icon sm-has-toggle ${signupFormik.touched.password && signupFormik.errors.password
                        ? 'is-invalid'
                        : ''
                      }`}
                    value={signupFormik.values.password}
                    onChange={signupFormik.handleChange}
                    onBlur={signupFormik.handleBlur}
                  />
                  <button
                    type="button"
                    className="sm-password-toggle"
                    aria-label={showSignupPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowSignupPassword((prev) => !prev)}
                  >
                    {showSignupPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {renderFieldError(signupFormik, 'password')}
              </div>

              <button
                type="submit"
                className="sm-submit-btn"
                disabled={signupFormik.isSubmitting}
              >
                {signupFormik.isSubmitting ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>
          ) : (
            <form className="sm-form" onSubmit={loginFormik.handleSubmit} noValidate>
              <div className="sm-field">
                <label htmlFor="login-identifier">Username or Email</label>
                <div className="sm-input-icon-wrap">
                  <User size={16} className="sm-input-icon" aria-hidden="true" />
                  <input
                    id="login-identifier"
                    name="identifier"
                    type="text"
                    placeholder="guru_dev or guruday7801@gmail.com"
                    autoComplete="username"
                    className={`sm-has-icon ${loginFormik.touched.identifier && loginFormik.errors.identifier
                        ? 'is-invalid'
                        : ''
                      }`}
                    value={loginFormik.values.identifier}
                    onChange={loginFormik.handleChange}
                    onBlur={loginFormik.handleBlur}
                  />
                </div>
                {renderFieldError(loginFormik, 'identifier')}
              </div>

              <div className="sm-field">
                <label htmlFor="login-password">Password</label>
                <div className="sm-input-icon-wrap">
                  <Lock size={16} className="sm-input-icon" aria-hidden="true" />
                  <input
                    id="login-password"
                    name="password"
                    type={showLoginPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className={`sm-has-icon sm-has-toggle ${loginFormik.touched.password && loginFormik.errors.password
                        ? 'is-invalid'
                        : ''
                      }`}
                    value={loginFormik.values.password}
                    onChange={loginFormik.handleChange}
                    onBlur={loginFormik.handleBlur}
                  />
                  <button
                    type="button"
                    className="sm-password-toggle"
                    aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                  >
                    {showLoginPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {renderFieldError(loginFormik, 'password')}
              </div>

              <button
                type="submit"
                className="sm-submit-btn"
                disabled={loginFormik.isSubmitting}
              >
                {loginFormik.isSubmitting ? 'Signing In...' : 'Sign In'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
