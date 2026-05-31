import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class LlmService {
  private readonly logger = new Logger(LlmService.name);
  private readonly ollamaUrl: string;
  private readonly model: string;

  constructor(private configService: ConfigService) {
    this.ollamaUrl =
      this.configService.get('OLLAMA_URL') ?? 'http://localhost:11434';
    this.model = this.configService.get('OLLAMA_MODEL') ?? 'llama3.2';
  }

  async generate(prompt: string): Promise<string> {
    this.logger.log(`Calling Ollama model=${this.model}`);
    const res = await fetch(`${this.ollamaUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: this.model, prompt, stream: false }),
    });

    if (!res.ok)
      throw new Error(`Ollama error: ${res.status} ${res.statusText}`);

    const data = (await res.json()) as { response: string };
    return data.response;
  }

  async generateFileContent(
    filePath: string,
    currentContent: string,
    instruction: string,
  ): Promise<string> {
    const prompt = currentContent
      ? `You are editing a source code file. Make ONLY the requested change.

File: ${filePath}
Current content:
${currentContent}

Change to make: ${instruction}

Respond with ONLY the complete updated file content. No explanations, no markdown code fences.`
      : `You are creating a new source code file.

File: ${filePath}
Content to create: ${instruction}

Respond with ONLY the file content. No explanations, no markdown code fences.`;

    return this.generate(prompt);
  }
}
