import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, Subject, defer } from 'rxjs';
import { io, type Socket } from 'socket.io-client';
import { API_BASE } from './api';

// The same "did anything change?" answer as GET /api/visits/pulse, pushed
// by the server the moment a visit changes instead of found by polling.
export interface QueuePulse {
  latest: string | null;
  count: number;
}

// One visit changed (created, edited, status changed, deleted, lab result).
// The board reloads from queue:update, so this is for callers that only need
// to know which visit moved.
export interface VisitChanged {
  visitId: string;
  status: string | null;
}

// The socket handshake goes to the backend's origin (API_BASE without the
// trailing "/api"), on the same host and port as the API.
const SOCKET_ORIGIN = API_BASE.replace(/\/api\/?$/, '');

function isQueuePulse(value: unknown): value is QueuePulse {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const pulse = value as QueuePulse;
  return (
    typeof pulse.count === 'number' &&
    (pulse.latest === null || typeof pulse.latest === 'string')
  );
}

function isVisitChanged(value: unknown): value is VisitChanged {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const changed = value as VisitChanged;
  return (
    typeof changed.visitId === 'string' &&
    (changed.status === null || typeof changed.status === 'string')
  );
}

/**
 * Realtime queue updates. Connects lazily: no socket is opened until
 * something subscribes, which only happens while the queue board is on
 * screen. A server that cannot be reached (or a rejected session) simply
 * leaves connected$ false and the dashboard keeps working from its
 * 10-second pulse poll, so this service must never throw.
 */
@Injectable({
  providedIn: 'root',
})
export class QueueSocketService {
  private readonly connectedSubject = new BehaviorSubject<boolean>(false);
  private readonly queueSubject = new Subject<QueuePulse>();
  private readonly visitSubject = new Subject<VisitChanged>();
  private socket: Socket | null = null;

  /** True while the socket is connected. False when offline or not yet connected. */
  readonly connected$: Observable<boolean> = defer(() => {
    this.ensureSocket();
    return this.connectedSubject.asObservable();
  });

  /** Pushed by the server after every visit mutation, same shape as /pulse. */
  readonly queueUpdates$: Observable<QueuePulse> = defer(() => {
    this.ensureSocket();
    return this.queueSubject.asObservable();
  });

  /** Pushed alongside queue:update, naming the visit that changed. */
  readonly visitChanged$: Observable<VisitChanged> = defer(() => {
    this.ensureSocket();
    return this.visitSubject.asObservable();
  });

  /** Stop the socket (the board calls this when it is destroyed). Safe to call when never connected. */
  disconnect(): void {
    this.socket?.disconnect();
    this.socket = null;
    this.connectedSubject.next(false);
  }

  private ensureSocket(): void {
    if (this.socket) {
      return;
    }
    let socket: Socket;
    try {
      socket = io(SOCKET_ORIGIN, {
        // The session cookie (hospital_session) travels with the handshake,
        // so the server can authenticate the socket like an API request.
        withCredentials: true,
        reconnection: true,
      });
    } catch {
      // socket.io-client could not even be created: stay disconnected and
      // let the pulse poll carry the board, instead of breaking the page.
      return;
    }
    this.socket = socket;
    socket.on('connect', () => this.connectedSubject.next(true));
    socket.on('disconnect', () => this.connectedSubject.next(false));
    socket.on('connect_error', () => this.connectedSubject.next(false));
    socket.on('queue:update', (payload: unknown) => {
      if (isQueuePulse(payload)) {
        this.queueSubject.next(payload);
      }
    });
    socket.on('visit:changed', (payload: unknown) => {
      if (isVisitChanged(payload)) {
        this.visitSubject.next(payload);
      }
    });
  }
}
