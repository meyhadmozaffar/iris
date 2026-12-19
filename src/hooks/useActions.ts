import { useCallback } from 'react';

import { useToast } from '../components/Toast';
import { haptics } from '../feedback';
import { exhibitionById, userById, useStore } from '../store';

/** Want-to-see toggle with a confirming toast and Undo. */
export function useToggleWant() {
  const { wantToSee, setWant } = useStore();
  const toast = useToast();
  return useCallback(
    (exhibitionId: string) => {
      const was = wantToSee.has(exhibitionId);
      setWant(exhibitionId, !was);
      haptics.tap();
      const title = exhibitionById[exhibitionId].title;
      toast({
        message: was ? `Removed ${title} from Want to see` : `Saved ${title} to Want to see`,
        icon: was ? 'bookmark-outline' : 'bookmark',
        actionLabel: 'Undo',
        onAction: () => setWant(exhibitionId, was),
      });
    },
    [wantToSee, setWant, toast],
  );
}

/** Follow toggle with a confirming toast and Undo. */
export function useToggleFollow() {
  const { following, setFollow } = useStore();
  const toast = useToast();
  return useCallback(
    (userId: string) => {
      const was = following.has(userId);
      setFollow(userId, !was);
      haptics.tap();
      const name = userById[userId].name;
      toast({
        message: was ? `Unfollowed ${name}` : `Following ${name}`,
        icon: was ? 'person-remove-outline' : 'person-add',
        actionLabel: 'Undo',
        onAction: () => setFollow(userId, was),
      });
    },
    [following, setFollow, toast],
  );
}
