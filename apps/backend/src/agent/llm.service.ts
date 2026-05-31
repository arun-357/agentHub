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
    if (!currentContent) {
      const prompt = `Create a new source code file.
File: ${filePath}
Instruction: ${instruction}
Respond with ONLY the file content. No markdown fences, no explanations.`;
      return this.generate(prompt);
    }

    // Show the LLM the full existing file so it has context to preserve existing code.
    // Small models handle "return the complete updated file" better than "output only new code."
    const prompt = `You are editing an existing source file. You MUST preserve all existing code.

CURRENT FILE: ${filePath}
\`\`\`
${currentContent}
\`\`\`

TASK: ${instruction}

Rules:
- Return the COMPLETE updated file, including all existing functions and routes
- Do NOT remove any existing code
- Only ADD what the task describes
- Output ONLY the raw file content — no markdown fences, no explanations

Updated file:`;

    const result = await this.generate(prompt);

    // Safety net: if LLM returned far fewer lines than the original,
    // it ignored existing code — append its output instead of replacing.
    const origLines = currentContent.split('\n').length;
    const resultLines = result.split('\n').length;
    if (resultLines < origLines * 0.7) {
      return currentContent + '\n\n' + result;
    }

    return result;
  }
}
