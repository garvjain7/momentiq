import confetti from "canvas-confetti";

type ConfettiOptions = Parameters<typeof confetti>[0];
type ConfettiInstance = ReturnType<typeof confetti.create>;

let instance: ConfettiInstance | undefined;

/** Use the main thread canvas; canvas-confetti's default worker can fail while resizing. */
export function celebrate(options: ConfettiOptions) {
  if (typeof window === "undefined") return;
  instance ??= confetti.create(undefined, {
    resize: true,
    useWorker: false,
    disableForReducedMotion: true,
  });
  void instance(options);
}
