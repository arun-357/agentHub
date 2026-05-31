import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

function mergeSnippet(original: string, snippet: string): string {
  const origLines = original.split('\n').length;
  const snippetLines = snippet.split('\n').length;
  // If the snippet is nearly as long as the original, the LLM output the full file — use it directly
  if (snippetLines >= origLines * 0.8) {
    return snippet;
  }
  // Insert before the last `export default` or `module.exports` line
  const exportRe = /(export default |module\.exports\s*=)/g;
  const matches = [...original.matchAll(exportRe)];
  if (matches.length) {
    const lastMatch = matches[matches.length - 1];
    const idx = lastMatch.index ?? original.length;
    return original.slice(0, idx) + snippet + '\n\n' + original.slice(idx);
  }
  // Fallback: append to end
  return original + '\n\n' + snippet;
}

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
Respond with ONLY the file content. No markdown fences.`;
      return this.generate(prompt);
    }

    // Two-phase approach: ask LLM for ONLY the new snippet, then merge it in.
    // This prevents small models from rewriting/deleting existing code.
    const snippetPrompt = `You are adding new code to an existing file. Output ONLY the new code to insert.
DO NOT output the full file. DO NOT repeat existing code. ONLY output the new addition.

File: ${filePath}
What to add: ${instruction}

Respond with ONLY the new code block. No explanations, no markdown fences.`;

    const snippet = await this.generate(snippetPrompt);
    return mergeSnippet(currentContent, snippet);
  }
}
