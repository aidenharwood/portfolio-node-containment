import type { ModelBuilder } from '../kit/builder.ts';
import { disc, hoop, patch } from '../kit/hardware.ts';
import { circle } from '../kit/neon.ts';
import { LIFT, lit, of } from '../kit/scenery.ts';
import { backAt, frontAt, NIGHT, roofFrame, tube, type SignBuilds } from './kit.ts';

const LINE = { y: 5, pitch: 3.3, stops: 3 } as const;

function tramStop(here: number, door: number): (b: ModelBuilder) => void {
  return (b) => {
    const at = (stop: number): number => door + (stop - 1) * LINE.pitch;
    roofFrame(b, [at(0) - 0.8, 3.1, at(2) + 0.8, 5.4], 0, 4);
    for (let stop = 0; stop < LINE.stops; stop++) {
      const face = frontAt([at(stop), LINE.y, 0]);
      const current = stop === here;
      const reach = current ? 1.36 : 0.46;
      if (stop > 0) tube(b, [0, LINE.y, 0], [[at(stop - 1) + (stop - 1 === here ? 1.36 : 0.46), 0], [at(stop) - reach, 0]], 'cyan', { weight: 0.16, twoSided: true });
      if (!current) {
        tube(b, [at(stop), LINE.y, 0], circle(0, 0, 0.4), 'cyan', { closed: true, weight: 0.13, twoSided: true });
        continue;
      }
      hoop(b, { ...face, centre: [at(stop), LINE.y, -0.1] }, [1.18, 1.36], 0.26, 24, { face: of('steelLight'), outer: of('steel'), inner: of('graphite'), back: of('graphite') });
      disc(b, backAt([at(stop), LINE.y, -0.1]), 1.2, 24, of('graphite'));
      disc(b, face, 1.2, 24, NIGHT, LIFT);
      hoop(b, face, [1.02, 1.14], 0.05, 24, { face: lit('amber'), outer: lit('amber'), inner: lit('amber') });
      const car = [at(stop), LINE.y, 0.02] as const;
      tube(b, car, [[-0.44, -0.42], [-0.44, 0.34], [-0.3, 0.54], [0.3, 0.54], [0.44, 0.34], [0.44, -0.42]], 'cold', { closed: true, weight: 0.1 });
      tube(b, car, [[-0.38, 0.06], [0.38, 0.06]], 'cold', { weight: 0.08 });
      for (const x of [-0.22, 0.22]) patch(b, frontAt(car), [x, -0.2], [0.14, 0.12], lit('amber'), LIFT * 2);
      tube(b, car, [[-0.52, -0.7], [0.52, -0.7]], 'cold', { weight: 0.07 });
    }
  };
}

export const STATION_SIGNS = {
  'tram-west': { 0: tramStop(0, 1) },
  'tram-central': { 0: tramStop(1, 1.5) },
  'tram-east': { 0: tramStop(2, 1.5) },
} as const satisfies SignBuilds;
