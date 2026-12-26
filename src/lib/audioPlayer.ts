/**
 * Reliable sequential base64-chunk HTML5 audio player using Blob + ObjectURLs.
 * Avoids `data:` URI truncation bugs and cleanly revokes every ObjectURL.
 */

export interface AudioPlaybackProgress {
  chunkIndex: number; // 1-indexed
  chunkCount: number;
  elapsedSec: number;
  durationSec: number;
  progressPct: number; // 0..100
}

export interface ChunkPlayerController {
  stop: () => void;
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const clean = base64.replace(/^data:[^;]+;base64,/, "").trim();
  const binary = window.atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

export function playAudioChunks(input: {
  chunks: string[];
  mimeType?: string;
  onProgress?: (progress: AudioPlaybackProgress) => void;
  onEnded?: () => void;
  onError?: (message: string) => void;
}): ChunkPlayerController {
  const mimeType = input.mimeType ?? "audio/wav";
  const objectUrls = input.chunks.map((chunk) =>
    URL.createObjectURL(base64ToBlob(chunk, mimeType))
  );

  let stopped = false;
  let currentAudio: HTMLAudioElement | null = null;
  let index = 0;
  let accumulatedElapsed = 0;

  function cleanup() {
    if (currentAudio) {
      currentAudio.onended = null;
      currentAudio.ontimeupdate = null;
      currentAudio.onerror = null;
      currentAudio.pause();
      currentAudio.src = "";
      currentAudio = null;
    }
    for (const url of objectUrls) {
      URL.revokeObjectURL(url);
    }
  }

  function playNext() {
    if (stopped) return;
    if (index >= objectUrls.length) {
      cleanup();
      input.onEnded?.();
      return;
    }

    const activeIdx = index;
    const audio = new Audio(objectUrls[activeIdx]);
    currentAudio = audio;

    audio.ontimeupdate = () => {
      if (stopped) return;
      const chunkDur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 1;
      const chunkFrac = Math.min(1, audio.currentTime / chunkDur);
      const overallPct = Math.round(
        ((activeIdx + chunkFrac) / objectUrls.length) * 100
      );
      input.onProgress?.({
        chunkIndex: activeIdx + 1,
        chunkCount: objectUrls.length,
        elapsedSec: Math.floor(accumulatedElapsed + audio.currentTime),
        durationSec: Math.round(chunkDur),
        progressPct: Math.min(100, Math.max(2, overallPct)),
      });
    };

    audio.onended = () => {
      if (stopped) return;
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        accumulatedElapsed += audio.duration;
      }
      index += 1;
      playNext();
    };

    audio.onerror = () => {
      if (stopped) return;
      stopped = true;
      cleanup();
      input.onError?.("Could not play audio chunk.");
    };

    void audio.play().catch(() => {
      if (stopped) return;
      stopped = true;
      cleanup();
      input.onError?.("Audio playback was blocked by the browser.");
    });
  }

  if (objectUrls.length === 0) {
    input.onError?.("No playable audio returned.");
  } else {
    playNext();
  }

  return {
    stop() {
      if (stopped) return;
      stopped = true;
      cleanup();
    },
  };
}
