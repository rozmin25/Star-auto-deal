// Minimal decorative automotive line art for the homepage hero.
// Kept intentionally understated so the real inventory photos remain the focus.
export function HeroArt({ className }: { className?: string }) {
  return (
    <div className={className} aria-hidden="true">
      <svg viewBox="0 0 640 360" className="h-auto w-full" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="heroGold" x1="120" y1="90" x2="530" y2="300" gradientUnits="userSpaceOnUse">
            <stop stopColor="#D8C39A" />
            <stop offset="1" stopColor="#A98B59" />
          </linearGradient>
          <linearGradient id="heroInk" x1="120" y1="180" x2="520" y2="260" gradientUnits="userSpaceOnUse">
            <stop stopColor="#343434" />
            <stop offset="1" stopColor="#77736C" />
          </linearGradient>
        </defs>
        <circle cx="320" cy="177" r="145" stroke="url(#heroGold)" strokeOpacity=".22" strokeWidth="1.2" />
        <circle cx="320" cy="177" r="124" stroke="url(#heroGold)" strokeOpacity=".14" strokeDasharray="2 9" />
        <path d="M119 249.5H521" stroke="url(#heroGold)" strokeOpacity=".38" strokeWidth="1.4" />
        <path d="M168 227.5C177 218 190 212 207 208L258 195C278 168 302 151 337 148C376 145 408 155 434 178L472 190C492 196 503 207 507 224L510 238C511 244 507 249 500 249H475C472 226 454 210 431 210C408 210 390 226 387 249H256C253 226 235 210 212 210C189 210 171 226 168 249H153C145 249 141 243 144 235L148 230" stroke="url(#heroInk)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M270 192L286 174C300 160 318 154 340 154C367 154 389 162 409 181L421 192H270Z" stroke="url(#heroGold)" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M345 155V192M267 197H424" stroke="url(#heroGold)" strokeOpacity=".6" strokeWidth="1.2" />
        <circle cx="212" cy="249" r="24" fill="#F7F5F0" stroke="url(#heroGold)" strokeWidth="2" />
        <circle cx="212" cy="249" r="9" stroke="#77736C" strokeOpacity=".65" strokeWidth="1.4" />
        <circle cx="431" cy="249" r="24" fill="#F7F5F0" stroke="url(#heroGold)" strokeWidth="2" />
        <circle cx="431" cy="249" r="9" stroke="#77736C" strokeOpacity=".65" strokeWidth="1.4" />
        <path d="M320 38L324.5 51.5L338 56L324.5 60.5L320 74L315.5 60.5L302 56L315.5 51.5L320 38Z" fill="url(#heroGold)" />
        <path d="M320 86V112" stroke="url(#heroGold)" strokeOpacity=".55" strokeWidth="1.2" />
        <path d="M240 292H400" stroke="url(#heroGold)" strokeOpacity=".45" strokeWidth="1.2" />
        <path d="M274 305H366" stroke="url(#heroGold)" strokeOpacity=".22" strokeWidth="1.2" />
      </svg>
    </div>
  );
}
