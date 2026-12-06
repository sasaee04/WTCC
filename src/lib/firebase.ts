import { initializeApp, FirebaseOptions } from 'firebase/app';
import { getAuth, GoogleAuthProvider, Auth } from 'firebase/auth';

const configModules = import.meta.glob('../../firebase-applet-config.json', {
  eager: true,
}) as Record<string, { default?: FirebaseOptions } | FirebaseOptions>;

const rawEntry = Object.values(configModules)[0];
const firebaseConfig: FirebaseOptions | null =
  rawEntry && 'default' in rawEntry && rawEntry.default
    ? rawEntry.default
    : rawEntry && 'apiKey' in rawEntry
      ? (rawEntry as FirebaseOptions)
      : null;

let resolvedAuth: Auth | null = null;
let resolvedProvider: GoogleAuthProvider | null = null;

if (firebaseConfig?.apiKey && firebaseConfig?.projectId) {
  const app = initializeApp(firebaseConfig);
  resolvedAuth = getAuth(app);
  resolvedProvider = new GoogleAuthProvider();
  resolvedProvider.setCustomParameters({ prompt: 'select_account' });
}

export const auth = resolvedAuth;
export const googleAuthProvider = resolvedProvider;
export const isFirebaseConfigured = Boolean(resolvedAuth);
