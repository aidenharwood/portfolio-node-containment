import { fly, newFlier, type ClientMessageOf, type Flier } from '@containment/shared';
import type { Database } from './persistence/database.ts';

export class Kitefall {
  private readonly db: Database;
  constructor(db: Database) {
    this.db = db;
  }

  // Read the latest state even when the same account plays from multiple tabs.
  handle(account: string, message: ClientMessageOf<'kite.open' | 'kite.act'>): Flier | null {
    const row = this.db.prepare('SELECT record FROM kitefall WHERE account_id = ?').get(account);
    if (!row) {
      if (message.type !== 'kite.open' || !message.name) return null;
      const flier = newFlier(message.name, message.colour ?? 0);
      this.db.prepare('INSERT INTO kitefall VALUES (?, ?)').run(account, JSON.stringify(flier));
      return flier;
    }
    const flier: Flier = JSON.parse(String(row.record));
    if (message.type === 'kite.act') {
      flier.note = fly(flier, message.action, message.x);
      this.db.prepare('UPDATE kitefall SET record = ? WHERE account_id = ?').run(JSON.stringify(flier), account);
    }
    return flier;
  }
}
