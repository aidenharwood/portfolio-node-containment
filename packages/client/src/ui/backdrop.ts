export interface Backdrop {
  readonly element: HTMLCanvasElement;
  dispose(): void;
}

export function createBackdrop(): Backdrop {
  const canvas = document.createElement('canvas');
  canvas.className = 'backdrop';
  canvas.setAttribute('aria-hidden', 'true');
  const context = canvas.getContext('2d') as CanvasRenderingContext2D;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let previous = 0;

  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };

  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    if (now - previous < 32) return;
    previous = now;
    const { width, height } = canvas;
    context.clearRect(0, 0, width, height);
    context.beginPath();
    for (let i = 0; i < width * height / 5400; i++) {
      const speed = 0.45 + (i % 11) / 16;
      const fall = now * speed + i * 1177;
      const x = (i * 733.7 + Math.floor(fall / (height + 40)) * 283) % width;
      const y = fall % (height + 40) - 40;
      context.moveTo(x - y * 0.09, y);
      context.lineTo(x - y * 0.09 - speed * 2, y + speed * 22);
    }
    context.strokeStyle = 'rgba(169, 215, 255, 0.22)';
    context.stroke();
  };

  const restart = () => {
    cancelAnimationFrame(frame);
    resize();
    if (!reduce.matches) frame = requestAnimationFrame(draw);
  };
  restart();
  reduce.addEventListener('change', restart);
  window.addEventListener('resize', resize);
  return {
    element: canvas,
    dispose: () => {
      cancelAnimationFrame(frame);
      reduce.removeEventListener('change', restart);
      window.removeEventListener('resize', resize);
    },
  };
}
