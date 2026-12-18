import type { ToastMessage } from '../types/inspira';
import { Icon } from './Icon';

interface ToastStackProps {
  toasts: ToastMessage[];
}

export function ToastStack({ toasts }: ToastStackProps) {
  return (
    <div className="toasts" aria-live="polite" aria-atomic="true">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast ${toast.kind === 'warn' ? 'warn' : ''}`}>
          <Icon name={toast.kind === 'warn' ? 'alert' : 'check'} />
          <span>{toast.text}</span>
        </div>
      ))}
    </div>
  );
}
