import {
  arrayRemove, collection, collectionGroup, deleteField, doc, documentId, FieldPath,
  getDocFromServer, getDocsFromServer, limit, orderBy, query, startAfter,
  updateDoc, where, writeBatch,
  type Firestore, type Query, type QueryDocumentSnapshot,
} from 'firebase/firestore';

// Always read the server. An empty offline cache cannot establish that deletion finished.
async function scan(source: Query, visit: (rows: QueryDocumentSnapshot[]) => Promise<void>, size = 100) {
  let cursor: QueryDocumentSnapshot | undefined;
  for (;;) {
    const page = await getDocsFromServer(query(source, orderBy(documentId()), ...(cursor ? [startAfter(cursor)] : []), limit(size)));
    if (page.empty) return;
    await visit(page.docs);
    if (page.size < size) return;
    cursor = page.docs[page.size - 1];
  }
}

export async function deleteMemberData(db: Firestore, uid: string) {
  const profile = doc(db, 'users', uid);
  const member = await getDocFromServer(profile);
  // Rules stop new inbound follows and comments while the account is being removed.
  if (member.exists()) await updateDoc(profile, { deleting: true });

  const owned = (name: string, field: string) => query(collection(db, name), where(field, '==', uid));
  const posts = collection(db, 'posts');
  const mine = owned('posts', 'userId');
  const comments = collectionGroup(db, 'comments');
  const follows = [owned('follows', 'follower'), owned('follows', 'followee')];
  const photos = owned('photos', 'owner');
  const handles = owned('handles', 'uid');
  const ownIds = new Set<string>();

  async function remove(rows: QueryDocumentSnapshot[]) {
    if (!rows.length) return;
    const batch = writeBatch(db);
    for (const row of rows) batch.delete(row.ref);
    await batch.commit();
  }

  // Legacy reactions are maps keyed by uid, with no reverse index. Scan in bounded
  // pages, preserving other people's reactions and the posts containing them.
  const reacted = (row: QueryDocumentSnapshot) => Object.hasOwn(row.data().reactions ?? {}, uid);
  await scan(posts, async (rows) => {
    const batch = writeBatch(db);
    let changed = false;
    for (const row of rows) {
      if (row.data().userId === uid) ownIds.add(row.id);
      else if (reacted(row)) {
        batch.update(row.ref, new FieldPath('reactions', uid), deleteField());
        changed = true;
      }
    }
    if (changed) await batch.commit();
  });

  // Plans: delete the ones they host, and take them off everyone else's (answers, votes, suggestions, invites).
  const plans = collection(db, 'plans');
  const hosted = owned('plans', 'hostId');
  const answered = (['going', 'maybe', 'declined'] as const).map((f) => query(plans, where(f, 'array-contains', uid)));
  const invitedTo = query(plans, where('invited', 'array-contains', uid));
  await scan(hosted, remove);
  // Votes and suggestions only come from people who are invited or answered, so these queries find them all.
  for (const source of [...answered, invitedTo]) {
    await scan(source, async (rows) => {
      const batch = writeBatch(db);
      for (const row of rows) {
        batch.update(row.ref, 'going', arrayRemove(uid), 'maybe', arrayRemove(uid), 'declined', arrayRemove(uid),
          new FieldPath('votes', uid), deleteField(), new FieldPath('suggestions', uid), deleteField());
      }
      await batch.commit();
    });
  }
  await scan(invitedTo, async (rows) => {
    const batch = writeBatch(db);
    for (const row of rows) batch.update(row.ref, { invited: arrayRemove(uid) });
    await batch.commit();
  });

  const tagged = query(posts, where('withUserIds', 'array-contains', uid));
  await scan(tagged, async (rows) => {
    const batch = writeBatch(db);
    for (const row of rows) batch.update(row.ref, { withUserIds: arrayRemove(uid) });
    await batch.commit();
  });

  // Keep parents until child cleanup succeeds so a retry can still find every thread.
  const related = (row: QueryDocumentSnapshot) => row.data().userId === uid || ownIds.has(row.ref.parent.parent!.id);
  await scan(comments, async (rows) => remove(rows.filter(related)), 10);
  await scan(mine, remove);
  for (const source of follows) await scan(source, remove);
  await scan(photos, remove, 8); // Each JPEG can approach 700 KB.

  const incomplete = () => { throw new Error('Account cleanup incomplete. Retry deletion.'); };
  await scan(posts, async (rows) => {
    if (rows.some((row) => row.data().userId === uid || reacted(row))) incomplete();
  });
  await scan(comments, async (rows) => {
    if (rows.some(related)) incomplete();
  });
  for (const source of [...follows, photos, tagged, hosted, ...answered, invitedTo]) {
    if (!(await getDocsFromServer(query(source, limit(1)))).empty) incomplete();
  }

  // Keep shared catalog entries, but remove their contributor reference.
  await scan(owned('shows', 'addedBy'), async (rows) => {
    const batch = writeBatch(db);
    for (const row of rows) batch.update(row.ref, { addedBy: deleteField() });
    await batch.commit();
  });
  const current = member.data()?.handle;
  await scan(handles, async (rows) => remove(rows.filter((row) => row.id !== current)));
  if (member.exists()) {
    const batch = writeBatch(db);
    if (current) {
      const handle = doc(db, 'handles', current);
      if ((await getDocFromServer(handle)).data()?.uid === uid) batch.delete(handle);
    }
    batch.delete(profile);
    await batch.commit();
  }
  if ((await getDocFromServer(profile)).exists()) incomplete();
  for (const source of [handles, owned('shows', 'addedBy')]) {
    if (!(await getDocsFromServer(query(source, limit(1)))).empty) incomplete();
  }
}
