/**
 * Renders live audio levels as a small bar-equalizer. Levels are plain
 * 0–1 numbers from useVoiceRecorder's AnalyserNode loop; each bar's
 * height is set inline so this stays CSS-transition-driven (no canvas),
 * and the global prefers-reduced-motion rule in index.css already
 * collapses the transition duration for anyone who needs that.
 */
export default function VoiceWaveform({ levels, maxHeight = 24 }) {
  return (
    <div className="voice-waveform" aria-hidden="true">
      {levels.map((level, i) => (
        <div
          key={i}
          className="voice-waveform-bar"
          style={{ height: `${Math.max(4, level * maxHeight)}px` }}
        />
      ))}
    </div>
  );
}
