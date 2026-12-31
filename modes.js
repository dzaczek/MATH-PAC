import { createHungary } from './hungary.js';
import { createMalbork } from './malbork.js';
import { createTiny } from './tiny.js';
import { createMystery } from './mystery.js';
import { swiss } from './swiss.js';
import { createAare } from './aare.js';
import { createMine } from './mine.js';
import { createCloudFlight } from './cloud-flight.js';
import { createJungle } from './jungle.js';
import { createRidge } from './ridge-course.js';
import { createSkyCourse } from './sky-course.js';
import { createCourse } from './course.js';
import { createLandCourse } from './open-land.js';
import { createExpress } from './express.js';
import { createRocketCourse } from './rocket-course.js';
import { createMonsters } from './monsters.js';
import { createRiver } from './river.js';
import { createRace, createIce } from './racer.js';
import { createDive, createClimb, createCastle } from './exploration.js';

const builders = {
  mystery: createMystery,
  swiss,
  malbork: createMalbork,
  tiny: createTiny,
  hungary: createHungary,
  aare: createAare,
  mine: createMine,
  cloud: createCloudFlight,
  jungle: createJungle,
  sky: createSkyCourse,
  land: createLandCourse,
  platform: createCourse,
  rail: createExpress,
  orbit: createRocketCourse,
  river: createRiver,
  monsters: createMonsters,
  race: createRace,
  ice: createIce,
  dive: createDive,
  climb: createClimb,
  castle: createCastle,
};

export function buildStage(plan, scene, team, rescue) {
  const build = plan.kind === 'land' && plan.index === 4 ? createRidge : builders[plan.kind];
  const course = build(scene, plan.index, team, rescue);
  if (!course.choose && !course.monsters && course.slots?.length !== plan.objectives.length) {
    course.dispose();
    throw new Error('Invalid number of pickups for ' + plan.kind);
  }
  return course;
}
