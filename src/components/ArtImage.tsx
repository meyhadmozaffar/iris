import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { Artwork, Post, UserPhoto } from '../data/types';
import { usePhotoUri } from '../firebase/photos';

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
