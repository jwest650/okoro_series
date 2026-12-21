import * as migration_20261218_223223_initial from './20261218_223223_initial';
import * as migration_20261221_233622_stamp_ebooks_setting from './20261221_233622_stamp_ebooks_setting';

export const migrations = [
  {
    up: migration_20261218_223223_initial.up,
    down: migration_20261218_223223_initial.down,
    name: '20261218_223223_initial',
  },
  {
    up: migration_20261221_233622_stamp_ebooks_setting.up,
    down: migration_20261221_233622_stamp_ebooks_setting.down,
    name: '20261221_233622_stamp_ebooks_setting'
  },
];
