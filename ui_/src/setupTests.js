// jest-dom adds custom jest matchers for asserting on DOM nodes.
import '@testing-library/jest-dom';

// CRA 5's Jest 27 cannot parse `import.meta.hot` inside react-router v8 SSR bundles.
// Provide a lightweight in-memory router mock for Jest unit tests.
jest.mock('react-router', () => {
  const React = require('react');
  const RouterCtx = React.createContext({ pathname: '/', state: null, navigate: () => {} });
  const OutletCtx = React.createContext(null);

  const MemoryRouter = ({ initialEntries = ['/'], children }) => {
    const [loc, setLoc] = React.useState({ pathname: initialEntries[0] || '/', state: null });
    const navigate = React.useCallback((to, opts = {}) => {
      setLoc({
        pathname: typeof to === 'string' ? to : to.pathname || '/',
        state: opts.state || null,
      });
    }, []);
    return React.createElement(RouterCtx.Provider, { value: { ...loc, navigate } }, children);
  };

  const matchRoute = (pattern, pathname) => {
    if (!pattern || pattern === '*') return true;
    if (pattern === pathname) return true;
    const paramMatch = pattern.replace(/:[^/]+/g, '[^/]+');
    return new RegExp(`^${paramMatch}$`).test(pathname);
  };

  const Outlet = () => React.useContext(OutletCtx);

  const renderNodeList = (children, pathname) => {
    const arr = React.Children.toArray(children);
    for (const child of arr) {
      if (!React.isValidElement(child)) continue;
      if (child.props.path === undefined) {
        const outletContent = renderNodeList(child.props.children, pathname);
        if (outletContent !== null) {
          return React.createElement(
            OutletCtx.Provider,
            { value: outletContent },
            child.props.element || React.createElement(Outlet)
          );
        }
      } else if (matchRoute(child.props.path, pathname)) {
        return child.props.element || null;
      }
    }
    return null;
  };

  const Routes = ({ children }) => {
    const { pathname } = React.useContext(RouterCtx);
    return renderNodeList(children, pathname);
  };

  const Route = ({ element }) => element || null;
  const Navigate = ({ to }) => {
    const { navigate } = React.useContext(RouterCtx);
    React.useEffect(() => {
      navigate(to, { replace: true });
    }, [to, navigate]);
    return null;
  };

  return {
    BrowserRouter: MemoryRouter,
    MemoryRouter,
    Routes,
    Route,
    Outlet,
    Navigate,
    useNavigate: () => React.useContext(RouterCtx).navigate,
    useLocation: () => {
      const { pathname, state } = React.useContext(RouterCtx);
      return { pathname, state };
    },
    useParams: () => ({}),
  };
});
