import type { WebGLRenderer } from 'three';

interface LinkingProgram {
  isReady(): boolean;
}

export function programsLinked({ info }: Pick<WebGLRenderer, 'info'>): boolean {
  return ((info.programs ?? []) as unknown as readonly LinkingProgram[]).every((program) => program.isReady());
}
