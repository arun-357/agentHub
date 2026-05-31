import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

@WebSocketGateway({
  cors: { origin: 'http://localhost:3000' },
  namespace: '/agent',
})
export class AgentGateway {
  @WebSocketServer() server: Server | undefined;

  emitEvent(jobId: string, event: object) {
    this.server?.emit(`job:${jobId}`, event);
  }
}
