export default function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-teal-500 text-white shadow-sm shadow-blue-600/30">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path
            d="M2 12h4l2-7 4 14 2-7h8"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="text-[1.05rem] font-semibold tracking-tight text-slate-900">
        CarePulse <span className="font-normal text-slate-500">Twin</span>
      </span>
    </span>
  );
}
