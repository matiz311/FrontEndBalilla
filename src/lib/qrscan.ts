// QR decoding: BarcodeDetector where the browser exposes it (Chrome on Android), otherwise jsQR, loaded on demand
// (Safari on iPhone). Both read frames of the same camera stream.

interface Detector {detect(source: CanvasImageSource): Promise<Array<{rawValue: string}>>}
declare global { interface Window {BarcodeDetector?: {new (o: {formats: string[]}): Detector; getSupportedFormats(): Promise<string[]>}} }

export type Decoder = (video: HTMLVideoElement, canvas: HTMLCanvasElement) => Promise<string | null>;

export async function createDecoder(): Promise<Decoder> {
  const Native = window.BarcodeDetector;
  if (Native) {
    try {
      if ((await Native.getSupportedFormats()).includes('qr_code')) {
        const detector = new Native({formats: ['qr_code']});
        return async video => (await detector.detect(video))[0]?.rawValue ?? null;
      }
    } catch { /* fall back to jsQR */ }
  }
  const {default: jsQR} = await import('jsqr');
  return async (video, canvas) => {
    const w = video.videoWidth, h = video.videoHeight;
    if (!w || !h) return null;
    const scale = Math.min(1, 640 / Math.max(w, h));
    canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext('2d', {willReadFrequently: true});
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return jsQR(img.data, img.width, img.height, {inversionAttempts: 'dontInvert'})?.data ?? null;
  };
}
