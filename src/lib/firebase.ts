import AsyncStorage from '@react-native-async-storage/async-storage';
import { GoogleSignin, isSuccessResponse } from '@react-native-google-signin/google-signin';
import * as AppleAuthentication from 'expo-apple-authentication';
import Constants from 'expo-constants';
import * as Crypto from 'expo-crypto';
import { type FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import {
  type Auth,
  getAuth,
  // @ts-expect-error exported by the React Native build only
  getReactNativePersistence,
  GoogleAuthProvider,
  initializeAuth,
  type OAuthCredential,
  OAuthProvider,
  onAuthStateChanged,
  onIdTokenChanged,
  reauthenticateWithCredential,
  signInWithCredential,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { useEffect, useState } from 'react';

type Config = {
  apiKey: string;
  projectId: string;
  appId: string;
  iosClientId: string;
  webClientId: string | null;
};

const config = Constants.expoConfig?.extra?.firebase as Config | null | undefined;

export const configured = Boolean(config?.apiKey);

let auth: Auth | null = null;

export function firebaseApp(): FirebaseApp {
  if (!config?.apiKey) throw new Error('Firebase is not configured');
  return getApps().length ? getApp() : initializeApp(config);
}

function firebaseAuth() {
  if (auth) return auth;
  const app = firebaseApp();
  try {
    auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  } catch {
    auth = getAuth(app);
  }
  return auth;
}

/** A plain copy of the signed-in account, so every change is a new object and re-renders. */
export type UserSnapshot = {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  /** 'apple.com' or 'google.com'; Firebase's own User.providerId is always 'firebase'. */
  providerId: string | null;
};

function snapshot(user: User | null): UserSnapshot | null {
  if (!user) return null;
  return {
    uid: user.uid,
    displayName: user.displayName,
    email: user.email,
    photoURL: user.photoURL,
    providerId: user.providerData[0]?.providerId ?? null,
  };
}

function same(a: UserSnapshot | null, b: UserSnapshot | null) {
  if (!a || !b) return a === b;
  return (
    a.uid === b.uid &&
    a.displayName === b.displayName &&
    a.email === b.email &&
    a.photoURL === b.photoURL &&
    a.providerId === b.providerId
  );
}

export function useUser() {
  const [user, setUser] = useState(() => (configured ? snapshot(firebaseAuth().currentUser) : null));
  // updateProfile fires the token listener but not onAuthStateChanged, so a new name shows at once.
  // Hourly token refreshes change nothing here and keep the same object.
  useEffect(
    () =>
      configured
        ? onIdTokenChanged(firebaseAuth(), (next) => {
            const value = snapshot(next);
            setUser((prev) => (same(prev, value) ? prev : value));
          })
        : undefined,
    [],
  );
  return user;
}

/** Runs on every sign-in and sign-out, starting with the restored session. */
export function onUser(listener: (uid: string | null) => void) {
  return configured ? onAuthStateChanged(firebaseAuth(), (user) => listener(user?.uid ?? null)) : () => {};
}

/**
 * The backup rules read Pro from a claim RevenueCat's function sets after a purchase,
 * so the token is reloaded until the claim shows up.
 */
export async function hasClaim(entitlement: string) {
  const user = firebaseAuth().currentUser;
  if (!user) return false;
  for (let attempt = 0; attempt < 5; attempt++) {
    const { claims } = await user.getIdTokenResult(attempt > 0);
    if ((claims.revenueCatEntitlements as string[] | undefined)?.includes(entitlement)) return true;
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  return false;
}

export function currentUser() {
  return firebaseAuth().currentUser;
}

/** Google's account picker, shared by sign-in and re-authentication. Resolves to null when the person dismisses it. */
async function googleCredential() {
  firebaseApp();
  GoogleSignin.configure({ webClientId: config?.webClientId ?? undefined, iosClientId: config?.iosClientId });
  await GoogleSignin.hasPlayServices();
  const response = await GoogleSignin.signIn();
  if (!isSuccessResponse(response) || !response.data.idToken) return null;
  return GoogleAuthProvider.credential(response.data.idToken);
}

/** Resolves to false when the person dismisses the provider's dialog. */
export async function signInWithGoogle() {
  const credential = await googleCredential();
  if (!credential) return false;
  await signInWithCredential(firebaseAuth(), credential);
  return true;
}

function appleName(name: AppleAuthentication.AppleAuthenticationFullName | null) {
  if (!name) return '';
  try {
    // Ordered the way the phone's locale writes names.
    return AppleAuthentication.formatFullName(name).trim();
  } catch {
    return [name.givenName, name.familyName].filter(Boolean).join(' ').trim();
  }
}

type AppleResult = {
  credential: OAuthCredential;
  /** Single use and valid for five minutes; revoking the account's Apple token needs it. */
  authorizationCode: string | null;
  fullName: AppleAuthentication.AppleAuthenticationFullName | null;
};

/**
 * Apple's dialog, shared by sign-in and re-authentication. Resolves to null when the person dismisses it.
 * Sign-in asks for the name; confirming an account about to be deleted asks for nothing.
 */
async function appleCredential(
  requestedScopes?: AppleAuthentication.AppleAuthenticationScope[],
): Promise<AppleResult | null> {
  firebaseApp();
  const rawNonce = Crypto.randomUUID();
  const nonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
  let apple: AppleAuthentication.AppleAuthenticationCredential;
  try {
    apple = await AppleAuthentication.signInAsync({ nonce, requestedScopes });
  } catch (e) {
    if ((e as { code?: string }).code === 'ERR_REQUEST_CANCELED') return null;
    throw e;
  }
  const idToken = apple.identityToken;
  if (!idToken) return null;
  return {
    credential: new OAuthProvider('apple.com').credential({ idToken, rawNonce }),
    authorizationCode: apple.authorizationCode,
    fullName: apple.fullName,
  };
}

/** Resolves to false when the person dismisses Apple's dialog. */
export async function signInWithApple() {
  // Only the name, which the profile row shows; the email goes unused, so it is not asked for.
  const apple = await appleCredential([AppleAuthentication.AppleAuthenticationScope.FULL_NAME]);
  if (!apple) return false;
  const { user } = await signInWithCredential(firebaseAuth(), apple.credential);
  // Apple sends the name only on the first authorization, so it is saved to the account now.
  const name = appleName(apple.fullName);
  if (name && !user.displayName) {
    // The sign-in already succeeded; without a name the profile row shows the provider instead.
    await updateProfile(user, { displayName: name }).catch(() => {});
  }
  return true;
}

/** What re-authentication leaves for revoking the provider's token; a Google account needs nothing. */
export type Reauth = { apple?: { authorizationCode: string | null } };

/**
 * Has the person confirm their account with its provider again, as deleting it needs a recent sign-in.
 * Resolves to null when they dismiss the dialog. Picking another account rejects with auth/user-mismatch.
 */
export async function reauthenticate(): Promise<Reauth | null> {
  const user = firebaseAuth().currentUser;
  if (!user) throw new Error('Not signed in');
  const provider = user.providerData[0]?.providerId;
  if (provider === 'apple.com') {
    const apple = await appleCredential();
    if (!apple) return null;
    await reauthenticateWithCredential(user, apple.credential);
    return { apple: { authorizationCode: apple.authorizationCode } };
  }
  if (provider === 'google.com') {
    const credential = await googleCredential();
    if (!credential) return null;
    try {
      await reauthenticateWithCredential(user, credential);
    } catch (e) {
      // On Android the picker reuses the last pick until Google Sign-In signs out,
      // so a wrong pick would come back on every retry.
      await GoogleSignin.signOut().catch(() => {});
      throw e;
    }
    return {};
  }
  throw new Error('Unsupported sign-in provider');
}

/**
 * Revokes the Sign in with Apple token of the signed-in account. The JS SDK only revokes access tokens,
 * which Apple's native dialog never hands out, so this sends the request Firebase's iOS SDK sends for a code.
 */
export async function revokeApple(authorizationCode: string) {
  if (!config?.apiKey) throw new Error('Firebase is not configured');
  const user = firebaseAuth().currentUser;
  if (!user) throw new Error('Not signed in');
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v2/accounts:revokeToken?key=${encodeURIComponent(config.apiKey)}`,
    {
      method: 'POST',
      // Sent as the iOS SDK sends it, so a key restricted to the iOS app still accepts the call.
      headers: {
        'Content-Type': 'application/json',
        'X-Ios-Bundle-Identifier': Constants.expoConfig?.ios?.bundleIdentifier ?? '',
      },
      body: JSON.stringify({
        providerId: 'apple.com',
        tokenType: 'CODE',
        token: authorizationCode,
        idToken: await user.getIdToken(),
      }),
    },
  );
  // fetch resolves on 4xx and 5xx too, so without this a refused revocation would pass unnoticed.
  if (!res.ok) throw new Error(`revokeToken ${res.status}`);
}

/** Removes Spend from the Google account's connected apps; needs the Google session reauthenticate opened. */
export async function revokeGoogle() {
  await GoogleSignin.revokeAccess();
}

export async function signOut() {
  await firebaseSignOut(firebaseAuth());
  await GoogleSignin.signOut().catch(() => {});
}
