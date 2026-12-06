import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { deleteUser } from 'firebase/auth';

import { deleteBackup, setBackupInfo } from './backup';
import { currentUser, reauthenticate, type Reauth, revokeApple, revokeGoogle } from './firebase';
import { haptic } from './haptics';
import { cloudSync, setCloudSync } from './prefs';

/** What a failed revocation logs while developing: an error code or a plain message, never a token or an account. */
function reason(e: unknown) {
  const code = (e as { code?: unknown } | null)?.code;
  if (typeof code === 'string' || typeof code === 'number') return String(code);
  return e instanceof Error ? e.message : 'unknown';
}

/** Best effort: the account is deleted either way, so a failure is only noted while developing. */
async function revoke({ apple }: Reauth) {
  try {
    if (!apple) await revokeGoogle();
    else if (apple.authorizationCode) await revokeApple(apple.authorizationCode);
    else throw new Error('Apple gave no authorization code');
  } catch (e) {
    if (__DEV__) console.warn('Token revocation failed', reason(e));
  }
}

/**
 * Deletes the signed-in account and its cloud backup; the expenses on this phone stay.
 * Resolves to false when the person dismisses the sign-in dialog, with nothing deleted.
 * Rejects when a step fails, and nothing after that step runs.
 */
export async function deleteAccount(): Promise<boolean> {
  const user = currentUser();
  if (!user) throw new Error('Not signed in');
  // Deleting needs a recent sign-in. Apple's code from it expires in five minutes, so revoking comes next.
  const reauth = await reauthenticate();
  if (!reauth) return false;
  await revoke(reauth);
  // Before the account: once it is gone, nobody may delete its backup any more.
  await deleteBackup();
  // Cleared now, so if deleting the account fails, Settings shows the empty cloud
  // and automatic backup starts over for the account that remains.
  if (cloudSync()?.uid === user.uid) setCloudSync(null);
  setBackupInfo({ uid: user.uid, info: null });
  // Signs out too; the sign-in listeners then reset Pro and forget the account's backup.
  await deleteUser(user);
  await GoogleSignin.signOut().catch(() => {});
  haptic.success();
  return true;
}
