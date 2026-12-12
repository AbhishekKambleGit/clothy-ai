import React from 'react';

export const Brand: React.FC<{ admin?: boolean }> = ({ admin = false }) => (
  <span className="brand" aria-label={admin ? 'Clothy AI Store Studio' : 'Clothy AI home'}>
    <svg className="brand-mark" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect x="1" y="1" width="46" height="46" rx="16" fill="#FBEAE1" />
      <path d="M32 14a14 14 0 1 0 0 20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M27 16c-5-2-10 2-10 8s5 10 10 8M31 20v8m-4-4h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
    <span className="brand-wordmark">clothy<span className="brand-ai">AI</span><small>{admin ? 'STORE STUDIO' : 'THE PERSONAL STYLE STUDIO'}</small></span>
  </span>
);
