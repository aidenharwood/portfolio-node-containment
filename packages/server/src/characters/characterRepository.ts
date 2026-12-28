import {
  maxIntegrityFor,
  mergeStacks,
  normalizeAppearance,
  normalizeSkills,
  settleHoldings,
  SKILL_CURVE,
  skillsOnCurrentCurve,
  type AccountId,
  type CharacterId,
  type CharacterRecord,
  type EquipmentState,
  type FriendEntry,
  type GameContent,
  type ItemId,
  type ItemStack,
  type QuestLog,
  type WorldLocation,
} from '@containment/shared';
import { withStartingQuest } from './characterFactory.ts';
import { restoreLocation, storeLocation } from './storedLocation.ts';
import type { Database } from '../persistence/database.ts';

const currentItemId = (itemId: ItemId, content: GameContent): ItemId => content.renamedItems?.get(itemId) ?? itemId;

type Holdings = Pick<CharacterRecord, 'inventory' | 'equipment'> & Partial<Pick<CharacterRecord, 'storage' | 'setAside'>>;

function sortHoldings(stored: Holdings, content: GameContent): Pick<CharacterRecord, 'inventory' | 'storage' | 'equipment' | 'setAside'> {
  const unknown: ItemStack[] = [];
  const known = (stack: ItemStack): ItemStack | null => {
    const itemId = currentItemId(stack.itemId, content);
    if (content.items.has(itemId)) return { ...stack, itemId };
    unknown.push(stack);
    return null;
  };
  const inventory = stored.inventory.map((stack) => (stack ? known(stack) : stack));
  const shelved = [...(stored.storage ?? []), ...(stored.setAside ?? [])].flatMap((stack) => known(stack) ?? []);
  const worn = Object.entries(stored.equipment).flatMap(([slot, itemId]) => {
    const piece = itemId === undefined ? null : known({ itemId, quantity: 1 });
    return piece ? [[slot, piece.itemId]] : [];
  });
  return {
    ...settleHoldings(inventory, shelved, content.items),
    equipment: Object.fromEntries(worn) as EquipmentState,
    ...(unknown.length > 0 ? { setAside: mergeStacks(unknown) } : {}),
  };
}

type Saved = Omit<CharacterRecord, 'vitals' | 'storage' | 'location' | 'friends' | 'skillCurve'> &
  Partial<Pick<CharacterRecord, 'vitals' | 'storage' | 'friends' | 'skillCurve'>> & { readonly location: unknown; readonly wardrobe?: unknown; readonly contracts?: unknown };

function whereabouts(stored: Pick<Saved, 'location' | 'quests'>, quests: QuestLog, content: GameContent): WorldLocation {
  const { startingLocation, releaseLocation, startingQuestId } = content.newCharacter;
  if (startingQuestId === undefined) return restoreLocation(stored.location, content);
  if (quests[startingQuestId]?.status === 'completed') return restoreLocation(stored.location, content, releaseLocation);
  return stored.quests?.[startingQuestId] ? restoreLocation(stored.location, content) : startingLocation;
}

function parseRecord(json: string, content: GameContent): CharacterRecord {
  const { wardrobe: _wardrobe, contracts: _contracts, setAside, ...stored } = JSON.parse(json) as Saved;
  const skills = normalizeSkills(skillsOnCurrentCurve(stored.skills, stored.skillCurve));
  const holdings = sortHoldings({ ...stored, setAside }, content);
  const quests = withStartingQuest(stored.quests ?? {}, holdings.inventory, holdings.equipment, content);
  return {
    ...stored,
    ...holdings,
    skills,
    skillCurve: SKILL_CURVE,
    quests,
    location: whereabouts(stored, quests, content),
    appearance: normalizeAppearance(stored.appearance),
    friends: stored.friends ?? [],
    vitals: stored.vitals ?? { integrity: maxIntegrityFor(skills) },
  };
}

export interface SavedCharacter {
  readonly record: CharacterRecord;
  readonly savedAt: number;
}

export class CharacterRepository {
  private readonly database: Database;
  private readonly content: GameContent;

  constructor(database: Database, content: GameContent) {
    this.database = database;
    this.content = content;
  }

  listForAccount(accountId: AccountId): SavedCharacter[] {
    const rows = this.database
      .prepare(`SELECT record, updated_at FROM breakwater_characters WHERE account_id = ? ORDER BY created_at`)
      .all(accountId) as { record: string; updated_at: number }[];
    return rows.map((row) => ({ record: parseRecord(row.record, this.content), savedAt: row.updated_at }));
  }

  countForAccount(accountId: AccountId): number {
    const row = this.database.prepare(`SELECT COUNT(*) AS total FROM breakwater_characters WHERE account_id = ?`).get(accountId) as {
      total: number;
    };
    return row.total;
  }

  findOwned(accountId: AccountId, characterId: CharacterId): CharacterRecord | null {
    const row = this.database
      .prepare(`SELECT record FROM breakwater_characters WHERE id = ? AND account_id = ?`)
      .get(characterId, accountId) as { record: string } | undefined;
    return row ? parseRecord(row.record, this.content) : null;
  }

  findEntryByName(name: string): FriendEntry | null {
    const row = this.database.prepare(`SELECT id, name FROM breakwater_characters WHERE name = ?`).get(name) as { id: string; name: string } | undefined;
    return row ? { characterId: row.id, name: row.name } : null;
  }

  isNameTaken(name: string): boolean {
    return this.database.prepare(`SELECT 1 FROM breakwater_characters WHERE name = ?`).get(name) !== undefined;
  }

  insert(record: CharacterRecord): void {
    this.database
      .prepare(`INSERT INTO breakwater_characters (id, account_id, name, record, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`)
      .run(record.id, record.accountId, record.name, this.serialize(record), record.createdAt, Date.now());
  }

  delete(accountId: AccountId, characterId: CharacterId): boolean {
    const result = this.database.prepare(`DELETE FROM breakwater_characters WHERE id = ? AND account_id = ?`).run(characterId, accountId);
    return Number(result.changes) > 0;
  }

  save(record: CharacterRecord): void {
    this.database
      .prepare(`UPDATE breakwater_characters SET record = ?, updated_at = ? WHERE id = ?`)
      .run(this.serialize(record), Date.now(), record.id);
  }

  private serialize(record: CharacterRecord): string {
    return JSON.stringify({ ...record, location: storeLocation(record.location, this.content) });
  }
}
