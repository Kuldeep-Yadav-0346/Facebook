import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import {
  AlertCircle,
  AtSign,
  Camera,
  Eye,
  EyeOff,
  FileText,
  Lock,
  Mail,
  Trash2,
  User,
} from 'lucide-react';
import { APP_ROUTES } from '../../../api/endpoints';
import {
  clearAuthError,
  loginUser,
  selectAuthError,
  selectAuthLoading,
  signupUser,
} from '../../../store/slices/authSlice';
import { addNotification } from '../../../store/slices/uiSlice';
import NetworkBackdrop from '../../Layout/NetworkBackdrop';
import UserAvatar, {
  MAX_AVATAR_SIZE_MB,
  validateAvatarFile,
} from '../../Layout/UserAvatar';
import './login.css';

const signupSchema = Yup.object({
  username: Yup.string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(50, 'Username must be at most 50 characters')
    .matches(
      /^[a-zA-Z0-9_]+$/,
      'Username can only contain letters, numbers, and underscores'
    )
    .required('Username is required'),
  name: Yup.string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(100, 'Full name must be at most 100 characters')
    .required('Full name is required'),
  email: Yup.string()
    .trim()
    .email('Enter a valid email address')
    .max(150, 'Email must be at most 150 characters')
    .required('Email address is required'),
  password: Yup.string()
    .min(8, 'Password must be at least 8 characters')
    .matches(/[A-Z]/, 'Include at least one uppercase letter')
    .matches(/[a-z]/, 'Include at least one lowercase letter')
    .matches(/[0-9]/, 'Include at least one number')
    .matches(/[^A-Za-z0-9]/, 'Include at least one special character')
    .required('Password is required'),
  bio: Yup.string().trim().max(255, 'Bio must be at most 255 characters'),
  is_private: Yup.boolean(),
});

const loginSchema = Yup.object({
  email: Yup.string()
    .trim()
    .email('Enter a valid email address')
    .required('Email address is required'),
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
        <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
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

export default function SoulmateAuth({ initialMode = 'login' }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const authLoading = useSelector(selectAuthLoading);
  const authError = useSelector(selectAuthError);

  const [selectedId, setSelectedId] = useState('ankita');
  const [mode, setMode] = useState(initialMode);
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [signupAvatarFile, setSignupAvatarFile] = useState(null);
  const [signupAvatarPreview, setSignupAvatarPreview] = useState('');
  const [signupAvatarError, setSignupAvatarError] = useState('');
  const signupAvatarInputRef = useRef(null);

  const redirectTarget = location.state?.from?.pathname || APP_ROUTES.FEED;

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    return () => {
      if (signupAvatarPreview) {
        URL.revokeObjectURL(signupAvatarPreview);
      }
    };
  }, [signupAvatarPreview]);

  useEffect(() => {
    return () => {
      dispatch(clearAuthError());
    };
  }, [dispatch]);

  const handleSignupAvatarChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validationMsg = validateAvatarFile(file);
    if (validationMsg) {
      setSignupAvatarError(validationMsg);
      return;
    }

    if (signupAvatarPreview) {
      URL.revokeObjectURL(signupAvatarPreview);
    }
    setSignupAvatarError('');
    setSignupAvatarFile(file);
    setSignupAvatarPreview(URL.createObjectURL(file));
  };

  const clearSignupAvatar = () => {
    if (signupAvatarPreview) {
      URL.revokeObjectURL(signupAvatarPreview);
    }
    setSignupAvatarFile(null);
    setSignupAvatarPreview('');
    setSignupAvatarError('');
  };

  const nodeMap = Object.fromEntries(nodes.map((node) => [node.id, node]));
  const selectedNode = nodeMap[selectedId] || nodeMap.ankita;
  const directConnectionsCount = edges.filter(
    ([a, b]) => a === selectedId || b === selectedId
  ).length;

  const signupFormik = useFormik({
    initialValues: {
      username: '',
      name: '',
      email: '',
      password: '',
      bio: '',
      is_private: false,
    },
    validationSchema: signupSchema,
    onSubmit: async (values, { setErrors }) => {
      const payload = {
        username: values.username.trim(),
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
        bio: values.bio.trim() || undefined,
        is_private: Boolean(values.is_private),
        ...(signupAvatarFile ? { avatarFile: signupAvatarFile } : {}),
      };

      const result = await dispatch(signupUser(payload));
      if (signupUser.fulfilled.match(result)) {
        dispatch(
          addNotification({
            text: `Welcome to Soulmate, ${payload.name}!`,
            type: 'success',
          })
        );
        navigate(redirectTarget, { replace: true });
      } else if (result.payload?.fieldErrors) {
        setErrors(result.payload.fieldErrors);
      }
    },
  });

  const loginFormik = useFormik({
    initialValues: {
      email: '',
      password: '',
    },
    validationSchema: loginSchema,
    onSubmit: async (values, { setErrors }) => {
      const payload = {
        email: values.email.trim(),
        password: values.password,
      };

      const result = await dispatch(loginUser(payload));
      if (loginUser.fulfilled.match(result)) {
        const displayName = result.payload?.user?.name || 'back';
        dispatch(
          addNotification({
            text: `Welcome ${displayName}! Session secured.`,
            type: 'success',
          })
        );
        navigate(redirectTarget, { replace: true });
      } else if (result.payload?.fieldErrors) {
        setErrors(result.payload.fieldErrors);
      }
    },
  });

  const switchMode = (nextMode) => {
    setMode(nextMode);
    dispatch(clearAuthError());
    if (nextMode === 'signup') {
      signupFormik.resetForm();
      navigate(APP_ROUTES.SIGNUP, { replace: true, state: location.state });
    } else {
      loginFormik.resetForm();
      navigate(APP_ROUTES.LOGIN, { replace: true, state: location.state });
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
      <NetworkBackdrop intensity="login" />

      <div className="sm-showcase">
        <div className="sm-network-stage">
          <svg className="sm-network-svg" viewBox="0 0 420 420">
            {edges.map(([sourceId, targetId]) => {
              const a = nodeMap[sourceId];
              const b = nodeMap[targetId];
              const isActive = selectedId === sourceId || selectedId === targetId;

              return (
                <line
                  key={`${sourceId}-${targetId}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  className={`sm-edge-line ${isActive ? 'is-active' : ''}`}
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
                className={`sm-node-card ${isSelected ? 'is-selected' : ''} ${
                  isConnected ? 'is-connected' : ''
                } ${!isSelected && !isConnected ? 'is-faded' : ''}`}
              >
                <CircleAvatar node={node} />
                <span className="sm-node-label">{node.name}</span>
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
            Connect with friends, share text posts, join interest groups, and chat
            in real time with secure cookie-based sessions.
          </p>
          <div className="sm-circle-pill" role="status">
            <span className="sm-circle-pill-dot" aria-hidden="true" />
            <span>
              Viewing {selectedNode.name}&apos;s circle • {directConnectionsCount} direct{' '}
              {directConnectionsCount === 1 ? 'connection' : 'connections'}
            </span>
          </div>
        </div>
      </div>

      <div className="sm-form-panel">
        <div className="sm-form-card">
          <div className="sm-form-wrapper">
          <div className="sm-auth-tabs" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`sm-auth-tab ${mode === 'login' ? 'is-active' : ''}`}
              onClick={() => switchMode('login')}
            >
              Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              className={`sm-auth-tab ${mode === 'signup' ? 'is-active' : ''}`}
              onClick={() => switchMode('signup')}
            >
              Sign Up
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

          {authError && (
            <div className="sm-status sm-status-error" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{authError}</span>
            </div>
          )}

          {mode === 'signup' ? (
            <form className="sm-form" onSubmit={signupFormik.handleSubmit} noValidate>
              <div className="sm-signup-avatar-picker">
                <UserAvatar
                  name={signupFormik.values.name || signupFormik.values.username || 'New Member'}
                  avatarUrl={signupAvatarPreview || null}
                  size={56}
                  ring
                />
                <div className="sm-signup-avatar-meta">
                  <input
                    ref={signupAvatarInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="sm-hidden-file-input"
                    onChange={handleSignupAvatarChange}
                  />
                  <div className="sm-signup-avatar-btns">
                    <button
                      type="button"
                      className="sm-signup-avatar-btn"
                      onClick={() => signupAvatarInputRef.current?.click()}
                    >
                      <Camera size={13} />
                      <span>{signupAvatarFile ? 'Change Avatar' : 'Upload Avatar'}</span>
                    </button>
                    {signupAvatarFile && (
                      <button
                        type="button"
                        className="sm-signup-avatar-clear"
                        aria-label="Remove chosen avatar"
                        onClick={clearSignupAvatar}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                  <span className="sm-signup-avatar-hint">
                    Optional profile avatar · Max {MAX_AVATAR_SIZE_MB} MB (JPG, PNG, WebP)
                  </span>
                  {signupAvatarError && (
                    <p className="sm-error-text" role="alert">
                      <AlertCircle size={12} aria-hidden="true" />
                      <span>{signupAvatarError}</span>
                    </p>
                  )}
                </div>
              </div>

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
                    className={`sm-has-icon ${
                      signupFormik.touched.username && signupFormik.errors.username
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
                    placeholder="Your full name"
                    autoComplete="name"
                    className={`sm-has-icon ${
                      signupFormik.touched.name && signupFormik.errors.name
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
                    placeholder="you@example.com"
                    autoComplete="email"
                    className={`sm-has-icon ${
                      signupFormik.touched.email && signupFormik.errors.email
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
                <label htmlFor="signup-bio">Bio (Optional)</label>
                <div className="sm-input-icon-wrap">
                  <FileText size={16} className="sm-input-icon" aria-hidden="true" />
                  <input
                    id="signup-bio"
                    name="bio"
                    type="text"
                    placeholder="Tell people a little about yourself"
                    className={`sm-has-icon ${
                      signupFormik.touched.bio && signupFormik.errors.bio
                        ? 'is-invalid'
                        : ''
                    }`}
                    value={signupFormik.values.bio}
                    onChange={signupFormik.handleChange}
                    onBlur={signupFormik.handleBlur}
                  />
                </div>
                {renderFieldError(signupFormik, 'bio')}
              </div>

              <div className="sm-field">
                <label htmlFor="signup-password">Password</label>
                <div className="sm-input-icon-wrap">
                  <Lock size={16} className="sm-input-icon" aria-hidden="true" />
                  <input
                    id="signup-password"
                    name="password"
                    type={showSignupPassword ? 'text' : 'password'}
                    placeholder="Create a strong password"
                    autoComplete="new-password"
                    className={`sm-has-icon sm-has-toggle ${
                      signupFormik.touched.password && signupFormik.errors.password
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

              <div className="sm-terms-row">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={signupFormik.values.is_private}
                  aria-label="Private account"
                  className={`sm-checkbox ${
                    signupFormik.values.is_private ? 'is-checked' : ''
                  }`}
                  onClick={() =>
                    signupFormik.setFieldValue(
                      'is_private',
                      !signupFormik.values.is_private
                    )
                  }
                >
                  {signupFormik.values.is_private ? '✓' : ''}
                </button>
                <span className="sm-terms-text">
                  Make my profile private (only approved connections see private details)
                </span>
              </div>

              <button
                type="submit"
                className="sm-submit-btn"
                disabled={signupFormik.isSubmitting || authLoading}
              >
                {signupFormik.isSubmitting || authLoading
                  ? 'Creating Account...'
                  : 'Create Account'}
              </button>
            </form>
          ) : (
            <form className="sm-form" onSubmit={loginFormik.handleSubmit} noValidate>
              <div className="sm-field">
                <label htmlFor="login-email">Email Address</label>
                <div className="sm-input-icon-wrap">
                  <Mail size={16} className="sm-input-icon" aria-hidden="true" />
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    placeholder="you@example.com"
                    autoComplete="email"
                    className={`sm-has-icon ${
                      loginFormik.touched.email && loginFormik.errors.email
                        ? 'is-invalid'
                        : ''
                    }`}
                    value={loginFormik.values.email}
                    onChange={loginFormik.handleChange}
                    onBlur={loginFormik.handleBlur}
                  />
                </div>
                {renderFieldError(loginFormik, 'email')}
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
                    className={`sm-has-icon sm-has-toggle ${
                      loginFormik.touched.password && loginFormik.errors.password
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
                disabled={loginFormik.isSubmitting || authLoading}
              >
                {loginFormik.isSubmitting || authLoading ? 'Signing In...' : 'Sign In'}
              </button>
            </form>
          )}
          </div>
        </div>
      </div>
    </div>
  );
}
