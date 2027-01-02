// Keep one media element per player, including the audio started by a tap.
(function () {
  'use strict';
  // 125 ms of silence primes the same element before a narration fetch finishes.
  const header = '52494646f407000057415645666d74201000000001000100401f0000803e00000200100064617461d0070000';
  const silence = 'data:audio/wav;base64,' + btoa(
    header.match(/../g).map(byte => String.fromCharCode(parseInt(byte, 16))).join('') + '\0'.repeat(2000)
  );

  window.LessonNarrationAudio = class {
    #audio = new Audio();
    #finish = null;

    unlock() {
      if (this.#finish) return;
      if (this.#audio.src !== silence) this.#audio.src = silence;
      if (this.#audio.ended) this.#audio.currentTime = 0;
      this.#audio.play().catch(() => {});
    }

    play(url, rate, onStart) {
      this.stop();
      const audio = this.#audio;
      return new Promise(resolve => {
        const finish = result => {
          if (this.#finish !== finish) return;
          this.#finish = null;
          audio.onplaying = audio.onended = audio.onerror = null;
          resolve(result);
        };
        this.#finish = finish;
        audio.src = url;
        audio.playbackRate = rate;
        audio.onplaying = onStart || null;
        audio.onended = () => finish('done');
        audio.onerror = () => finish('failed');
        audio.play().catch(error => finish(error.name === 'NotAllowedError' ? 'blocked' : 'failed'));
      });
    }

    stop() {
      if (!this.#finish) return;
      this.#finish('stopped');
      this.#audio.pause();
    }
  };
})();
