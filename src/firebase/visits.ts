import { arrayUnion, deleteField, doc, updateDoc, writeBatch, type Firestore } from 'firebase/firestore';

import type { NewPost } from '../store';

export async function createVisit(db: Firestore, uid: string, id: string, input: NewPost) {
  const batch = writeBatch(db);
  batch.set(doc(db, 'posts', id), { ...input, userId: uid, reactions: {}, createdAt: new Date().toISOString() });
  if (input.status === 'want') {
    batch.update(doc(db, 'users', uid), { want: arrayUnion(input.exhibitionId) });
  }
  await batch.commit();
}

export async function editVisit(db: Firestore, id: string, input: NewPost) {
  // Undo can supply a full display Post. Never write derived data or other members' reactions.
  const { exhibitionId, artworkId, status, caption, tags } = input;
  const fields = { exhibitionId, artworkId, status, caption, tags };
  const optional = ['verdict', 'photos', 'visitedAt', 'withUserIds', 'showTitle', 'venueName', 'artworkTitle', 'artistName'] as const;
  await updateDoc(doc(db, 'posts', id), {
    ...fields,
    ...Object.fromEntries(optional.map((key) => [key, input[key] ?? deleteField()])),
  });
}
