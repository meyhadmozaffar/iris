import { collection, documentId, limit, orderBy, query, where, type Firestore } from 'firebase/firestore';

export type PostScope = 'member' | 'exhibition' | 'post';

export function postQueries(db: Firestore, scope: PostScope, id: string) {
  const posts = collection(db, 'posts');
  switch (scope) {
    case 'member':
      return [query(posts, where('userId', '==', id)), query(posts, where('withUserIds', 'array-contains', id))];
    case 'exhibition':
      return [query(posts, where('exhibitionId', '==', id))];
    case 'post':
      return [query(posts, where(documentId(), '==', id))];
  }
}

export const PAGE_SIZE = 30;

// A member can follow more people than Firestore allows in one "in" query.
// The first N from each group always contain the first N in the merged feed.
export function friendQueries(db: Firestore, ids: string[], count: number) {
  const groups = [];
  for (let i = 0; i < ids.length; i += 30) {
    groups.push(query(collection(db, 'posts'), where('userId', 'in', ids.slice(i, i + 30)), orderBy('createdAt', 'desc'), limit(count + 1)));
  }
  return groups;
}
