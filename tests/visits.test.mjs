// Requires local demo-iris emulators. Exercise the actual app queries and cleanup with
// cold clients and more history than the old global limit could hold.
import assert from 'node:assert/strict';
import { deleteApp, initializeApp } from 'firebase/app';
import { collection, connectFirestoreEmulator, doc, getDocFromServer, getDocsFromServer, getFirestore, setDoc, updateDoc, writeBatch } from 'firebase/firestore';

import { deleteMemberData } from '../src/firebase/deleteAccount.ts';
import { friendQueries, postQueries } from '../src/firebase/postQueries.ts';
import { createVisit, editVisit } from '../src/firebase/visits.ts';

const apps = [];
function client(uid) {
  const app = initializeApp({ projectId: 'demo-iris', apiKey: 'demo' }, String(apps.length));
  apps.push(app);
  const db = getFirestore(app);
  connectFirestoreEmulator(db, '127.0.0.1', 8080, { mockUserToken: { sub: uid, user_id: uid } });
  return db;
}

const run = Date.now().toString(36);
const a = 'a' + run, b = 'b' + run;
const db = client(a), other = client(b);
const read = async (...path) => (await getDocFromServer(doc(other, ...path))).data();
const visit = { status: 'seen', caption: 'first', tags: [], artworkId: 'art', exhibitionId: 'show' + run };
const denied = (work) => assert.rejects(work, { code: 'permission-denied' });

try {
  for (const [uid, conn] of [[a, db], [b, other]]) {
    const batch = writeBatch(conn);
    batch.set(doc(conn, 'handles', uid), { uid });
    batch.set(doc(conn, 'users', uid), { handle: uid, name: uid, bio: '', want: [] });
    await batch.commit();
  }
  await denied(createVisit(db, a, 'bad' + run, { ...visit, caption: 'x'.repeat(1001), status: 'want' }));
  assert.equal(await read('posts', 'bad' + run), undefined);
  assert.deepEqual((await read('users', a)).want, []);
  await createVisit(db, a, 'wanted' + run, { ...visit, status: 'want' });
  assert.deepEqual((await read('users', a)).want, [visit.exhibitionId]);

  await createVisit(db, a, a, { ...visit, showTitle: 'old', withUserIds: [b] });
  await updateDoc(doc(other, 'posts', a), { [`reactions.${b}`]: { key: 'heart', at: 'now' } });
  await denied(editVisit(db, a, { ...visit, caption: 'x'.repeat(1001) }));
  assert.equal((await read('posts', a)).showTitle, 'old');
  await editVisit(db, a, { ...visit, caption: 'new', reactions: {}, userId: b });
  const edited = await read('posts', a);
  assert.equal(edited.showTitle, undefined);
  assert.equal(edited.withUserIds, undefined);
  assert.equal(edited.reactions[b].key, 'heart');
  assert.equal(edited.userId, a);
  console.log('✓ Rejected saves are atomic, edits clear fields and preserve reactions');

  await createVisit(other, b, b, { ...visit, withUserIds: [a, b] });
  await updateDoc(doc(db, 'posts', b), { [`reactions.${a}`]: { key: 'heart', at: 'now' } });
  for (let i = 0; i < 525; i += 75) {
    const batch = writeBatch(db);
    for (let j = i; j < i + 75; j++) {
      batch.set(doc(db, 'posts', a + j), { ...visit, userId: a, reactions: {}, createdAt: '2099-' + String(j).padStart(3, '0') });
    }
    await batch.commit();
  }
  const [own, tagged] = postQueries(other, 'member', a);
  assert.equal((await getDocsFromServer(own)).size, 527);
  assert.equal((await getDocsFromServer(tagged)).docs[0].id, b);
  assert.equal((await getDocsFromServer(postQueries(other, 'post', a)[0])).size, 1);
  assert.equal((await getDocsFromServer(postQueries(other, 'exhibition', visit.exhibitionId)[0])).size, 528);
  for (const size of [30, 60, 540]) {
    const page = await getDocsFromServer(friendQueries(other, [a], size)[0]);
    assert.equal(page.size, Math.min(size + 1, 527));
    assert.equal(page.docs[0].id, a + '524');
  }
  assert.equal(friendQueries(db, Array.from({ length: 31 }, (_, i) => String(i)), 30).length, 2);
  console.log('✓ Feed pages, profiles, tags, exhibitions and direct links include older visits');

  for (const [author, target, conn] of [[a, b, db], [b, a, other], [b, b, other]]) {
    await setDoc(doc(conn, 'posts', target, 'comments', author), { postId: target, userId: author, text: 'hi', createdAt: 'now' });
    if (author !== target) await setDoc(doc(conn, 'follows', author + '_' + target), { follower: author, followee: target, createdAt: 'now' });
  }
  await setDoc(doc(db, 'shows', a), { addedBy: a, title: 'shared' });
  await setDoc(doc(db, 'photos', a), { owner: a, path: 'users/' + a + '/pic', data: 'abc', width: 1, height: 1 });
  const plan = (host, invited) => ({ hostId: host, exhibitionId: 'e1', date: '2027-01-09', note: '', invited, going: [host], createdAt: 'now' });
  await setDoc(doc(db, 'plans', 'pa' + run), plan(a, [b]));
  await setDoc(doc(other, 'plans', 'pb' + run), plan(b, [a]));
  await updateDoc(doc(db, 'plans', 'pb' + run), { going: [b, a] });
  await setDoc(doc(other, 'plans', 'pc' + run), { ...plan(b, [a]), options: [{ date: '2027-01-09' }, { date: '2027-01-10' }] });
  await updateDoc(doc(db, 'plans', 'pc' + run), { maybe: [a], ['votes.' + a]: { picks: [0], at: 'now' }, ['suggestions.' + a]: { date: '2027-01-12', at: 'now' } });
  await updateDoc(doc(db, 'users', a), { deleting: true });
  await denied(setDoc(doc(other, 'posts', a, 'comments', 'late'), { postId: a, userId: b, text: 'late', createdAt: 'now' }));
  await denied(updateDoc(doc(db, 'posts', b), { withUserIds: [] }));
  await denied(createVisit(db, a, 'late' + run, visit));
  const cold = client(a);
  await deleteMemberData(cold, a);
  await deleteMemberData(cold, a);
  for (const name of ['photos', 'handles', 'users', 'posts']) assert.equal(await read(name, a), undefined);
  assert.equal((await getDocsFromServer(own)).size, 0);
  assert.equal((await getDocsFromServer(collection(other, 'posts', a, 'comments'))).size, 0);
  assert.equal(await read('posts', b, 'comments', a), undefined);
  assert.equal((await read('posts', b, 'comments', b)).text, 'hi');
  assert.deepEqual((await read('posts', b)).reactions, {});
  assert.deepEqual((await read('posts', b)).withUserIds, [b]);
  assert.deepEqual(await read('shows', a), { title: 'shared' });
  for (const id of [a + '_' + b, b + '_' + a]) assert.equal(await read('follows', id), undefined);
  assert.equal(await read('plans', 'pa' + run), undefined);
  assert.deepEqual((await read('plans', 'pb' + run)).going, [b]);
  assert.deepEqual((await read('plans', 'pb' + run)).invited, []);
  const pc = await read('plans', 'pc' + run);
  assert.deepEqual([pc.maybe, pc.invited, pc.votes, pc.suggestions], [[], [], {}, {}]);
  console.log('✓ Account cleanup verified from a cold client, including retry and shared data');
} finally {
  await Promise.all(apps.map(deleteApp));
}
