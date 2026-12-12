/**
 * A function called with each emitted event.
 */
export type Listener<T> = (event: T) => void;

/**
 * A minimal typed event emitter: synchronous, ordered, no dependencies.
 */
export interface Emitter<T> {
  /** Adds a listener. Returns a function that removes it. */
  on(listener: Listener<T>): () => void;
  /** Adds a listener that runs at most once. Returns a function that removes it. */
  once(listener: Listener<T>): () => void;
  /** Removes a listener. */
  off(listener: Listener<T>): void;
  /**
   * Calls every current listener, in subscription order.
   *
   * Listeners added during the emit wait for the next one; listeners removed
   * during it are skipped. A listener that throws propagates to the caller.
   */
  emit(event: T): void;
  /** How many listeners are subscribed. */
  readonly size: number;
}

/**
 * Creates an {@link Emitter}.
 *
 * @example
 * const changed = createEmitter<string>();
 * const unsubscribe = changed.on((name) => console.log(name));
 * changed.emit("file.txt");
 * unsubscribe();
 */
export function createEmitter<T>(): Emitter<T> {
  const listeners = new Set<Listener<T>>();

  function off(listener: Listener<T>): void {
    listeners.delete(listener);
  }

  function on(listener: Listener<T>): () => void {
    listeners.add(listener);
    return () => off(listener);
  }

  function once(listener: Listener<T>): () => void {
    const wrapper: Listener<T> = (event) => {
      off(wrapper);
      listener(event);
    };
    return on(wrapper);
  }

  function emit(event: T): void {
    for (const listener of [...listeners]) listener(event);
  }

  return {
    on,
    once,
    off,
    emit,
    get size() {
      return listeners.size;
    },
  };
}
