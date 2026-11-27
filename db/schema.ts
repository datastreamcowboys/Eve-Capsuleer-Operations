
import { sqliteTable, text, integer, primaryKey } from 'drizzle-orm/sqlite-core';
export const fuelingRuns=sqliteTable('fueling_runs',{owner:text('owner').notNull(),id:text('id').notNull(),data:text('data').notNull(),revision:integer('revision').notNull(),updated:integer('updated').notNull()},t=>[primaryKey({columns:[t.owner,t.id]})]);
export const settings=sqliteTable('settings',{owner:text('owner').primaryKey(),client:text('client').notNull(),secret:text('secret').notNull()});
export const characters=sqliteTable('characters',{owner:text('owner').notNull(),id:integer('id').notNull(),name:text('name').notNull(),tokens:text('tokens').notNull()},t=>[primaryKey({columns:[t.owner,t.id]})]);
export const states=sqliteTable('oauth_states',{state:text('state').primaryKey(),owner:text('owner').notNull(),verifier:text('verifier').notNull(),expires:integer('expires').notNull()});
export const snapshots=sqliteTable('snapshots',{owner:text('owner').primaryKey(),data:text('data').notNull(),updated:integer('updated').notNull()});
export const projects=sqliteTable('projects',{owner:text('owner').notNull(),id:text('id').notNull(),data:text('data').notNull(),updated:integer('updated').notNull()},t=>[primaryKey({columns:[t.owner,t.id]})]);
export const inventories=sqliteTable('inventories',{owner:text('owner').notNull(),pilot:integer('pilot').notNull(),data:text('data').notNull(),updated:integer('updated').notNull(),error:text('error')},t=>[primaryKey({columns:[t.owner,t.pilot]})]);
