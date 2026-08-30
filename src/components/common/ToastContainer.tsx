import React, { useState, useEffect } from 'react';
import { ToastMessage, SmsLog } from '../../types';

let toastCounter = 0;
const generateToastId = (): string => {
  toastCounter = (toastCounter + 1) % 1000000;
  return `toast-${Date.now()}-${toastCounter}-${Math.random().toString(36).slice(2, 7)}`;
};

export const ToastContainer: React.FC = () => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const handleSms = (e: CustomEvent<SmsLog>) => {
      const log = e.detail;
      const id = generateToastId();
      const newToast: ToastMessage = {
        id,
        type: 'sms',
        title: `📲 [SMS Simülasyonu] -> ${log.recipient_name} (${log.recipient_phone})`,
        message: log.message,
        duration: 7000
      };
      setToasts(prev => [newToast, ...prev]);

      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id));
      }, 7000);
    };

    const handleCustomToast = (e: CustomEvent<ToastMessage>) => {
      const item = e.detail;
      const id = item.id || generateToastId();
      setToasts(prev => [{ ...item, id }, ...prev]);

      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id));
      }, item.duration || 4000);
    };

    window.addEventListener('akademik-sms-sent' as any, handleSms);
    window.addEventListener('akademik-toast' as any, handleCustomToast);

    return () => {
      window.removeEventListener('akademik-sms-sent' as any, handleSms);
      window.removeEventListener('akademik-toast' as any, handleCustomToast);
    };
  }, []);

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-3 max-w-md w-full pointer-events-none no-print">
      {toasts.map(toast => (
        <div
          key={toast.id}
          className={`pointer-events-auto rounded-xl p-4 shadow-xl border backdrop-blur-md transition-all duration-300 transform translate-y-0 ${
            toast.type === 'sms'
              ? 'bg-[#091426]/95 text-white border-blue-500/40 shadow-blue-900/30'
              : toast.type === 'error'
              ? 'bg-rose-900/95 text-white border-rose-500/40 shadow-rose-900/30'
              : 'bg-white text-slate-800 border-slate-200 shadow-slate-300/50'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-blue-400 text-xl">
                {toast.type === 'sms' ? 'sms' : toast.type === 'error' ? 'error' : 'check_circle'}
              </span>
              <h4 className="font-semibold text-xs tracking-wide uppercase">
                {toast.title}
              </h4>
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              className="text-slate-400 hover:text-white text-xs p-1"
            >
              ✕
            </button>
          </div>
          <p className="mt-1.5 text-xs text-slate-300 leading-relaxed font-mono">
            {toast.message}
          </p>
        </div>
      ))}
    </div>
  );
};

export const showToast = (title: string, message: string, type: 'success' | 'error' | 'info' = 'success') => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('akademik-toast', {
      detail: { title, message, type, id: generateToastId() }
    }));
  }
};
