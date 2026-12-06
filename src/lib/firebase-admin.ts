import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth, Auth } from 'firebase-admin/auth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const configPath = path.resolve(__dirname, '../../firebase-applet-config.json');

let resolvedAuth: Auth | null = null;

try {
  if (fs.existsSync(configPath)) {
    const raw = fs.readFileSync(configPath, 'utf-8');
    const firebaseConfig = JSON.parse(raw) as { projectId?: string };
    if (firebaseConfig.projectId) {
      if (!getApps().length) {
        initializeApp({
          projectId: firebaseConfig.projectId,
        });
      }
      resolvedAuth = getAuth();
    }
  } else if (process.env.FIREBASE_PROJECT_ID) {
    if (!getApps().length) {
      initializeApp({
        projectId: process.env.FIREBASE_PROJECT_ID,
      });
    }
    resolvedAuth = getAuth();
  }
} catch (err) {
  console.warn('Firebase Admin initialization skipped (config unavailable):', err);
  resolvedAuth = null;
}

export const adminAuth: Auth | null = resolvedAuth;
