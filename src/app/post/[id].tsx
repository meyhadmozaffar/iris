import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { ComponentRef, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { CityStamp, cityStampFor } from '../../components/CityStamp';
import { ArtImage, postAspect } from '../../components/ArtImage';
import { ReactionBar } from '../../components/PostCard';
import { Companions } from '../../components/Companions';
import { useToast } from '../../components/Toast';
import { Avatar, Chip } from '../../components/ui';
import { VERDICTS } from '../../data/types';
import { isLocalPhoto } from '../../firebase/photos';
import { haptics } from '../../feedback';
import { artworkById, coverPhoto, exhibitionById, postShowTitle, postWork, timeAgo, userOf, usePostScope, useStore, venueById, visitedLabel } from '../../store';
import { colors, fonts, noWebOutline, radius } from '../../theme';

export default function PostDetail() {
  // `photo` (counted from 1) opens the post on that photo.
  const { id, photo: startPhoto } = useLocalSearchParams<{ id: string; photo?: string }>();
  const { posts, me, addComment, deleteComment, restoreComment, removePost, restorePost } = useStore();
  const loaded = usePostScope('post', id);
  // Lift the comment bar by the real header height (it varies by iPhone), so the keyboard never covers it.
  const headerHeight = useHeaderHeight();
  const toast = useToast();
  const commentInput = useRef<ComponentRef<typeof TextInput>>(null);
  const [draft, setDraft] = useState('');
  const strip = useRef<ComponentRef<typeof ScrollView>>(null);
  const [shown, setShown] = useState(() => Math.max(0, (parseInt(startPhoto ?? '', 10) || 1) - 1));
  const post = posts.find((p) => p.id === id);
  if (!post && !loaded) return <Text style={{ padding: 40 }}>Loading visit…</Text>;
  if (!post) return <Text style={{ padding: 40 }}>Post not found.</Text>;

  const user = userOf(post.userId);
  const artwork = artworkById[post.artworkId];
  const photos = post.photos ?? [];
  const current = photos[Math.min(shown, photos.length - 1)];
  // With several photos, the heading follows the one being viewed.
  const work = current ? { title: current.artworkTitle || 'Untitled', artist: current.artistName || 'Unknown artist', year: '' } : postWork(post);
  const exhibition = exhibitionById[post.exhibitionId];
  const venue = venueById[exhibition.venueId];
  const verdict = VERDICTS.find((v) => v.key === post.verdict);

  // While the optimistic visit has local photos, its Firestore document does not exist yet.
  const uploading = photos.some(({ photo }) => isLocalPhoto(photo));
  const waitForPhotos = () => toast({ message: 'Photos are still saving. Try again in a moment.' });
  const send = () => {
    if (!draft.trim()) return;
    if (uploading) return waitForPhotos();
    addComment(post.id, draft.trim());
    commentInput.current?.clear();
    setDraft('');
    haptics.tap();
  };

  const remove = () => {
    const removed = removePost(post.id);
    if (!removed) return;
    haptics.warning();
    // Opened from a link there may be nothing to go back to.
    if (router.canGoBack()) router.back();
    else router.replace('/profile');
    toast({ message: 'Post deleted', icon: 'trash-outline', actionLabel: 'Undo', onAction: () => restorePost(removed.post, removed.index) });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={headerHeight}>
      <ScrollView style={{ flex: 1, backgroundColor: colors.iris50 }} contentContainerStyle={{ paddingBottom: 30 }}>
        <View style={[styles.stage, { backgroundColor: artwork.palette[0] }]}>
          <ArtImage
            artwork={artwork}
            photo={current?.photo ?? coverPhoto(post)}
            style={[styles.art, { aspectRatio: current ? current.photo.width / current.photo.height : postAspect(post, artwork) }]}
          />
          {photos.length > 1 && (
            <Text style={styles.counter}>
              {Math.min(shown, photos.length - 1) + 1} / {photos.length}
            </Text>
          )}
        </View>
        {photos.length > 1 && (
          <ScrollView ref={strip} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
            {photos.map((p, i) => (
              <Pressable
                key={i}
                // Opened on a later photo: bring its thumbnail into view.
                onLayout={i > 0 && i === shown ? (e) => strip.current?.scrollTo({ x: e.nativeEvent.layout.x - 16, animated: false }) : undefined}
                onPress={() => setShown(i)}
                style={[styles.stripItem, i === shown && styles.stripItemOn]}
                accessibilityRole="button"
                accessibilityState={{ selected: i === shown }}
                accessibilityLabel={`Photo ${i + 1}: ${p.artworkTitle || 'Untitled'}${p.artistName ? ` by ${p.artistName}` : ''}`}
              >
                <ArtImage artwork={artwork} photo={p.photo} style={styles.stripThumb} />
                <Text style={styles.stripTitle} numberOfLines={1}>
                  {p.artworkTitle || 'Untitled'}
                </Text>
                <Text style={styles.stripArtist} numberOfLines={1}>
                  {p.artistName}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        )}

        <View style={{ padding: 16 }}>
          <Text style={styles.title}>{work.title}</Text>
          <Text style={styles.artist}>
            {work.artist}
            {work.year ? `, ${work.year}` : ''}
          </Text>
          <Pressable onPress={() => router.push(`/exhibition/${exhibition.id}`)} style={styles.exRow}>
            {cityStampFor(venue.city) && !post.venueName ? <CityStamp city={venue.city} size={18} /> : <Ionicons name="location-outline" size={16} color={colors.iris700} />}
            <Text style={styles.exText}>
              {postShowTitle(post)} · {post.venueName ? post.venueName : `${venue.name}, ${venue.city}`}
            </Text>
          </Pressable>

          <Pressable style={styles.author} onPress={() => router.push(`/user/${user.id}`)}>
            <Avatar user={user} size={40} />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={{ fontWeight: '700', color: colors.ink }}>{user.name}</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>
                {post.status === 'want' ? 'Wants to see' : verdict ? `${verdict.emoji} ${verdict.label}` : 'Visited'} · {timeAgo(post.createdAt)} ago
                {visitedLabel(post) && ` · ${visitedLabel(post)}`}
              </Text>
            </View>
          </Pressable>
          {post.userId === me && (
            <View style={styles.ownerActions}>
              <Pressable style={styles.ownerBtn} onPress={uploading ? waitForPhotos : () => router.push(`/edit/${post.id}`)} accessibilityRole="button">
                <Ionicons name="create-outline" size={16} color={colors.iris700} />
                <Text style={styles.ownerBtnText}>Edit</Text>
              </Pressable>
              <Pressable style={styles.ownerBtn} onPress={uploading ? waitForPhotos : remove} accessibilityRole="button" accessibilityHint="You can undo this for a few seconds">
                <Ionicons name="trash-outline" size={16} color="#B3261E" />
                <Text style={[styles.ownerBtnText, { color: '#B3261E' }]}>Delete</Text>
              </Pressable>
            </View>
          )}
          <Text style={styles.caption}>{post.caption}</Text>
          <Companions post={post} me={me} />
          <View style={styles.tags}>
            {post.tags.map((t) => (
              <Chip key={t} label={`#${t}`} />
            ))}
          </View>
          <ReactionBar post={post} />

          {post.comments.length > 0 && <Text style={styles.section}>Comments</Text>}
          {post.comments.map((c) => {
            const u = userOf(c.userId);
            return (
              <View key={c.id} style={styles.comment}>
                <Avatar user={u} size={30} />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={{ color: colors.ink }}>
                    <Text style={{ fontWeight: '700' }}>{u.handle}</Text> {c.text}
                  </Text>
                  <Text style={{ color: colors.muted, fontSize: 11, marginTop: 2 }}>{timeAgo(c.createdAt)}</Text>
                </View>
                {(c.userId === me || post.userId === me) && (
                  <Pressable
                    onPress={() => {
                      deleteComment(post.id, c.id);
                      // Only your own comment can be put back: the rules let you write comments as yourself only.
                      toast(c.userId === me ? { message: 'Comment deleted', icon: 'trash-outline', actionLabel: 'Undo', onAction: () => restoreComment(post.id, c) } : { message: 'Comment deleted', icon: 'trash-outline' });
                    }}
                    hitSlop={8}
                    style={styles.commentDelete}
                    accessibilityRole="button"
                    accessibilityLabel={c.userId === me ? 'Delete your comment' : `Delete ${u.handle}’s comment`}
                  >
                    <Ionicons name="trash-outline" size={16} color={colors.muted} />
                  </Pressable>
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>
      <View style={styles.inputBar}>
        <Avatar user={userOf(me)} size={30} />
        <TextInput ref={commentInput} onChangeText={setDraft} placeholder="Add a comment…" placeholderTextColor={colors.muted} style={styles.input} onSubmitEditing={send} returnKeyType="send" accessibilityLabel="Add a comment" />
        <Pressable onPress={send} disabled={!draft.trim()} accessibilityRole="button">
          <Text style={[styles.post, !draft.trim() && { opacity: 0.4 }]}>Post</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  stage: { padding: 24, alignItems: 'center' },
  art: { width: '86%', maxWidth: 520, borderWidth: 6, borderColor: '#2B1F17' },
  counter: { position: 'absolute', right: 12, bottom: 10, color: colors.white, fontWeight: '700', fontSize: 12, backgroundColor: 'rgba(30,16,54,0.6)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, overflow: 'hidden' },
  strip: { gap: 10, padding: 12 },
  stripItem: { width: 92, padding: 4, borderRadius: radius.md, borderWidth: 2, borderColor: 'transparent' },
  stripItemOn: { borderColor: colors.iris600, backgroundColor: colors.white },
  stripThumb: { width: '100%', height: 84, borderRadius: 8 },
  stripTitle: { fontSize: 11, fontWeight: '700', color: colors.ink, marginTop: 4 },
  stripArtist: { fontSize: 10, color: colors.muted },
  title: { fontFamily: fonts.serif, fontSize: 32, lineHeight: 38, fontWeight: '700', fontStyle: 'italic', color: colors.ink },
  artist: { fontSize: 19, color: colors.muted, marginTop: 3 },
  exRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  exText: { color: colors.iris700, fontWeight: '600', flex: 1 },
  author: { flexDirection: 'row', alignItems: 'center', marginTop: 18 },
  ownerActions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  ownerBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, minHeight: 44 },
  ownerBtnText: { fontWeight: '700', color: colors.iris700 },
  caption: { fontSize: 16, lineHeight: 23, color: colors.ink, marginTop: 12 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  section: { fontFamily: fonts.serif, fontSize: 19, fontWeight: '700', color: colors.ink, marginTop: 24, marginBottom: 10 },
  comment: { flexDirection: 'row', marginBottom: 14 },
  commentDelete: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', marginLeft: 4, marginTop: -6 },
  inputBar: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, paddingHorizontal: 14, backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.line },
  input: { flex: 1, backgroundColor: colors.iris50, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 9, color: colors.ink, ...noWebOutline },
  post: { color: colors.iris700, fontWeight: '800' },
});
