import { EventEmitter } from 'node:events';

export interface SeatUpdatePayload {
  eventId: string;
  availableSeats: number;
  totalSeats: number;
}

const emitter = new EventEmitter();
emitter.setMaxListeners(100);

export function emitSeatUpdate(payload: SeatUpdatePayload): void {
  emitter.emit(`seats:${payload.eventId}`, payload);
}

export function onSeatUpdate(
  eventId: string,
  listener: (payload: SeatUpdatePayload) => void,
): () => void {
  const channel = `seats:${eventId}`;
  emitter.on(channel, listener);
  return () => {
    emitter.off(channel, listener);
  };
}
