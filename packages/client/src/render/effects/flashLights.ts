import { MathUtils, Vector3 } from 'three';
import type { LightSource } from '../world/chunkView.ts';

export const FLASH_LIGHT_LIMIT = 8;

export interface FlashLight {
  readonly intensity: number;
  readonly radius: number;
  readonly seconds: number;
}

interface LitFlash {
  readonly at: Vector3;
  readonly color: number;
  readonly light: FlashLight;
  age: number;
}

export class FlashLights {
  private readonly lit: LitFlash[] = [];

  add(at: Vector3, color: number, light: FlashLight): void {
    if (this.lit.length >= FLASH_LIGHT_LIMIT) this.lit.shift();
    this.lit.push({ at: at.clone(), color, light, age: 0 });
  }

  update(seconds: number): void {
    for (let index = this.lit.length - 1; index >= 0; index--) {
      const flash = this.lit[index]!;
      flash.age += seconds;
      if (flash.age >= flash.light.seconds) this.lit.splice(index, 1);
    }
  }

  get sources(): LightSource[] {
    return this.lit.map(({ at, color, light, age }) => ({ position: at, color, intensity: light.intensity * (1 - MathUtils.smoothstep(age / light.seconds, 0, 1)), radius: light.radius, flicker: false, seed: 0 }));
  }
}
