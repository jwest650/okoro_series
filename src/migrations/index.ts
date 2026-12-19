import * as migration_20261218_223223_initial from './20261218_223223_initial';

export const migrations = [
  {
    up: migration_20261218_223223_initial.up,
    down: migration_20261218_223223_initial.down,
    name: '20261218_223223_initial'
  },
];
