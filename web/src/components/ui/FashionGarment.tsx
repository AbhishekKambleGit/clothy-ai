import React, { useId } from 'react';

export const FashionGarment: React.FC<{ color: string; label: string }> = ({ color, label }) => {
  const id = useId();
  return (
    <svg viewBox="0 0 280 320" role="img" aria-label={label}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#FFFFFF" stopOpacity=".45" />
          <stop offset=".5" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="1" stopColor="#665A44" stopOpacity=".18" />
        </linearGradient>
      </defs>
      <ellipse cx="140" cy="288" rx="76" ry="7" fill="#796C50" opacity=".08" />
      <g stroke="#817C68" strokeWidth="1.1" strokeLinejoin="round">
        <path d="M91 54 119 44 161 44 189 54 230 98 211 202 184 196 181 279Q140 289 99 279L96 196 69 202 50 98Z" fill={color} />
        <path d="M91 54 119 44 161 44 189 54 230 98 211 202 184 196 181 279Q140 289 99 279L96 196 69 202 50 98Z" fill={`url(#${id})`} stroke="none" />
        <path d="m119 44 21 31 21-31-5 39-16-9-16 9Z" fill={color} />
        <path d="M140 76v207M91 58l5 138m93-138-5 138M155 109h23v28q-11 8-23 0Z" fill="none" opacity=".55" />
        <path d="m71 191 25-6m88 0 29 6M106 153l-3 89m70-71 4 74" fill="none" opacity=".25" />
        {[98, 125, 152, 179, 206, 233, 260].map(y => <circle key={y} cx="140" cy={y} r="1.6" fill="#FFFDF7" stroke="none" />)}
      </g>
    </svg>
  );
};
