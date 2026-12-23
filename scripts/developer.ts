import { CREDENTIAL_RULES } from '@containment/shared';
import { developerFingerprint } from '../packages/server/src/auth/developerAccess.ts';

const username = process.argv[2] ?? '';
if (!CREDENTIAL_RULES.usernamePattern.test(username)) {
  console.error('Usage: npm run developer -- <the username you sign in with>');
  process.exit(1);
}
console.log(`Add this line to DEVELOPER_FINGERPRINTS in packages/server/src/auth/developers.ts:\n\n  '${developerFingerprint(username)}',`);
