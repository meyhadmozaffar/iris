import Anthropic from '@anthropic-ai/sdk';
import { initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore, Timestamp } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import { defineSecret } from 'firebase-functions/params';
import { HttpsError, onCall } from 'firebase-functions/https';

import { cleanInput, identify } from './identify.js';

initializeApp();
const db = getFirestore();
const apiKey = defineSecret('ANTHROPIC_API_KEY');

/** Photos named per day (UTC): by one member, and by everyone together. These cap what a day can cost. */
const MEMBER_LIMIT = 30;
const TOTAL_LIMIT = 300;

/** Counts one photo against today's limits, or refuses. Members can't read or change the counts. */
async function countOne(uid) {
  const day = new Date().toISOString().slice(0, 10);
  const usage = db.collection('namingUsage');
  const mine = usage.doc(`${day}_${uid}`);
  const total = usage.doc(`${day}_total`);
  // Firestore deletes the counts itself after this (the TTL policy in firestore.indexes.json).
  const expiresAt = Timestamp.fromMillis(Date.now() + 2 * 86_400_000);
  await db.runTransaction(async (tx) => {
    const [member, a, b] = await tx.getAll(db.doc(`users/${uid}`), mine, total);
    if (!member.exists || member.get('deleting')) throw new HttpsError('permission-denied', 'Members only.');
    if ((a.get('count') ?? 0) >= MEMBER_LIMIT || (b.get('count') ?? 0) >= TOTAL_LIMIT) throw new HttpsError('resource-exhausted', 'Daily limit reached.');
    for (const ref of [mine, total]) tx.set(ref, { count: FieldValue.increment(1), expiresAt }, { merge: true });
  });
}

/** Suggests the title and artist of the artwork in a member's photo. The photo is not stored. */
export const nameArtwork = onCall({ region: 'us-central1', secrets: [apiKey], timeoutSeconds: 120, memory: '512MiB', maxInstances: 5 }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in first.');
  const input = cleanInput(request.data);
  if (!input) throw new HttpsError('invalid-argument', 'Send a JPEG photo.');
  await countOne(request.auth.uid);
  try {
    return await identify(new Anthropic({ apiKey: apiKey.value(), timeout: 45_000, maxRetries: 1 }), input);
  } catch (error) {
    // Only the kind of failure is logged, never the photo or the show.
    logger.error('Naming failed', { status: error instanceof Anthropic.APIError ? error.status : undefined, reason: error instanceof Anthropic.APIError ? error.name : String(error?.message).slice(0, 200) });
    throw new HttpsError('unavailable', 'Couldn’t name this photo.');
  }
});
