(() => {
  const silence = 'data:audio/wav;base64,UklGRjQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YRAAAAAAAAAAAAAAAAAAAAAAAAAA';

  window.DemoNarrationPlayer = class {
    #audio = new Audio();
    #unlocked = false;
    #unlocking = false;
    #cancel = null;

    // Unlock this element from a click so subsequent fetched clips play on Safari.
    unlock() {
      if (this.#unlocked || this.#unlocking || this.#cancel) return;
      this.#unlocking = true;
      this.#audio.src = silence;
      this.#audio.play()
        .then(() => { this.#unlocked = true; })
        .catch(() => {})
        .finally(() => { this.#unlocking = false; });
    }

    play(url, rate = 1, onStart = () => {}) {
      this.stop();
      const audio = this.#audio;
      return new Promise((resolve, reject) => {
        const finish = (error, completed) => {
          if (this.#cancel !== cancel) return;
          this.#cancel = null;
          audio.onplaying = audio.onended = audio.onerror = null;
          if (error) reject(error);
          else resolve(completed);
        };
        const cancel = () => finish(null, false);
        this.#cancel = cancel;
        audio.src = url;
        audio.playbackRate = rate;
        audio.onplaying = () => {
          this.#unlocked = true;
          audio.onplaying = null;
          onStart();
        };
        audio.onended = () => finish(null, true);
        audio.onerror = () => finish(new Error('Narration clip could not play.'));
        audio.play().catch(error => finish(error, false));
      });
    }

    stop() {
      if (!this.#cancel) return;
      this.#cancel();
      this.#audio.pause();
    }
  };
})();
