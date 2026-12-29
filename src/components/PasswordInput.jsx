import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/**
 * Password input with a press-and-hold eye button to temporarily reveal the password.
 */
export default function PasswordInput({ className = '', ...props }) {
  const [show, setShow] = useState(false);

  const reveal = () => setShow(true);
  const hide = () => setShow(false);

  return (
    <div className="relative">
      <input
        {...props}
        type={show ? 'text' : 'password'}
        className={`input-field pr-10 ${className}`.trim()}
      />
      <button
        type="button"
        onPointerDown={reveal}
        onPointerUp={hide}
        onPointerLeave={hide}
        onPointerCancel={hide}
        onBlur={hide}
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') reveal();
        }}
        onKeyUp={hide}
        aria-label="Hold to show password"
        title="Hold to show password"
        className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors select-none"
      >
        {show ? <Eye className="w-4 h-4 text-indigo-600" /> : <EyeOff className="w-4 h-4" />}
      </button>
    </div>
  );
}
