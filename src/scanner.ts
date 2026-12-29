import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { Platform } from 'react-native';

import type { UserPhoto } from './data/types';

const endpoint = process.env.EXPO_PUBLIC_SCAN_URL ||
  (__DEV__ ? Platform.OS === 'android' ? 'http://10.0.2.2:8765' : 'http://127.0.0.1:8765' : '');

export const scannerEnabled = !!endpoint && (__DEV__ || endpoint.startsWith('https://'));

export interface Reference {
  exhibition: string;
  showTitle: string;
  artist: string;
  title: string;
  year: string;
  medium: string;
  method: 'ocr' | 'transcribed';
  permission: true;
}

export async function sendPhoto(photo: UserPhoto, signal: AbortSignal,
  request: { exhibition?: string } | Reference) {
  const edge = Math.max(photo.width, photo.height);
  const resize = photo.width >= photo.height ? { width: 768 } : { height: 768 };
  const { base64 } = await manipulateAsync(photo.uri, edge > 768 ? [{ resize }] : [], {
    format: SaveFormat.JPEG, compress: 0.85, base64: true,
  });
  if (!scannerEnabled || !base64 || signal.aborted) throw new Error('Scanner unavailable');
  const contribution = 'permission' in request;
  const query = request.exhibition ? '?exhibition=' + encodeURIComponent(request.exhibition) : '';
  const path = contribution ? '/references' : '/scan' + query;
  const response = await fetch(endpoint.replace(/\/$/, '') + path, {
    method: 'POST', signal,
    headers: { 'Content-Type': contribution ? 'application/json' : 'application/octet-stream' },
    body: contribution ? JSON.stringify({ ...request, image: base64 }) : base64,
  });
  if (response.status === 409) throw new Error('Duplicate label');
  if (!response.ok) throw new Error('Scanner request failed');
  return response.json();
}

export async function showWorks(exhibition: string, signal: AbortSignal) {
  const url = endpoint.replace(/\/$/, '') + '/exhibitions/' + encodeURIComponent(exhibition) + '/works';
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Catalogue unavailable');
  return (await response.json()).works;
}
