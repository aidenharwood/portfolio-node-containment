import { Data3DTexture, LinearFilter, RedFormat, RepeatWrapping, UnsignedByteType } from 'three';
import { noise3 } from './tint.ts';

export const NOISE_CELLS = 32;
const SALT = 977;

function drawVolume(): Uint8Array<ArrayBuffer> {
  const data = new Uint8Array(NOISE_CELLS ** 3);
  for (let index = 0; index < data.length; index++) data[index] = Math.floor(noise3(index % NOISE_CELLS, Math.floor(index / NOISE_CELLS) % NOISE_CELLS, Math.floor(index / NOISE_CELLS ** 2), SALT) * 256);
  return data;
}

function createVolume(): Data3DTexture {
  const volume = new Data3DTexture(drawVolume(), NOISE_CELLS, NOISE_CELLS, NOISE_CELLS);
  volume.format = RedFormat;
  volume.type = UnsignedByteType;
  volume.wrapS = volume.wrapT = volume.wrapR = RepeatWrapping;
  volume.magFilter = volume.minFilter = LinearFilter;
  volume.unpackAlignment = 1;
  volume.needsUpdate = true;
  return volume;
}

export const noiseVolume = createVolume();

export const NOISE_VOLUME = `uniform lowp sampler3D fieldNoiseVolume;
float fieldCloud3( vec3 p ) {
	vec3 f = fract( p );
	return textureLod( fieldNoiseVolume, ( floor( p ) + f * f * ( 3.0 - 2.0 * f ) + 0.5 ) * ${(1 / NOISE_CELLS).toFixed(6)}, 0.0 ).r;
}`;
