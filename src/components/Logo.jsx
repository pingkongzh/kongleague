import { useState } from 'react';

export function PingkongLogo({ className = 'h-12 w-12', accentHead = false, animated = false }) {
  const [burst, setBurst] = useState(false);

  const triggerBurst = () => {
    if (!animated) return;
    setBurst(false);
    requestAnimationFrame(() => setBurst(true));
  };

  return (
    <>
      {animated && (
        <style>{`
          @keyframes pingkongPowerStance {
            0%, 100% { transform: translateY(0px) scale(1, 1); }
            45% { transform: translateY(-7px) scale(1.035, 1.045); }
            75% { transform: translateY(2px) scale(1.02, 0.985); }
          }
          @keyframes pingkongHeadAssert {
            0%, 100% { transform: rotate(0deg) translate(0px, 0px); }
            30% { transform: rotate(-7deg) translate(-1.5px, -2px); }
            65% { transform: rotate(4deg) translate(1px, 1.5px); }
          }
          @keyframes pingkongBurstPop {
            0% { transform: scale(1); }
            30% { transform: scale(1.16) rotate(-4deg); }
            60% { transform: scale(0.95) rotate(2deg); }
            100% { transform: scale(1) rotate(0deg); }
          }
          .pk-logo-stance {
            transform-origin: 50px 96px;
            animation: pingkongPowerStance 2.8s cubic-bezier(0.37, 0, 0.63, 1) infinite;
          }
          .pk-logo-head {
            transform-origin: 32px 30px;
            animation: pingkongHeadAssert 2.8s cubic-bezier(0.37, 0, 0.63, 1) infinite;
          }
          .pk-logo-burst {
            animation: pingkongBurstPop 0.55s cubic-bezier(0.22, 1, 0.36, 1);
          }
        `}</style>
      )}
      <div
        onClick={triggerBurst}
        onMouseEnter={triggerBurst}
        className={`relative inline-flex flex-col items-center justify-center ${
          animated ? 'cursor-pointer select-none' : ''
        } ${burst ? 'pk-logo-burst' : ''}`}
      >
        <svg
          viewBox="0 0 100 102"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`${className} ${animated ? 'pk-logo-stance' : ''}`}
          aria-label="PINGKONG Logo"
        >
          <polygon
            className={animated ? 'pk-logo-head' : ''}
            points="24.2,3.4 39.8,14.8 24.4,44.0 14.8,37.2 17.6,23.6 14.6,20.0"
            fill={accentHead ? '#DE754B' : 'currentColor'}
          />
          <polygon points="42.4,15.6 56.0,21.0 32.8,96.6 4.0,96.6" fill="currentColor" />
          <polygon points="40.6,72.4 49.4,74.8 47.0,96.6 35.6,96.6" fill="currentColor" />
          <polygon points="56.6,31.2 66.8,54.6 78.6,56.6 64.0,74.8 42.0,69.6" fill="currentColor" />
          <polygon points="80.8,58.8 92.6,68.2 78.4,84.4 81.4,96.6 71.8,96.6 66.2,78.0" fill="currentColor" />
          <polygon points="93.2,71.4 96.4,96.6 88.2,96.6 81.6,84.6" fill="currentColor" />
        </svg>
      </div>
    </>
  );
}

export function PingkongFullLogo({ className = 'w-56', customSrc = '' }) {
  if (customSrc) {
    return (
      <img
        src={customSrc}
        alt="PINGKONG Signet"
        className={`${className} h-auto object-contain select-none`}
      />
    );
  }

  return (
    <div className={`${className} inline-flex items-center justify-center text-[#DE754B]`}>
      <PingkongLogo className="h-auto w-full" accentHead={false} animated={true} />
    </div>
  );
}
