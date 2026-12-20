import {useEffect, useRef, useState} from 'preact/hooks';
import {createDecoder} from '../lib/qrscan';

/** Camera view that resolves the first QR read. The stream is stopped on unmount, on result and on error. */
export function Scanner({onResult, onClose, label = "Inquadra il QR dell'invito"}: {onResult: (text: string) => void; onClose: () => void; label?: string}) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let stopped = false;
    let timer = 0;
    const canvas = document.createElement('canvas');
    const stop = () => { stopped = true; clearTimeout(timer); stream?.getTracks().forEach(t => t.stop()); stream = null; };
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
        stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: 'environment'}, audio: false});
        if (stopped) { stop(); return; }
        const v = video.current!;
        v.srcObject = stream;
        await v.play();
        const decode = await createDecoder();
        const tick = async () => {
          if (stopped) return;
          try {
            const text = await decode(v, canvas);
            if (text && !stopped) { stop(); onResult(text); return; }
          } catch { /* keep scanning */ }
          timer = window.setTimeout(tick, 200);
        };
        tick();
      } catch (e) {
        stop();
        setError((e as Error)?.name === 'NotAllowedError'
          ? 'Permesso fotocamera negato. Puoi incollare il testo qui sotto.'
          : 'Fotocamera non disponibile. Puoi incollare il testo qui sotto.');
      }
    })();
    return stop;
  }, []);

  return (
    <div class="scanner">
      {error ? <p class="notice" role="alert">{error}</p> : (
        <video ref={video} muted playsInline aria-label={label} />
      )}
      <button type="button" class="secondary" onClick={onClose}>Chiudi fotocamera</button>
    </div>
  );
}
