import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Post, VERDICTS } from '../data/types';
import { artworkById, companionsOf, coverPhoto, exhibitionById, postWork, userOf, venueById } from '../store';
import { colors, fonts, radius, shadow } from '../theme';
import { ArtImage, postAspect } from './ArtImage';

const FRAMES = [
  { border: '#2B1F17', mat: '#FBF8F2' }, // walnut
  { border: '#B8923A', mat: '#FFFDF7' }, // gilt
  { border: '#1E1036', mat: '#F6F2FC' }, // iris black-violet
  { border: '#EFE9DF', mat: '#FFFFFF' }, // gallery white
];
const FRAME = 5;
const MAT = 7;
const GAP = 14;
const ROW_PATTERN = [2, 3, 1, 3, 2];

/** Frame sizes a person can step through when arranging; index 2 is the default. */
export const WALL_SIZES = [0.6, 0.8, 1, 1.25, 1.55];
const SIZE_NAMES = ['Extra small', 'Small', 'Medium', 'Large', 'Extra large'];
export const DEFAULT_SIZE = 2;

/** A person's own hang: piece order and size steps by post id. Unlisted posts go first, auto-sized. */
export interface WallLayout {
  order: string[];
  sizes: Record<string, number>;
}

/** Stable frame style per piece, so a frame keeps its look when it's moved. */
const frameFor = (id: string) => FRAMES[[...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % FRAMES.length];

export function orderedPosts(posts: Post[], layout?: WallLayout) {
  if (!layout?.order.length) return posts;
  const pos = new Map(layout.order.map((id, i) => [id, i]));
  return [...posts.filter((p) => !pos.has(p.id)), ...posts.filter((p) => pos.has(p.id)).sort((a, b) => pos.get(a.id)! - pos.get(b.id)!)];
}

/** On someone's wall: who else came to their own visit, or who posted a visit they were tagged in. */
function wallCredit(post: Post, ownerId: string) {
  const first = (name: string) => name.split(' ')[0];
  if (post.userId !== ownerId) return `Posted by ${first(userOf(post.userId).name)}`;
  const [one, ...more] = companionsOf(post);
  return one && `with ${first(one.name)}${more.length ? ` +${more.length}` : ''}`;
}

function Frame({ post, ownerId, artWidth, selected, onPress }: { post: Post; ownerId: string; artWidth: number; selected?: boolean; onPress: () => void }) {
  const artwork = artworkById[post.artworkId];
  const exhibition = exhibitionById[post.exhibitionId];
  const frame = frameFor(post.id);
  const credit = wallCredit(post, ownerId);
  return (
    <Pressable onPress={onPress} style={{ alignItems: 'center' }} accessibilityRole="button" accessibilityState={{ selected }}>
      <View style={[styles.ring, selected && styles.ringOn]}>
        <View style={[styles.frame, { borderColor: frame.border, backgroundColor: frame.mat, padding: MAT }]}>
          <ArtImage artwork={artwork} photo={coverPhoto(post)} style={{ width: artWidth, height: artWidth / postAspect(post, artwork) }} />
        </View>
      </View>
      <View style={[styles.plaque, { maxWidth: artWidth + 2 * (FRAME + MAT) }]}>
        <Text style={styles.plaqueTitle} numberOfLines={1}>
          {postWork(post).title}
        </Text>
        <Text style={styles.plaqueMeta} numberOfLines={1}>
          {venueById[exhibition.venueId].name}
        </Text>
        {!!credit && (
          <Text style={styles.plaqueCredit} numberOfLines={1}>
            {credit}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

function ToolButton({ icon, label, onPress, disabled }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[styles.tool, disabled && { opacity: 0.35 }]} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }}>
      <Ionicons name={icon} size={18} color={colors.iris800} />
      <Text style={styles.toolText}>{label}</Text>
    </Pressable>
  );
}

/**
 * Salon-style hang: rows of frames centered on a common eye line, sizes varied for rhythm.
 * With `onLayoutChange`, the owner can arrange it: tap a piece, then resize or move it.
 */
export function GalleryWall({ posts, ownerId, layout, onLayoutChange }: { posts: Post[]; ownerId: string; layout?: WallLayout; onLayoutChange?: (l: WallLayout | undefined) => void }) {
  const [width, setWidth] = useState(0);
  const [arranging, setArranging] = useState(false);
  const [draft, setDraft] = useState<WallLayout | undefined>(layout);
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const inner = width - 32;

  const active = arranging ? draft : layout;
  const ordered = useMemo(() => orderedPosts(posts, active), [posts, active]);

  const rows = useMemo(() => {
    const rows: { post: Post; artWidth: number }[][] = [];
    if (inner > 0) {
      let i = 0;
      let r = 0;
      while (i < ordered.length) {
        const slice = ordered.slice(i, i + ROW_PATTERN[r % ROW_PATTERN.length]);
        // A size the person chose wins; otherwise one frame per multi-frame row gets a smaller "accent" size.
        const scales = slice.map((p, k) => {
          const step = active?.sizes[p.id];
          if (step !== undefined) return WALL_SIZES[step];
          return slice.length > 1 && (k + r) % 3 === 1 ? 0.72 : 1;
        });
        // Sizes are absolute (Medium = a set height) so Bigger / Smaller always look bigger / smaller;
        // a row only shrinks, all together, when it would overflow the wall.
        const baseHeight = inner * 0.36;
        const raw = slice.map((p, k) => postAspect(p, artworkById[p.artworkId]) * baseHeight * scales[k]);
        const chrome = slice.length * 2 * (FRAME + MAT) + (slice.length - 1) * GAP;
        const fit = Math.min(1, (inner - chrome) / raw.reduce((a, b) => a + b, 0));
        rows.push(slice.map((post, k) => ({ post, artWidth: Math.floor(raw[k] * fit) })));
        i += slice.length;
        r += 1;
      }
    }
    return rows;
  }, [active, inner, ordered]);

  const start = () => {
    setDraft({ order: ordered.map((p) => p.id), sizes: { ...(layout?.sizes ?? {}) } });
    setSelectedId(ordered[0]?.id);
    setArranging(true);
  };
  const finish = (save: boolean) => {
    if (save) onLayoutChange?.(draft);
    setArranging(false);
    setSelectedId(undefined);
  };

  const sel = selectedId && draft ? draft.order.indexOf(selectedId) : -1;
  const size = selectedId && draft ? (draft.sizes[selectedId] ?? DEFAULT_SIZE) : DEFAULT_SIZE;
  const resize = (delta: number) =>
    selectedId && draft && setDraft({ ...draft, sizes: { ...draft.sizes, [selectedId]: Math.max(0, Math.min(WALL_SIZES.length - 1, size + delta)) } });
  const move = (delta: number) => {
    if (!draft || sel < 0) return;
    const to = Math.max(0, Math.min(draft.order.length - 1, sel + delta));
    const order = [...draft.order];
    order.splice(to, 0, order.splice(sel, 1)[0]);
    setDraft({ ...draft, order });
  };
  const selectedPost = posts.find((p) => p.id === selectedId);

  return (
    <View>
      {onLayoutChange &&
        (arranging ? (
          <View style={styles.toolbar}>
            <Text style={styles.toolbarTitle} numberOfLines={1}>
              {selectedPost ? postWork(selectedPost).title : 'Tap a piece to arrange it'}
            </Text>
            <Text style={styles.toolbarMeta}>
              {selectedPost ? `${SIZE_NAMES[size]} · position ${sel + 1} of ${draft?.order.length}` : 'Then resize or move it along the wall.'}
            </Text>
            <View style={styles.toolRow}>
              <ToolButton icon="remove" label="Smaller" onPress={() => resize(-1)} disabled={!selectedPost || size === 0} />
              <ToolButton icon="add" label="Bigger" onPress={() => resize(1)} disabled={!selectedPost || size === WALL_SIZES.length - 1} />
              <View style={styles.toolDivider} />
              <ToolButton icon="arrow-back" label="Earlier" onPress={() => move(-1)} disabled={!selectedPost || sel <= 0} />
              <ToolButton icon="arrow-forward" label="Later" onPress={() => move(1)} disabled={!selectedPost || sel >= (draft?.order.length ?? 0) - 1} />
            </View>
            <View style={styles.toolActions}>
              <Pressable onPress={() => setDraft(undefined)} hitSlop={8} accessibilityRole="button" accessibilityHint="Goes back to the automatic layout">
                <Text style={styles.linkMuted}>Reset</Text>
              </Pressable>
              <View style={{ flex: 1 }} />
              <Pressable onPress={() => finish(false)} hitSlop={8} accessibilityRole="button">
                <Text style={styles.linkMuted}>Cancel</Text>
              </Pressable>
              <Pressable onPress={() => finish(true)} style={styles.doneBtn} accessibilityRole="button">
                <Text style={styles.doneText}>Done</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <Pressable onPress={start} style={styles.arrangeBtn} accessibilityRole="button">
            <Ionicons name="move-outline" size={16} color={colors.iris700} />
            <Text style={styles.arrangeText}>Arrange wall</Text>
          </Pressable>
        ))}

      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[styles.wall, arranging && styles.wallArranging]}>
        <View style={styles.rail} />
        {rows.map((row, ri) => (
          <View key={ri} style={styles.row}>
            {row.map((f) => (
              <Frame
                key={f.post.id}
                post={f.post}
                ownerId={ownerId}
                artWidth={f.artWidth}
                selected={arranging && f.post.id === selectedId}
                onPress={() => (arranging ? setSelectedId(f.post.id) : router.push(`/post/${f.post.id}`))}
              />
            ))}
          </View>
        ))}
        <View style={styles.floor} />
      </View>
    </View>
  );
}

const GRID_GAP = 3;

export function GalleryGrid({ posts }: { posts: Post[] }) {
  // Give the absolute-fill artwork a concrete square before it mounts.
  const [width, setWidth] = useState(0);
  const side = (width - 2 * GRID_GAP) / 3;
  return (
    <View style={styles.grid} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {side > 0 && posts.map((post) => {
        const verdict = VERDICTS.find((v) => v.key === post.verdict);
        return (
          <Pressable key={post.id} style={{ width: side, height: side }} accessibilityRole="button" onPress={() => router.push(`/post/${post.id}`)} accessibilityLabel={postWork(post).title}>
            <ArtImage artwork={artworkById[post.artworkId]} photo={coverPhoto(post)} style={StyleSheet.absoluteFill} />
            {verdict && <Text style={styles.tileBadge}>{verdict.emoji}</Text>}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wall: { backgroundColor: colors.wall, borderRadius: 18, overflow: 'hidden', paddingTop: 30, paddingBottom: 8, paddingHorizontal: 16 },
  wallArranging: { borderWidth: 2, borderColor: colors.iris400, borderStyle: 'dashed' },
  rail: { position: 'absolute', top: 12, left: 0, right: 0, height: 3, backgroundColor: '#D3C6EA' },
  row: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: GAP, marginBottom: 26 },
  frame: { borderWidth: FRAME, ...shadow },
  // The ring takes the same space selected or not, so selecting doesn't shift the wall.
  ring: { padding: 3, borderWidth: 2, borderColor: 'transparent', borderRadius: 4 },
  ringOn: { borderColor: colors.iris500 },
  plaque: { marginTop: 8, alignItems: 'center' },
  plaqueTitle: { fontFamily: fonts.serif, fontStyle: 'italic', fontSize: 11, color: colors.ink },
  plaqueMeta: { fontSize: 9, color: colors.muted, marginTop: 1 },
  plaqueCredit: { fontSize: 9, fontWeight: '700', color: colors.iris700, marginTop: 1 },
  floor: { height: 6, marginHorizontal: -16, marginTop: 4, backgroundColor: '#CDBFE6' },
  arrangeBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-end', minHeight: 36, paddingHorizontal: 12, marginBottom: 8, borderRadius: radius.pill, backgroundColor: colors.iris100 },
  arrangeText: { color: colors.iris700, fontWeight: '700', fontSize: 13 },
  toolbar: { backgroundColor: colors.white, borderRadius: radius.md, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: colors.line, gap: 6 },
  toolbarTitle: { fontFamily: fonts.serif, fontWeight: '700', fontSize: 16, color: colors.ink },
  toolbarMeta: { color: colors.muted, fontSize: 12 },
  toolRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  toolDivider: { width: 1, alignSelf: 'stretch', backgroundColor: colors.line, marginHorizontal: 2 },
  tool: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 6, borderRadius: radius.sm, backgroundColor: colors.iris50, minHeight: 44, justifyContent: 'center' },
  toolText: { fontSize: 11, fontWeight: '700', color: colors.iris800 },
  toolActions: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 6 },
  linkMuted: { color: colors.iris700, fontWeight: '700', fontSize: 14 },
  doneBtn: { backgroundColor: colors.iris700, paddingHorizontal: 18, minHeight: 36, justifyContent: 'center', borderRadius: radius.pill },
  doneText: { color: colors.white, fontWeight: '800', fontSize: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GRID_GAP, borderRadius: 14, overflow: 'hidden' },
  tileBadge: { position: 'absolute', right: 6, bottom: 6, fontSize: 16 },
});
