// Security rules tests. Run with the emulators up: `npm run emulators`, then `npm run test:rules`.
// Each member gets their own Firebase app signed in with an emulator test token.
import { deleteApp, initializeApp } from 'firebase/app';
import { connectFirestoreEmulator, collectionGroup, deleteDoc, deleteField, doc, getDoc, getDocs, getFirestore, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { connectStorageEmulator, getStorage, ref, uploadBytes } from 'firebase/storage';

const HOST = '127.0.0.1';
const apps = [];
function as(uid) {
  const app = initializeApp({ projectId: 'demo-iris', apiKey: 'demo', storageBucket: 'demo-iris.appspot.com' }, `app-${uid ?? 'anon'}-${apps.length}`);
  apps.push(app);
  const db = getFirestore(app);
  const storage = getStorage(app);
  const token = uid ? { mockUserToken: { sub: uid, user_id: uid } } : {};
  connectFirestoreEmulator(db, HOST, 8080, token);
  connectStorageEmulator(storage, HOST, 9199, token);
  return { db, storage };
}

let pass = 0, fail = 0;
async function expect(label, shouldWork, fn) {
  let ok;
  try { await fn(); ok = true; } catch (e) { ok = false; if (shouldWork) console.log('   ', e.code || e.message); }
  const good = ok === shouldWork;
  good ? pass++ : fail++;
  console.log(`${good ? '✓' : '✗ FAIL'}  ${shouldWork ? 'allowed' : 'blocked'}: ${label}`);
}

const run = Date.now().toString(36);
const A = `alice_${run}`, B = `bob_${run}`, C = `carol_${run}`;
const a = as(A), b = as(B), c = as(C), anon = as(null);
const profile = (handle) => ({ name: 'Test', handle, bio: '', want: [], createdAt: new Date().toISOString() });

async function createProfile(who, uid, handle) {
  const batch = writeBatch(who.db);
  batch.set(doc(who.db, 'handles', handle), { uid });
  batch.set(doc(who.db, 'users', uid), profile(handle));
  await batch.commit();
}

const ha = `a${run}`.slice(0, 20), hb = `b${run}`.slice(0, 20);
await expect('Alice creates her profile and claims a handle', true, () => createProfile(a, A, ha));
await expect('Bob creates his profile', true, () => createProfile(b, B, hb));
await expect('Carol claims a handle Alice already has', false, () => createProfile(c, C, ha));
await expect('Carol claims a handle in Alice’s name', false, () => setDoc(doc(c.db, 'handles', `c${run}`.slice(0, 20)), { uid: A }));
await expect('Signed-out visitor reads profiles', false, () => getDoc(doc(anon.db, 'users', A)));
await expect('Bob reads Alice’s profile', true, () => getDoc(doc(b.db, 'users', A)));
await expect('Bob edits Alice’s profile', false, () => updateDoc(doc(b.db, 'users', A), { bio: 'hacked' }));
await expect('Alice edits her own bio', true, () => updateDoc(doc(a.db, 'users', A), { bio: 'Hi' }));
await expect('Alice writes a 500-character bio', false, () => updateDoc(doc(a.db, 'users', A), { bio: 'x'.repeat(500) }));

await expect('Bob follows Alice', true, () => setDoc(doc(b.db, 'follows', `${B}_${A}`), { follower: B, followee: A, createdAt: 'now' }));
await expect('Carol makes Bob follow her', false, () => setDoc(doc(c.db, 'follows', `${B}_${C}`), { follower: B, followee: C, createdAt: 'now' }));
await expect('Bob follows himself', false, () => setDoc(doc(b.db, 'follows', `${B}_${B}`), { follower: B, followee: B, createdAt: 'now' }));
await expect('Carol deletes Bob’s follow of Alice', false, () => deleteDoc(doc(c.db, 'follows', `${B}_${A}`)));

const post = `p_${run}`;
const base = { userId: A, exhibitionId: 'e_krasner_pollock', artworkId: 'a_krasner', status: 'seen', caption: 'Hello', tags: [], reactions: {}, createdAt: new Date().toISOString() };
await expect('Alice posts a visit', true, () => setDoc(doc(a.db, 'posts', post), base));
await expect('Bob posts a visit as Alice', false, () => setDoc(doc(b.db, 'posts', `x_${run}`), base));
await expect('Bob edits Alice’s caption', false, () => updateDoc(doc(b.db, 'posts', post), { caption: 'hacked' }));
await expect('Alice edits her caption', true, () => updateDoc(doc(a.db, 'posts', post), { caption: 'Edited' }));
await expect('Alice gives herself fake reactions from Bob', false, () => updateDoc(doc(a.db, 'posts', post), { [`reactions.${B}`]: { key: 'heart', at: 'now' } }));
await expect('Bob reacts ❤️', true, () => updateDoc(doc(b.db, 'posts', post), { [`reactions.${B}`]: { key: 'heart', at: 'now' } }));
await expect('Carol removes Bob’s reaction', false, () => updateDoc(doc(c.db, 'posts', post), { [`reactions.${B}`]: deleteField() }));
await expect('Bob removes his own reaction', true, () => updateDoc(doc(b.db, 'posts', post), { [`reactions.${B}`]: deleteField() }));
const cm = (id) => doc(b.db, 'posts', post, 'comments', id);
const cmd = (who, id) => doc(who.db, 'posts', post, 'comments', id);
const comment = (userId, text = 'Nice') => ({ postId: post, userId, text, createdAt: 'now' });
await expect('Bob comments', true, () => setDoc(cm('c1'), comment(B)));
await expect('Carol comments as Bob', false, () => setDoc(cmd(c, 'c2'), comment(B, 'fake')));
await expect('Carol comments as herself', true, () => setDoc(cmd(c, 'c3'), comment(C, 'Same!')));
await expect('Carol posts a 600-character comment', false, () => setDoc(cmd(c, 'c4'), comment(C, 'x'.repeat(600))));
await expect('Carol comments on a post that doesn’t exist', false, () => setDoc(doc(c.db, 'posts', 'nope', 'comments', 'c5'), { ...comment(C), postId: 'nope' }));
await expect('Carol edits Bob’s comment', false, () => setDoc(cmd(c, 'c1'), comment(C, 'mine now')));
await expect('Carol deletes Bob’s comment', false, () => deleteDoc(cmd(c, 'c1')));
await expect('Carol deletes her own comment', true, () => deleteDoc(cmd(c, 'c3')));
await expect('Alice deletes Bob’s comment on her post', true, () => deleteDoc(cmd(a, 'c1')));
await expect('Signed-out visitor reads comments', false, () => getDocs(collectionGroup(anon.db, 'comments')));
await expect('Bob reads all comments', true, () => getDocs(collectionGroup(b.db, 'comments')));
await expect('Bob deletes Alice’s post', false, () => deleteDoc(doc(b.db, 'posts', post)));
await expect('Alice deletes her post', true, () => deleteDoc(doc(a.db, 'posts', post)));

const photo = (owner, extra = {}) => ({ owner, path: `users/${owner}/posts/p1/1.jpg`, data: 'abc', width: 10, height: 10, createdAt: 'now', ...extra });
await expect('Alice saves a photo', true, () => setDoc(doc(a.db, 'photos', `ph1_${run}`), photo(A)));
await expect('Bob reads Alice’s photo', true, () => getDoc(doc(b.db, 'photos', `ph1_${run}`)));
await expect('Signed-out visitor reads a photo', false, () => getDoc(doc(anon.db, 'photos', `ph1_${run}`)));
await expect('Bob saves a photo as Alice', false, () => setDoc(doc(b.db, 'photos', `ph2_${run}`), photo(A)));
await expect('Bob saves a photo into Alice’s folder', false, () => setDoc(doc(b.db, 'photos', `ph3_${run}`), photo(B, { path: `users/${A}/x.jpg` })));
await expect('Bob saves an 800 KB photo', false, () => setDoc(doc(b.db, 'photos', `ph4_${run}`), photo(B, { data: 'x'.repeat(800000) })));
await expect('Bob replaces Alice’s photo', false, () => setDoc(doc(b.db, 'photos', `ph1_${run}`), photo(B)));
await expect('Bob deletes Alice’s photo', false, () => deleteDoc(doc(b.db, 'photos', `ph1_${run}`)));
await expect('Alice deletes her photo', true, () => deleteDoc(doc(a.db, 'photos', `ph1_${run}`)));

const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
await expect('Alice uploads a photo to her folder', true, () => uploadBytes(ref(a.storage, `users/${A}/posts/x/1.jpg`), jpeg, { contentType: 'image/jpeg' }));
await expect('Bob uploads into Alice’s folder', false, () => uploadBytes(ref(b.storage, `users/${A}/posts/x/2.jpg`), jpeg, { contentType: 'image/jpeg' }));
await expect('Alice uploads a non-image file', false, () => uploadBytes(ref(a.storage, `users/${A}/evil.html`), new TextEncoder().encode('<script>'), { contentType: 'text/html' }));

// Shared visit plans.
const plan = `pl_${run}`;
const planDoc = { hostId: A, exhibitionId: 'e_krasner_pollock', date: '2027-01-09', note: 'Front steps at 2', invited: [B], going: [A], createdAt: new Date().toISOString() };
await expect('Alice makes a plan and invites Bob', true, () => setDoc(doc(a.db, 'plans', plan), planDoc));
await expect('Bob makes a plan in Alice’s name', false, () => setDoc(doc(b.db, 'plans', `x${plan}`), planDoc));
await expect('Alice makes a plan with Bob already going', false, () => setDoc(doc(a.db, 'plans', `y${plan}`), { ...planDoc, going: [A, B] }));
await expect('Alice makes a plan with a bad date', false, () => setDoc(doc(a.db, 'plans', `z${plan}`), { ...planDoc, date: 'soon' }));
await expect('Alice makes a plan for 2:30 PM', true, () => setDoc(doc(a.db, 'plans', `t${plan}`), { ...planDoc, time: '14:30' }));
await expect('Alice makes a plan for 25:00', false, () => setDoc(doc(a.db, 'plans', `u${plan}`), { ...planDoc, time: '25:00' }));
await expect('Alice moves her plan to 11:00', true, () => updateDoc(doc(a.db, 'plans', `t${plan}`), { time: '11:00' }));
await expect('Bob changes the time', false, () => updateDoc(doc(b.db, 'plans', `t${plan}`), { time: '12:00' }));
await expect('Bob reads the plan', true, () => getDoc(doc(b.db, 'plans', plan)));
await expect('Bob joins', true, () => updateDoc(doc(b.db, 'plans', plan), { going: [A, B] }));
await expect('Carol signs Bob up twice', false, () => updateDoc(doc(c.db, 'plans', plan), { going: [A, B, B] }));
await expect('Carol removes Bob', false, () => updateDoc(doc(c.db, 'plans', plan), { going: [A] }));
await expect('Bob changes the day', false, () => updateDoc(doc(b.db, 'plans', plan), { date: '2027-01-10' }));
await expect('Bob removes Alice, the host', false, () => updateDoc(doc(b.db, 'plans', plan), { going: [B] }));
await expect('Bob leaves', true, () => updateDoc(doc(b.db, 'plans', plan), { going: [A] }));
await expect('Bob drops his invitation', true, () => updateDoc(doc(b.db, 'plans', plan), { invited: [] }));
await expect('Alice changes the day and note', true, () => updateDoc(doc(a.db, 'plans', plan), { date: '2027-01-10', note: 'Changed' }));
await expect('Alice adds Bob to going herself', false, () => updateDoc(doc(a.db, 'plans', plan), { going: [A, B] }));
const op = `o${plan}`;
const optionsDoc = { ...planDoc, options: [{ date: '2027-01-09', time: 'afternoon' }, { date: '2027-01-10' }, { date: '2027-01-11', time: '11:30' }] };
await expect('Alice offers 3 options', true, () => setDoc(doc(a.db, 'plans', op), optionsDoc));
await expect('Alice offers 4 options', false, () => setDoc(doc(a.db, 'plans', `p${plan}`), { ...optionsDoc, options: [...optionsDoc.options, { date: '2027-01-12' }] }));
await expect('Alice plans for the afternoon', true, () => setDoc(doc(a.db, 'plans', `q${plan}`), { ...planDoc, time: 'afternoon' }));
await expect('Alice plans for "noon"', false, () => setDoc(doc(a.db, 'plans', `r${plan}`), { ...planDoc, time: 'noon' }));
await expect('Alice creates a plan with a vote already in it', false, () => setDoc(doc(a.db, 'plans', `s${plan}`), { ...planDoc, votes: { [B]: { picks: [0], at: 'now' } } }));
await expect('Bob (invited) votes', true, () => updateDoc(doc(b.db, 'plans', op), { [`votes.${B}`]: { picks: [0, 2], at: 'now' } }));
await expect('Bob votes for Carol', false, () => updateDoc(doc(b.db, 'plans', op), { [`votes.${C}`]: { picks: [1], at: 'now' } }));
await expect('Carol (not invited, no answer) votes', false, () => updateDoc(doc(c.db, 'plans', op), { [`votes.${C}`]: { picks: [1], at: 'now' } }));
await expect('Carol votes and marks maybe', true, () => updateDoc(doc(c.db, 'plans', op), { [`votes.${C}`]: { picks: [1], at: 'now' }, maybe: [C] }));
await expect('Bob suggests another time', true, () => updateDoc(doc(b.db, 'plans', op), { [`suggestions.${B}`]: { date: '2027-01-14', time: 'evening', at: 'now' } }));
await expect('Bob says maybe', true, () => updateDoc(doc(b.db, 'plans', op), { maybe: [C, B] }));
await expect('Bob switches maybe to can’t go in one step', true, () => updateDoc(doc(b.db, 'plans', op), { maybe: [C], declined: [B] }));
await expect('Bob marks Carol as can’t go', false, () => updateDoc(doc(b.db, 'plans', op), { maybe: [], declined: [B, C] }));
await expect('Alice changes Bob’s vote', false, () => updateDoc(doc(a.db, 'plans', op), { [`votes.${B}`]: { picks: [1], at: 'now' } }));
await expect('Alice marks Bob as maybe', false, () => updateDoc(doc(a.db, 'plans', op), { maybe: [C, B] }));
await expect('Alice picks Bob’s suggestion (clears options, votes, suggestions)', true, () => updateDoc(doc(a.db, 'plans', op), { date: '2027-01-14', time: 'evening', options: deleteField(), votes: deleteField(), suggestions: deleteField() }));
await expect('Bob cancels Alice’s plan', false, () => deleteDoc(doc(b.db, 'plans', plan)));
await expect('Alice cancels her plan', true, () => deleteDoc(doc(a.db, 'plans', plan)));

await Promise.all(apps.map((x) => deleteApp(x)));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
