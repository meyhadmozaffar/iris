import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BannerFrame, placePhoto } from '../bannerFrame';
import { UserPhoto } from '../data/types';
import { usePhotoUri } from '../firebase/photos';
import { colors } from '../theme';

/** A banner photo filling its parent, showing the part its owner chose. */
export function BannerPhoto({ photo, frame, onSize }: { photo: UserPhoto; frame?: BannerFrame; onSize?: (size: { width: number; height: number }) => void }) {
  const uri = usePhotoUri(photo.uri);
  const [box, setBox] = useState({ width: 0, height: 0 });
  return (
    <View
      style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: colors.iris800 }]}
      pointerEvents="none"
      onLayout={({ nativeEvent: { layout } }) => setBox({ width: layout.width, height: layout.height })}
    >
      {!!uri && box.width > 0 && (
        <Image
          source={{ uri }}
          style={[styles.photo, placePhoto(photo, box, frame)]}
          contentFit="cover"
          onLoad={({ source }) => onSize?.({ width: source.width, height: source.height })}
          accessibilityLabel="Banner photo"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({ photo: { position: 'absolute' } });
