import { isSafeAssetFilename } from './input-scrubber';

export interface LoadedMp3 {
  filename: string;
  buffer: ArrayBuffer;
  dataUrl: string;
  blobUrl: string;
  contentType: string;
}

const AUDIO_PREFIX = '/phrases/audio/';

export function getSafeAudioFilename(audioUrl: string | undefined): string | null {
  if (!audioUrl || !audioUrl.startsWith(AUDIO_PREFIX)) {
    return null;
  }
  const name = audioUrl.slice(AUDIO_PREFIX.length);
  return isSafeAssetFilename(name, ['.mp3']) ? name : null;
}

export function isValidMp3Bytes(buffer: ArrayBuffer): boolean {
  const bytes = new Uint8Array(buffer);
  if (bytes.length < 4) {
    return false;
  }
  // ID3v2 tag header ("ID3")
  if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) {
    return true;
  }
  // Raw MPEG audio frame sync (11 set bits)
  return bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0;
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    chunks.push(String.fromCharCode(...slice));
  }
  return btoa(chunks.join(''));
}

export async function fetchVerifiedMp3(audioUrl: string): Promise<LoadedMp3> {
  const filename = getSafeAudioFilename(audioUrl);
  if (!filename) {
    throw new Error('Invalid audio file path.');
  }

  // Resolve against document.baseURI so both "/" and subpath deployments work.
  const resolvedUrl = new URL(`phrases/audio/${filename}`, document.baseURI).href;
  const res = await fetch(resolvedUrl, { credentials: 'same-origin' });
  const contentType = res.headers.get('content-type') || 'unknown';

  if (!res.ok) {
    throw new Error(`Could not load audio (HTTP ${res.status}).`);
  }

  const buffer = await res.arrayBuffer();
  if (buffer.byteLength === 0) {
    throw new Error('Audio file is empty.');
  }

  if (!isValidMp3Bytes(buffer)) {
    throw new Error(
      `Expected MP3 audio but received ${contentType} (${buffer.byteLength} bytes).`
    );
  }

  const blob = new Blob([buffer], { type: 'audio/mpeg' });
  const blobUrl = URL.createObjectURL(blob);
  const dataUrl = `data:audio/mpeg;base64,${arrayBufferToBase64(buffer)}`;

  return {
    filename,
    buffer,
    dataUrl,
    blobUrl,
    contentType,
  };
}

export function describeMediaError(el: HTMLAudioElement | null): string {
  const err = el?.error;
  if (!err) {
    return 'unknown media error';
  }
  switch (err.code) {
    case MediaError.MEDIA_ERR_ABORTED:
      return 'code 1: aborted';
    case MediaError.MEDIA_ERR_NETWORK:
      return 'code 2: network error';
    case MediaError.MEDIA_ERR_DECODE:
      return 'code 3: decode error';
    case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
      return 'code 4: source not supported';
    default:
      return `code ${err.code}${err.message ? ': ' + err.message : ''}`;
  }
}

export function triggerBlobDownload(blobUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  setTimeout(() => link.remove(), 100);
}
