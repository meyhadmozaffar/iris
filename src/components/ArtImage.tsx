import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { memo, useState } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { Artwork, Post, UserPhoto } from '../data/types';
import { usePhotoUri } from '../firebase/photos';

function seeded(id: string) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** A painterly stand-in built from the work's palette, used while loading and for works without an image. */
const PaletteCanvas = memo(function PaletteCanvas({ artwork }: { artwork: Artwork }) {
  const rand = seeded(artwork.id);
  const [a, b, c, d] = artwork.palette;
  const blobs = Array.from({ length: 5 }, (_, i) => ({
    color: artwork.palette[i % artwork.palette.length],
    size: 30 + rand() * 60,
    left: rand() * 80 - 10,
    top: rand() * 80 - 10,
    opacity: 0.35 + rand() * 0.4,
  }));
  return (
    <View style={StyleSheet.absoluteFill}>
      <LinearGradient colors={[a, b, d ?? c]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      {blobs.map((blob, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            left: `${blob.left}%`,
            top: `${blob.top}%`,
            width: `${blob.size}%`,
            aspectRatio: 1,
            borderRadius: 999,
            backgroundColor: blob.color,
            opacity: blob.opacity,
          }}
        />
      ))}
    </View>
  );
});

/** Width / height of what a post shows: the user's photo if they added one, else the artwork. */
export const postAspect = (post: Post, artwork: Artwork) => {
  const cover = post.photos?.[0]?.photo;
  return cover ? cover.width / cover.height : artwork.aspect;
};

export function ArtImage({ artwork, photo, style }: { artwork: Artwork; photo?: UserPhoto; style?: StyleProp<ViewStyle> }) {
  const [failed, setFailed] = useState<string>();
  const identity = photo?.uri ?? artwork.id;
  const photoUri = usePhotoUri(photo?.uri);
  // A saved photo shows the artwork's colors until it has downloaded.
  const source = photo ? (photoUri ? { uri: photoUri } : undefined) : artwork.image;
  return (
    <View style={[{ overflow: 'hidden', backgroundColor: artwork.palette[0] }, style]}>
      <PaletteCanvas artwork={artwork} />
      {source && failed !== identity && (
        <Image
          source={source}
          // Explicit size: on web, a bundled image otherwise takes its pixel dimensions.
          style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
          contentFit="cover"
          cachePolicy="memory"
          allowDownscaling
          recyclingKey={identity}
          onError={() => setFailed(identity)}
          accessibilityLabel={`${artwork.title} by ${artwork.artist}`}
        />
      )}
    </View>
  );
}
