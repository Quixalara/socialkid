export function TypingIndicator({ visible }: { visible: boolean }) {
  if (!visible) {
    return null;
  }

  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-4 py-2 text-xs text-slate-300 backdrop-blur-md">
      <span>en train d'ecrire</span>
      <span className="flex gap-1">
        <span className="h-2 w-2 animate-pulseSoft rounded-full bg-cyan-300" />
        <span className="h-2 w-2 animate-pulseSoft rounded-full bg-cyan-300 [animation-delay:120ms]" />
        <span className="h-2 w-2 animate-pulseSoft rounded-full bg-cyan-300 [animation-delay:240ms]" />
      </span>
    </div>
  );
}
