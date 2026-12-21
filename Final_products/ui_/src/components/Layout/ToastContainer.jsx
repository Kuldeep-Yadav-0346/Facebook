import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { dismissToast } from '../../store/slices/uiSlice';

export default function ToastContainer() {
  const dispatch = useDispatch();
  const toasts = useSelector((state) => state.ui.toasts);

  useEffect(() => {
    if (toasts.length === 0) return undefined;
    const timers = toasts.map((toast) =>
      setTimeout(() => {
        dispatch(dismissToast(toast.id));
      }, 4000)
    );
    return () => timers.forEach(clearTimeout);
  }, [toasts, dispatch]);

  if (toasts.length === 0) return null;

  return (
    <div className="sm-toast-stack" role="status" aria-live="polite">
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'error'
            ? AlertCircle
            : toast.type === 'success'
            ? CheckCircle2
            : Info;
        return (
          <div key={toast.id} className={`sm-toast is-${toast.type || 'info'}`}>
            <Icon size={16} aria-hidden="true" />
            <span>{toast.text}</span>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => dispatch(dismissToast(toast.id))}
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
