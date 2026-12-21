// Run against the Auth emulator only, with independent sessions for two phones.
import assert from 'node:assert/strict';
import { deleteApp, initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, signInAnonymously } from 'firebase/auth';
import { authenticate } from '../src/firebase/accounts.ts';

function phone(name) {
  const auth = getAuth(initializeApp({ projectId: 'demo-iris', apiKey: 'demo-key' }, name));
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  return auth;
}

const original = phone('original');
const fresh = phone('fresh');
const email = `iris-${Date.now()}@example.com`;
const password = 'Test-password-123';
try {
  const { user } = await signInAnonymously(original);
  const uid = user.uid;
  await authenticate(original, 'link', email, password);
  assert.equal(original.currentUser.uid, uid);
  assert.equal(original.currentUser.isAnonymous, false);
  await assert.rejects(authenticate(fresh, 'login', email, 'incorrect'));
  assert.equal(fresh.currentUser, null);
  await authenticate(fresh, 'login', ' ' + email + ' ', password);
  assert.equal(fresh.currentUser.uid, uid);
  await assert.rejects(authenticate(fresh, 'reauth', email, 'incorrect'));
  await authenticate(fresh, 'reauth', email, password);
  const other = phone('new');
  try {
    await authenticate(other, 'create', 'new-' + email, password);
    assert.notEqual(other.currentUser.uid, uid);
  } finally {
    await deleteApp(other.app);
  }
} finally {
  await Promise.all([deleteApp(original.app), deleteApp(fresh.app)]);
}
