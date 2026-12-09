import React, { useEffect, useRef } from 'react';
import { Lock, X } from 'lucide-react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'primary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'default',
  size = 'md',
  className = '',
  type = 'button',
  ...rest
}) => (
  <button
    type={type}
    className={`ui-btn ui-btn--${variant} ui-btn--${size} ${className}`.trim()}
    {...rest}
  />
);

export const Card: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className = '',
  ...rest
}) => <div className={`ui-card ${className}`.trim()} {...rest} />;

export const Tag: React.FC<React.HTMLAttributes<HTMLSpanElement>> = ({
  className = '',
  ...rest
}) => <span className={`ui-tag ${className}`.trim()} {...rest} />;

export const ProgressBar: React.FC<{
  percent: number;
  color?: string;
  label?: string;
  height?: number;
}> = ({ percent, color = 'var(--accent-info)', label, height = 10 }) => {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, width: '100%' }}>
      {label && <span className="ui-progress__label">{label}</span>}
      <div className="ui-progress" style={{ height }}>
        <div
          className="ui-progress__fill"
          style={{ width: `${clamped}%`, background: color }}
        />
      </div>
    </div>
  );
};

export const ScrollArea: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className = '',
  ...rest
}) => <div className={`ui-scroll-area ${className}`.trim()} {...rest} />;

export const LockedState: React.FC<{
  title: string;
  requirement: string;
  action?: React.ReactNode;
}> = ({ title, requirement, action }) => (
  <div className="ui-locked-state">
    <Lock size={18} aria-hidden="true" />
    <strong>{title}</strong>
    <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
      {requirement}
    </span>
    {action}
  </div>
);

interface ModalProps {
  title: React.ReactNode;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg';
  onClose: () => void;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  title,
  subtitle,
  size = 'md',
  onClose,
  children,
}) => {
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    boxRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      prevFocus?.focus?.();
    };
  }, [onClose]);

  return (
    <div
      className="ui-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={boxRef}
        className={`ui-modal-box ui-modal-box--${size}`}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
      >
        <div className="ui-modal-header">
          <div>
            <h2 style={{ margin: 0, fontSize: 'var(--text-md)', fontWeight: 800 }}>
              {title}
            </h2>
            {subtitle && (
              <p
                style={{
                  margin: '2px 0 0',
                  fontSize: 'var(--text-xs)',
                  color: 'var(--text-muted)',
                }}
              >
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            className="ui-modal-close"
            onClick={onClose}
            aria-label="Fechar janela"
          >
            <X size={16} />
          </button>
        </div>
        <div className="ui-modal-body">{children}</div>
      </div>
    </div>
  );
};
