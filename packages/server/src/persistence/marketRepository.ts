import type { Realm } from '@containment/shared';
import type { MarketOrder, MarketOrderId } from '@containment/shared';
import type { MarketStore } from '../gameplay/marketController.ts';
import type { Database } from './database.ts';

export class MarketRepository implements MarketStore {
  private readonly table: 'market_orders' | 'breakwater_orders';
  private readonly database: Database;

  constructor(database: Database, realm: Realm = 'span') {
    this.table = realm === 'breakwater' ? 'breakwater_orders' : 'market_orders';
    this.database = database;
  }

  load(): MarketOrder[] {
    const rows = this.database.prepare(`SELECT record FROM ${this.table}`).all() as { record: string }[];
    return rows.map((row) => JSON.parse(row.record) as MarketOrder);
  }

  save(order: MarketOrder): void {
    this.database
      .prepare(`INSERT INTO ${this.table} (id, owner_id, record) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET record = excluded.record`)
      .run(order.id, order.ownerId, JSON.stringify(order));
  }

  remove(orderId: MarketOrderId): void {
    this.database.prepare(`DELETE FROM ${this.table} WHERE id = ?`).run(orderId);
  }
}
