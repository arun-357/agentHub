'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';

export interface AgentEvent {
  id: string;
  jobId: string;
  type: string;
  payload: Record<string, unknown>;
  createdAt: string;
}

export function useAgentEvents(
  jobId: string | null,
  onTerminalEvent?: () => void,
): AgentEvent[] {
  const [state, setState] = useState<{ jobId: string | null; events: AgentEvent[] }>({
    jobId,
    events: [],
  });
  const socketRef = useRef<Socket | null>(null);
  // Store callback in a ref so the socket effect never needs to re-run when it changes
  const onTerminalRef = useRef(onTerminalEvent);
  useLayoutEffect(() => {
    onTerminalRef.current = onTerminalEvent;
  });

  // Reset events when jobId changes — setState during render is the React-approved
  // pattern for derived state resets (avoids a separate synchronous-setState effect)
  if (state.jobId !== jobId) {
    setState({ jobId, events: [] });
  }

  useEffect(() => {
    if (!jobId) return;

    const socket = io('http://localhost:3001/agent', {
      transports: ['websocket'],
    });
    socketRef.current = socket;

    socket.on(`job:${jobId}`, (event: AgentEvent) => {
      setState(prev => ({ ...prev, events: [...prev.events, event] }));
      if (event.type === 'COMPLETED' || event.type === 'FAILED') {
        onTerminalRef.current?.();
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [jobId]);

  return state.jobId === jobId ? state.events : [];
}
