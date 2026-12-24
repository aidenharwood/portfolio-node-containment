import type { CharacterId, GuideRecord, MarketOrder, MarketOrderId } from '@containment/shared';
import type { MarketStore } from '../gameplay/marketController.ts';
import type { Database } from './database.ts';

export class MarketRepository implements MarketStore {
  private readonly database: Database;

  constructor(database: Database) {
    this.database = database;
  }

  load(): MarketOrder[] {
    const rows = this.database.prepare(`SELECT record FROM breakwater_orders`).all() as { record: string }[];
    return rows.map((row) => JSON.parse(row.record) as MarketOrder);
  }

  save(order: MarketOrder): void {
    this.database
      .prepare(`INSERT INTO breakwater_orders (id, owner_id, record) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET record = excluded.record`)
      .run(order.id, order.ownerId, JSON.stringify(order));
  }

  remove(orderId: MarketOrderId): void {
    this.database.prepare(`DELETE FROM breakwater_orders WHERE id = ?`).run(orderId);
  }

  loadGuides(): GuideRecord[] {
    const rows = this.database.prepare(`SELECT record FROM guide_prices`).all() as { record: string }[];
    return rows.map((row) => JSON.parse(row.record) as GuideRecord);
  }

  saveGuide(guide: GuideRecord): void {
    this.database
      .prepare(`INSERT INTO guide_prices (item_id, record) VALUES (?, ?) ON CONFLICT(item_id) DO UPDATE SET record = excluded.record`)
      .run(guide.itemId, JSON.stringify(guide));
  }

  sharesAccount(left: CharacterId, right: CharacterId): boolean {
    const { accounts } = this.database.prepare(`SELECT COUNT(DISTINCT account_id) AS accounts FROM breakwater_characters WHERE id IN (?, ?)`).get(left, right) as { accounts: number };
    return accounts === 1;
  }
}
