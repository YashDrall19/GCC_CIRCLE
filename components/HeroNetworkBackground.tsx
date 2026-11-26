import Image from 'next/image';

const routes = [
  { path: 'M 900 500 Q 1055 250 1274 537', duration: '5.2s', delay: '0s' },
  { path: 'M 1063 378 Q 1180 260 1274 537', duration: '4.4s', delay: '1.1s' },
  { path: 'M 1160 450 Q 1215 430 1274 537', duration: '3.2s', delay: '2s' },
  { path: 'M 1274 537 Q 1320 620 1360 630', duration: '3.8s', delay: '.7s' },
  { path: 'M 1274 537 Q 1410 270 1490 392', duration: '5s', delay: '1.8s' },
  { path: 'M 1274 537 Q 1410 580 1480 685', duration: '4.7s', delay: '2.6s' },
];

const nodes = [
  [900, 500],
  [1063, 378],
  [1160, 450],
  [1274, 537],
  [1360, 630],
  [1490, 392],
  [1480, 685],
];

export default function HeroNetworkBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <Image
        src="/images/hero-earth-network.svg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover"
      />
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <filter id="hero-route-glow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <g stroke="#86cfff" strokeOpacity=".52" strokeWidth="1.6">
          {routes.map(({ path }) => <path key={path} d={path} />)}
        </g>
        <g fill="#eaf8ff">
          {nodes.map(([cx, cy], index) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={index === 3 ? 4 : 3}>
              <animate
                attributeName="r"
                values={index === 3 ? '4;6;4' : '3;4.5;3'}
                dur={`${2.2 + index * 0.18}s`}
                repeatCount="indefinite"
              />
              <animate
                attributeName="opacity"
                values=".72;1;.72"
                dur={`${2.2 + index * 0.18}s`}
                repeatCount="indefinite"
              />
            </circle>
          ))}
        </g>
        <g fill="#fff" filter="url(#hero-route-glow)">
          {routes.map(({ path, duration, delay }) => (
            <circle key={path} r="4">
              <animateMotion path={path} dur={duration} begin={delay} repeatCount="indefinite" />
            </circle>
          ))}
        </g>
      </svg>
    </div>
  );
}
