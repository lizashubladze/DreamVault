import type { CSSProperties } from 'react';

interface StarSpec {
  left: string;
  top: string;
  size: number;
  color: string;
  duration: string;
  delay: string;
}

const STARS: StarSpec[] = [
  { left: '4%', top: '6%', size: 2, color: '#f5f2ff', duration: '3.6s', delay: '0s' },
  { left: '12%', top: '14%', size: 3, color: '#9EDFFF', duration: '4.4s', delay: '0.8s' },
  { left: '21%', top: '4%', size: 2, color: '#F2B8E5', duration: '5.1s', delay: '1.2s' },
  { left: '34%', top: '11%', size: 1.5, color: '#f5f2ff', duration: '3.2s', delay: '0.4s' },
  { left: '47%', top: '5%', size: 2.5, color: '#B99AFF', duration: '4.8s', delay: '1.6s' },
  { left: '58%', top: '13%', size: 2, color: '#9EDFFF', duration: '3.9s', delay: '0.2s' },
  { left: '69%', top: '7%', size: 3, color: '#f5f2ff', duration: '5.4s', delay: '1.1s' },
  { left: '78%', top: '16%', size: 2, color: '#F2B8E5', duration: '4.2s', delay: '0.6s' },
  { left: '89%', top: '8%', size: 2.5, color: '#9EDFFF', duration: '4.6s', delay: '1.8s' },
  { left: '95%', top: '19%', size: 1.5, color: '#f5f2ff', duration: '3.7s', delay: '0.9s' },
  { left: '8%', top: '31%', size: 2, color: '#B99AFF', duration: '5.0s', delay: '1.5s' },
  { left: '16%', top: '42%', size: 1.5, color: '#f5f2ff', duration: '3.5s', delay: '0.3s' },
  { left: '86%', top: '35%', size: 2, color: '#F2B8E5', duration: '4.9s', delay: '0.7s' },
  { left: '93%', top: '48%', size: 2.5, color: '#9EDFFF', duration: '4.1s', delay: '1.4s' },
  { left: '5%', top: '63%', size: 2.5, color: '#9EDFFF', duration: '4.5s', delay: '0.5s' },
  { left: '19%', top: '71%', size: 1.5, color: '#F2B8E5', duration: '3.8s', delay: '1.3s' },
  { left: '76%', top: '68%', size: 2, color: '#B99AFF', duration: '5.2s', delay: '0.2s' },
  { left: '90%', top: '74%', size: 2.5, color: '#f5f2ff', duration: '4.0s', delay: '1.7s' },
  { left: '11%', top: '88%', size: 2, color: '#F2B8E5', duration: '4.7s', delay: '0.9s' },
  { left: '42%', top: '84%', size: 2, color: '#9EDFFF', duration: '3.6s', delay: '1.1s' },
  { left: '66%', top: '91%', size: 2.5, color: '#B99AFF', duration: '4.3s', delay: '0.4s' },
  { left: '84%', top: '89%', size: 1.5, color: '#f5f2ff', duration: '5.3s', delay: '1.9s' },
];

export function StarfieldBackdrop() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Subtle drifting atmospheric clouds */}
      <div
        className="absolute -left-32 top-24 h-96 w-96 rounded-full opacity-25 blur-3xl"
        style={{ background: 'radial-gradient(circle, #7251B5 0%, transparent 70%)' }}
      />
      <div
        className="absolute -right-28 top-[32%] h-[28rem] w-[28rem] rounded-full opacity-20 blur-3xl"
        style={{ background: 'radial-gradient(circle, #F2B8E5 0%, transparent 70%)' }}
      />
      <div
        className="absolute left-[18%] bottom-[14%] h-80 w-80 rounded-full opacity-18 blur-3xl"
        style={{ background: 'radial-gradient(circle, #9EDFFF 0%, transparent 70%)' }}
      />

      {/* Twinkling starfield */}
      {STARS.map((star, idx) => {
        const style: CSSProperties = {
          left: star.left,
          top: star.top,
          width: `${star.size}px`,
          height: `${star.size}px`,
          backgroundColor: star.color,
          boxShadow: `0 0 ${star.size * 3.5}px ${star.color}`,
          ['--dv-dur' as string]: star.duration,
          ['--dv-delay' as string]: star.delay,
        };
        return (
          <span
            key={idx}
            className="dv-star-twinkle absolute rounded-full"
            style={style}
          />
        );
      })}
    </div>
  );
}
