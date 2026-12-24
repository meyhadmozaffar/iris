import { Ionicons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import { memo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { artFor } from '../data/reactions';
import { Post, ReactionKey, REACTIONS, User, VERDICTS } from '../data/types';
import { artworkById, coverPhoto, exhibitionById, postShowTitle, postWork, timeAgo, userOf, useReactionAction, venueById, visitedLabel, withNames } from '../store';
import { colors, fonts, radius, shadow } from '../theme';
import { ArtEmojiPicker, ReactionGlyph } from './ArtEmoji';
import { ArtImage, postAspect } from './ArtImage';
import { Avatar, Chip } from './ui';

export function ReactionBar({ post, compact }: { post: Post; compact?: boolean }) {
  const toggleReaction = useReactionAction();
  const [expanded, setExpanded] = useState(!compact);
  const [picking, setPicking] = useState(false);
  const hidden = REACTIONS.some(({ key }) => !post.reactions[key] && post.myReaction !== key);
  // Art emoji people picked, most used first (yours included even before the count catches up).
  const artKeys = Object.keys(post.reactions).filter((k) => k.startsWith('art:') && (post.reactions[k] > 0 || post.myReaction === k));
  if (post.myReaction?.startsWith('art:') && !artKeys.includes(post.myReaction)) artKeys.push(post.myReaction);
  artKeys.sort((a, b) => (post.reactions[b] ?? 0) - (post.reactions[a] ?? 0));
  const chip = (key: ReactionKey) => {
    const count = post.reactions[key] ?? 0;
    const mine = post.myReaction === key;
    return (
      <Pressable key={key} onPress={() => toggleReaction(post.id, key)} style={[styles.reaction, mine && styles.reactionMine]} accessibilityLabel={`React ${artFor(key)?.title ?? key}`} accessibilityState={{ selected: mine }}>
        <ReactionGlyph rkey={key} />
        {count > 0 && <Text style={[styles.reactionCount, mine && { color: colors.white }]}>{count}</Text>}
      </Pressable>
    );
  };
  return (
    <View style={styles.reactions}>
      {/* Collapsed, show only reactions people actually left, so nothing looks picked that wasn't. */}
      {REACTIONS.filter(({ key }) => expanded || post.reactions[key] || post.myReaction === key).map(({ key }) => chip(key))}
      {artKeys.map((k) => chip(k as ReactionKey))}
      {!expanded && hidden && (
        <Pressable onPress={() => setExpanded(true)} style={styles.reaction} accessibilityLabel={post.myReaction ? 'More reactions' : 'Add a reaction'}>
          <Ionicons name="happy-outline" size={16} color={colors.iris700} />
          <Ionicons name="add" size={12} color={colors.iris700} />
        </Pressable>
      )}
      {(expanded || !hidden) && (
        <Pressable onPress={() => setPicking(true)} style={styles.reaction} accessibilityLabel="React with art">
          <Ionicons name="color-palette-outline" size={16} color={colors.iris700} />
          <Ionicons name="add" size={12} color={colors.iris700} />
        </Pressable>
      )}
      <ArtEmojiPicker
        visible={picking}
        selected={post.myReaction ? artFor(post.myReaction)?.id : undefined}
        onClose={() => setPicking(false)}
        onPick={(a) => {
          setPicking(false);
          toggleReaction(post.id, `art:${a.id}`);
        }}
      />
    </View>
  );
}

// Names, avatars and comment handles can change independently of a visit.
export const PostCard = memo(function PostCard({ post, rank }: { post: Post; rank?: number; users: User[] }) {
  const user = userOf(post.userId);
  const exhibition = exhibitionById[post.exhibitionId];
  const venue = venueById[exhibition.venueId];
  const artwork = artworkById[post.artworkId];
  const work = postWork(post);
  const verdict = VERDICTS.find((v) => v.key === post.verdict);
  const extra = [withNames(post.withUserIds), visitedLabel(post)].filter(Boolean).join(' · ');

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Pressable onPress={() => router.push(`/user/${user.id}`)}>
          <Avatar user={user} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={styles.name} onPress={() => router.push(`/user/${user.id}`)}>
              {user.name}
            </Text>
          </View>
          <Text style={styles.meta} numberOfLines={1}>
            {post.status === 'want' ? 'wants to see' : 'saw'}{' '}
            <Text style={styles.metaStrong} onPress={() => router.push(`/exhibition/${exhibition.id}`)}>
              {postShowTitle(post)}
            </Text>
          </Text>
          {!!extra && (
            <Text style={styles.meta} numberOfLines={1}>
              {extra}
            </Text>
          )}
        </View>
        {rank ? <Text style={styles.rank}>#{rank}</Text> : <Text style={styles.time}>{timeAgo(post.createdAt)}</Text>}
      </View>

      <Pressable onPress={() => router.push(`/post/${post.id}`)}>
        <ArtImage artwork={artwork} photo={coverPhoto(post)} style={[styles.image, { aspectRatio: Math.max(postAspect(post, artwork), 0.8) }]} />
        {(post.photos?.length ?? 0) > 1 && (
          <View style={styles.multi}>
            <Ionicons name="images" size={12} color={colors.white} />
            <Text style={styles.multiText}>{post.photos!.length}</Text>
          </View>
        )}
        <View style={styles.venuePill}>
          <Ionicons name="location" size={12} color={colors.white} />
          <Text style={styles.venuePillText}>{post.venueName ? post.venueName : `${venue.name} · ${venue.city}`}</Text>
        </View>
        {post.status === 'want' && (
          <View style={[styles.verdict, { backgroundColor: colors.beard }]}>
            <Text style={[styles.verdictText, { color: colors.iris950 }]}><Ionicons name="bookmark-outline" size={13} /> Want to see</Text>
          </View>
        )}
        {verdict && (
          <View style={styles.verdict}>
            <Text style={styles.verdictText}>
              {verdict.emoji} {verdict.label}
            </Text>
          </View>
        )}
      </Pressable>

      <View style={styles.body}>
        <Text style={styles.artwork}>
          <Text style={{ fontStyle: 'italic' }}>{work.title}</Text>
          <Text style={styles.artworkBy}>
            {'  '}
            {work.artist}
            {work.year ? `, ${work.year}` : ''}
          </Text>
        </Text>
        <Text style={styles.caption}>{post.caption}</Text>
        {post.tags.length > 0 && (
          <View style={styles.tags}>
            {post.tags.map((t) => (
              <Chip key={t} label={`#${t}`} />
            ))}
          </View>
        )}
        <ReactionBar post={post} compact />
        {post.comments.length > 0 && (
          <Link href={`/post/${post.id}`} asChild>
            <Pressable style={{ marginTop: 8 }}>
              <Text style={styles.commentPreview} numberOfLines={1}>
                <Text style={{ fontWeight: '700', color: colors.ink }}>{userOf(post.comments[post.comments.length - 1].userId).handle}</Text>{' '}
                {post.comments[post.comments.length - 1].text}
              </Text>
              {post.comments.length > 1 && <Text style={styles.viewAll}>View all {post.comments.length} comments</Text>}
            </Pressable>
          </Link>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: radius.lg, marginBottom: 18, overflow: 'hidden', ...shadow },
  header: { flexDirection: 'row', alignItems: 'center', padding: 12 },
  name: { fontWeight: '700', color: colors.ink, fontSize: 15 },
  meta: { color: colors.muted, fontSize: 13, marginTop: 1 },
  metaStrong: { color: colors.iris700, fontWeight: '600' },
  time: { color: colors.muted, fontSize: 12 },
  rank: { color: colors.iris600, fontFamily: fonts.serif, fontSize: 22, fontWeight: '700' },
  image: { width: '100%', maxHeight: 460 },
  multi: { position: 'absolute', left: 10, top: 10, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(30,16,54,0.72)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  multiText: { color: colors.white, fontSize: 12, fontWeight: '700' },
  venuePill: { position: 'absolute', left: 10, bottom: 10, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(30, 16, 54, 0.72)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill },
  venuePillText: { color: colors.white, fontSize: 12, fontWeight: '600' },
  verdict: { position: 'absolute', right: 10, top: 10, backgroundColor: 'rgba(255,255,255,0.92)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill },
  verdictText: { fontSize: 12, fontWeight: '700', color: colors.iris800 },
  body: { padding: 14, paddingTop: 12 },
  artwork: { fontFamily: fonts.serif, fontSize: 17, color: colors.ink },
  artworkBy: { fontFamily: undefined, fontSize: 13, color: colors.muted, fontStyle: 'normal' },
  caption: { color: colors.ink, fontSize: 15, lineHeight: 21, marginTop: 6 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  reactions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  reaction: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill, backgroundColor: colors.iris50, borderWidth: 1, borderColor: colors.line },
  reactionMine: { backgroundColor: colors.iris600, borderColor: colors.iris600 },
  reactionEmoji: { fontSize: 15 },
  reactionCount: { fontSize: 13, fontWeight: '700', color: colors.iris800 },
  commentPreview: { color: colors.ink, fontSize: 14 },
  viewAll: { color: colors.muted, fontSize: 13, marginTop: 3 },
});
