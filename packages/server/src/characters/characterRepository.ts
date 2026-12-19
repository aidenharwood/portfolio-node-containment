import type { Realm } from '@containment/shared';
import { emptyContractLedger, maxIntegrityFor, normalizeAppearance, normalizeSkills, settleHoldings, type AccountId, type FriendEntry, type CharacterId, type CharacterRecord, type EquipmentState, type GameContent, type ItemId, type ItemStack } from '@containment/shared';
import { withStartingQuest } from './characterFactory.ts';
import { restoreLocation, storeLocation } from './storedLocation.ts';
import type { Database } from '../persistence/database.ts';

const currentItemId = (itemId: ItemId, content: GameContent): ItemId => content.renamedItems?.get(itemId) ?? itemId;

function dropUnknownItems<T extends ItemStack | null>(stacks: readonly T[], content: GameContent): T[] {
  return stacks.map((stack) => {
    if (!stack) return stack;
    const itemId = currentItemId(stack.itemId, content);
    return content.items.has(itemId) ? ({ ...stack, itemId } as T) : (null as T);
  });
}

function renameEquipment(equipment: EquipmentState, content: GameContent): EquipmentState {
  return Object.fromEntries(Object.entries(equipment).map(([slot, itemId]) => [slot, itemId === undefined ? itemId : currentItemId(itemId, content)]));
}

function parseRecord(json: string, content: GameContent): CharacterRecord {
  const { wardrobe: _retiredWardrobe, ...stored } = JSON.parse(json) as Omit<CharacterRecord, 'vitals' | 'storage' | 'location' | 'friends' | 'contracts'> & Partial<Pick<CharacterRecord, 'vitals' | 'storage' | 'friends' | 'contracts'>> & { readonly location: unknown; readonly wardrobe?: unknown };
  const skills = normalizeSkills(stored.skills);
  const { inventory, storage } = settleHoldings(
    dropUnknownItems(stored.inventory, content),
    dropUnknownItems(stored.storage ?? [], content).filter((stack): stack is ItemStack => stack !== null),
    content.items,
  );
  const equipment = renameEquipment(stored.equipment, content);
  return { ...stored, inventory, storage, equipment, quests: withStartingQuest(stored.quests ?? {}, inventory, equipment, content), location: restoreLocation(stored.location, content), appearance: normalizeAppearance(stored.appearance), friends: stored.friends ?? [], contracts: stored.contracts ?? emptyContractLedger(), skills, vitals: stored.vitals ?? { integrity: maxIntegrityFor(skills) } };
}

export class CharacterRepository {
  private readonly table: 'characters' | 'breakwater_characters';
  private readonly database: Database;
  private readonly content: GameContent;

  constructor(database: Database, content: GameContent, realm: Realm = 'span') {
    this.table = realm === 'breakwater' ? 'breakwater_characters' : 'characters';
    this.database = database;
    this.content = content;
  }

  listForAccount(accountId: AccountId): CharacterRecord[] {
    const rows = this.database
      .prepare(`SELECT record FROM ${this.table} WHERE account_id = ? ORDER BY created_at`)
      .all(accountId) as { record: string }[];
    return rows.map((row) => parseRecord(row.record, this.content));
  }

  countForAccount(accountId: AccountId): number {
    const row = this.database.prepare(`SELECT COUNT(*) AS total FROM ${this.table} WHERE account_id = ?`).get(accountId) as {
      total: number;
    };
    return row.total;
  }

  findOwned(accountId: AccountId, characterId: CharacterId): CharacterRecord | null {
    const row = this.database
      .prepare(`SELECT record FROM ${this.table} WHERE id = ? AND account_id = ?`)
      .get(characterId, accountId) as { record: string } | undefined;
    return row ? parseRecord(row.record, this.content) : null;
  }

  findEntryByName(name: string): FriendEntry | null {
    const row = this.database.prepare(`SELECT id, name FROM ${this.table} WHERE name = ?`).get(name) as { id: string; name: string } | undefined;
    return row ? { characterId: row.id, name: row.name } : null;
  }

  isNameTaken(name: string): boolean {
    return this.database.prepare(`SELECT 1 FROM ${this.table} WHERE name = ?`).get(name) !== undefined;
  }

  insert(record: CharacterRecord): void {
    this.database
      .prepare(`INSERT INTO ${this.table} (id, account_id, name, record, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`)
      .run(record.id, record.accountId, record.name, this.serialize(record), record.createdAt, Date.now());
  }

  delete(accountId: AccountId, characterId: CharacterId): boolean {
    const result = this.database.prepare(`DELETE FROM ${this.table} WHERE id = ? AND account_id = ?`).run(characterId, accountId);
    return Number(result.changes) > 0;
  }

  save(record: CharacterRecord): void {
    this.database
      .prepare(`UPDATE ${this.table} SET record = ?, updated_at = ? WHERE id = ?`)
      .run(this.serialize(record), Date.now(), record.id);
  }

  private serialize(record: CharacterRecord): string {
    return JSON.stringify({ ...record, location: storeLocation(record.location, this.content) });
  }
}
