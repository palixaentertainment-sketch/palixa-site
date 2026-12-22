export default function ChristmasHomepageBanner() {
  return (
    <>
      <div className="px-xmas" aria-label="Merry Christmas">
        <svg className="px-left" viewBox="0 0 70 78" aria-hidden="true">
          <defs>
            <radialGradient id="pxT" cx=".35" cy=".3" r=".8">
              <stop offset="0" stopColor="#c9fbff" />
              <stop offset=".45" stopColor="#14b8c4" />
              <stop offset="1" stopColor="#055a66" />
            </radialGradient>
            <radialGradient id="pxL" cx=".35" cy=".3" r=".8">
              <stop offset="0" stopColor="#f4efff" />
              <stop offset=".45" stopColor="#a78bfa" />
              <stop offset="1" stopColor="#4c1d95" />
            </radialGradient>
          </defs>
          <path d="M24 0V20M52 0V8" stroke="#d9ccff" />
          <g fill="#000" opacity=".22">
            <circle cx="27" cy="37" r="13" /><circle cx="55" cy="21" r="9" />
          </g>
          <g fill="#e9e4ff"><rect x="21" y="17" width="6" height="5" /><rect x="49" y="5" width="6" height="5" /></g>
          <circle cx="24" cy="33" r="13" fill="url(#pxT)" />
          <circle cx="52" cy="17" r="9" fill="url(#pxL)" />
          <g fill="#fff" opacity=".85">
            <circle cx="19" cy="28" r="2.5" /><circle cx="49" cy="14" r="1.8" />
          </g>
        </svg>

        <svg className="px-right" viewBox="292 0 70 78" aria-hidden="true">
          <path d="M338 0V22M310 0V9" stroke="#d9ccff" />
          <g fill="#000" opacity=".22">
            <circle cx="341" cy="39" r="13" /><circle cx="313" cy="22" r="9" />
          </g>
          <g fill="#e9e4ff"><rect x="335" y="19" width="6" height="5" /><rect x="307" y="6" width="6" height="5" /></g>
          <circle cx="338" cy="35" r="13" fill="url(#pxL)" />
          <circle cx="310" cy="18" r="9" fill="url(#pxT)" />
          <g fill="#fff" opacity=".85">
            <circle cx="333" cy="30" r="2.5" /><circle cx="307" cy="15" r="1.8" />
          </g>
        </svg>

        <div className="px-title">Merry Christmas</div>
        <div className="px-sub">from all of us at Palixia</div>
        <i style={{ left: '6%' }}>❄</i><i style={{ left: '22%', animationDelay: '-3s' }}>❄</i>
        <i style={{ left: '78%', animationDelay: '-1s' }}>❄</i><i style={{ left: '93%', animationDelay: '-4s' }}>❄</i>
      </div>

      <style jsx global>{`
        .px-xmas {
          position: relative;
          overflow: hidden;
          margin: 10px 14px 0;
          height: 78px;
          border-radius: 16px;
          text-align: center;
          color: #fff;
          background: radial-gradient(ellipse at 50% 0, #7c3aed, #3b1089 70%, #24095c);
          box-shadow: 0 8px 18px rgba(0,0,0,.55), inset 0 1px 0 rgba(255,255,255,.3), inset 0 -8px 16px rgba(0,0,0,.3);
        }
        .px-xmas svg { position: absolute; top: 0; width: 70px; height: 78px; }
        .px-left { left: 0; }
        .px-right { right: 0; }
        .px-title {
          position: relative;
          padding-top: 15px;
          font: italic 700 24px Georgia, serif;
          text-shadow: 0 2px 3px rgba(0,0,0,.5), 0 0 14px rgba(196,181,253,.8);
        }
        .px-sub { position: relative; font-size: 12px; color: #ddd0ff; margin-top: 2px; }
        .px-xmas i {
          position: absolute;
          top: -12px;
          font-size: 10px;
          font-style: normal;
          pointer-events: none;
          animation: px-fall 6s linear infinite;
        }
        @keyframes px-fall {
          0% { opacity: .7; }
          60% { opacity: .5; }
          100% { transform: translateY(58px); opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) { .px-xmas i { display: none; } }

        :root[data-theme="light"] .px-xmas {
          color: #3b1089;
          background: radial-gradient(ellipse at 50% 0, #fff, #ede7ff 70%, #ddd0ff);
          box-shadow: 0 6px 14px rgba(76,19,184,.18), inset 0 0 0 1px #c4b5fd;
        }
        :root[data-theme="light"] .px-title { text-shadow: 0 1px 2px rgba(76,19,184,.2); }
        :root[data-theme="light"] .px-sub { color: #5b21b6; }
        :root[data-theme="light"] .px-xmas path { stroke: #7c3aed; }
        :root[data-theme="light"] .px-xmas i { color: #8b5cf6; }
      `}</style>
    </>
  );
}
