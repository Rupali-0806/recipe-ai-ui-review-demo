import confetti from "canvas-confetti";
import { useEffect } from "react";

export function fireQuizConfetti() {
  const end = Date.now() + 800;
  const colors = ["#37498a", "#8ea1e6", "#95d5b2", "#ffb997"];

  const frame = () => {
    confetti({
      particleCount: 3,
      angle: 60,
      spread: 55,
      origin: { x: 0, y: 0.65 },
      colors,
    });
    confetti({
      particleCount: 3,
      angle: 120,
      spread: 55,
      origin: { x: 1, y: 0.65 },
      colors,
    });
    if (Date.now() < end) requestAnimationFrame(frame);
  };
  frame();
}

export function ConfettiBurst({ active }: { active: boolean }) {
  useEffect(() => {
    if (active) fireQuizConfetti();
  }, [active]);
  return null;
}
