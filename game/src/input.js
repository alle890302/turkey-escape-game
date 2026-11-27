// Keyboard + mouse input with edge-triggered actions (jump / dash / start).
export class Input {
  constructor() {
    this.keys = new Set();
    this.queue = []; // actions pressed since the last frame: 'jump' | 'dash' | 'start' | 'restart' | 'pause' | 'mute'
    this.down = false; // Down/S held (hide)
    this.attached = false;
  }

  attach(el) {
    if (this.attached) return;
    this.attached = true;
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.keys.add(e.code);
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        this.queue.push('jump');
        e.preventDefault();
      }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyX') {
        this.queue.push('dash');
      }
      if (e.code === 'Enter') this.queue.push('start');
      if (e.code === 'KeyR') this.queue.push('restart');
      if (e.code === 'KeyP' || e.code === 'Escape') this.queue.push('pause');
      if (e.code === 'KeyM') this.queue.push('mute');
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        this.down = true;
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'ArrowDown' || e.code === 'KeyS') this.down = false;
    });
    el.addEventListener('mousedown', (e) => {
      // Click = jump while running, dash with right click, start on menus.
      if (e.button === 2) this.queue.push('dash');
      else this.queue.push('jump');
      this.queue.push('click');
    });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    // First gesture unlocks audio.
    const unlock = () => window.dispatchEvent(new Event('gobble-unlock'));
    el.addEventListener('mousedown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
  }

  // Take all queued actions for this frame.
  drain() {
    const q = this.queue;
    this.queue = [];
    return q;
  }
}
