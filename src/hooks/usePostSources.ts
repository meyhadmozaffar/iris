import { onSnapshot, type Query } from 'firebase/firestore';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { db } from '../firebase';
import { friendQueries, PAGE_SIZE, postQueries, type PostScope } from '../firebase/postQueries';
import type { PostDoc } from '../store';

type Row = { id: string; d: PostDoc };

// Publish a coherent result once every query has delivered its first snapshot.
function listen(queries: Query[], publish: (rows: Row[]) => void, fail: () => void) {
  const groups = new Map<number, Row[]>();
  const stops = queries.map((source, i) => onSnapshot(source, (snapshot) => {
    groups.set(i, snapshot.docs.map((row) => ({ id: row.id, d: row.data() as PostDoc })));
    if (groups.size === queries.length) publish([...groups.values()].flat());
  }, fail));
  return () => stops.forEach((stop) => stop());
}

export function usePostSources(me: string, following: Set<string>, report: (message: string) => void) {
  const [sources, setSources] = useState<Map<symbol, Row[]>>(() => new Map());
  const [count, setCount] = useState(PAGE_SIZE);
  const [friends, setFriends] = useState<{ key: string; rows: Row[] }>();
  const fail = useCallback(() => report('Couldn’t load visits. Check your connection and try again.'), [report]);

  const watchPosts = useCallback((scope: PostScope, id: string, ready?: () => void) => {
    if (!me || !id) return;
    const key = Symbol();
    const stop = listen(postQueries(db, scope, id), (rows) => {
      setSources((prev) => new Map(prev).set(key, rows));
      ready?.();
    }, fail);
    return () => {
      stop();
      setSources((prev) => {
        const next = new Map(prev);
        next.delete(key);
        return next;
      });
    };
  }, [me, fail]);

  useEffect(() => watchPosts('member', me), [me, watchPosts]);

  // Ignore unrelated changes in the global follows listener. Keep the current page
  // visible while expanding the live window, so the list retains its scroll position.
  const key = JSON.stringify([...following].sort());
  useEffect(() => {
    if (!me || key === '[]') return;
    return listen(friendQueries(db, JSON.parse(key), count), (rows) => {
      rows.sort((a, b) => b.d.createdAt.localeCompare(a.d.createdAt) || b.id.localeCompare(a.id));
      setFriends({ key, rows });
    }, fail);
  }, [me, key, count, fail]);

  const { postDocs, friendPage, moreFriends } = useMemo(() => {
    const feed = friends?.key === key ? friends.rows : [];
    const page = feed.slice(0, count);
    const unique = new Map(page.map((row) => [row.id, row]));
    for (const rows of sources.values()) {
      for (const row of rows) unique.set(row.id, row);
    }
    return {
      postDocs: [...unique.values()],
      friendPage: new Set(page.map((row) => row.id)),
      moreFriends: feed.length > count,
    };
  }, [sources, friends, key, count]);

  const loadMoreFriends = useCallback(() => setCount((n) => n + PAGE_SIZE), []);
  return { postDocs, watchPosts, friendPage, moreFriends, loadMoreFriends };
}
