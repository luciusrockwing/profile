import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-transparent text-slate-50 flex flex-col items-center justify-center p-4 font-sans">
      <div className="max-w-md w-full p-7 rounded-[20px] bg-[#0b1426]/75 backdrop-blur-xl border border-white/10 shadow-[0_20px_56px_rgba(0,0,0,0.58)] text-center space-y-4">
        <span className="font-sans text-[11px] font-semibold text-white/60 tracking-wider uppercase block">
          404 · Not found
        </span>
        <h1 className="text-2xl font-light tracking-tight text-white">
          Dossier unavailable
        </h1>
        <p className="text-sm text-white/75 leading-relaxed">
          The requested intelligence record or endpoint does not exist in this workspace.
        </p>
        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            Return to Entity Graph
          </Link>
        </div>
      </div>
    </div>
  );
}
