/**
 * Plays decoded sounds: one AudioBufferSourceNode per event, sounds overlap freely.
 *
 * Browsers keep an AudioContext suspended until the user does something, that is why unlock() has to be called from
 * a handler of a pointer event. Sounds requested before that are skipped, otherwise all would play at once later.
 */
export type GameAudio = {
  play: (name: string) => void;
  unlock: () => void;
  setMuted: (muted: boolean) => void;
  /** from 0 to 1, kept also while muted */
  setVolume: (level: number) => void;
  /** silence for the time of a pause, also stops sounds in the middle */
  suspend: () => void;
  destroy: () => void;
};

export function createAudio(context: AudioContext, sounds: Map<string, AudioBuffer>): GameAudio {
  const volume = context.createGain();
  volume.connect(context.destination);
  let isMuted = false;
  let level = 1;
  const applyGain = (): void => {
    volume.gain.value = isMuted ? 0 : level;
  };

  // closing the context while it is being resumed rejects, nothing to do about it
  const ignore = (): void => {};

  return {
    play(name) {
      const buffer = sounds.get(name);
      if (buffer === undefined || context.state !== "running") {
        return;
      }
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(volume);
      source.start();
    },
    unlock() {
      if (context.state !== "running") {
        context.resume().catch(ignore);
      }
    },
    setMuted(muted) {
      isMuted = muted;
      applyGain();
    },
    setVolume(value) {
      level = Math.min(1, Math.max(0, value));
      applyGain();
    },
    suspend() {
      context.suspend().catch(ignore);
    },
    destroy() {
      if (context.state !== "closed") {
        context.close().catch(ignore);
      }
    },
  };
}
