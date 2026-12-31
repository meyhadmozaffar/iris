/** Which part of a banner photo shows: how far it's zoomed in, and the point (0–1 across and down) at the centre. */
export interface BannerFrame {
  zoom: number;
  x: number;
  y: number;
}

type Size = { width: number; height: number };

export const MAX_ZOOM = 4;
export const CENTRED: BannerFrame = { zoom: 1, x: 0.5, y: 0.5 };

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

/** Where to draw the photo so that it always fills the banner, whatever the screen's shape. */
export function placePhoto(photo: Size, box: Size, frame: BannerFrame = CENTRED) {
  const scale = Math.max(box.width / photo.width, box.height / photo.height) * clamp(frame.zoom, 1, MAX_ZOOM);
  const width = photo.width * scale;
  const height = photo.height * scale;
  // Adding 0 turns -0 into 0.
  return { width, height, left: clamp(box.width / 2 - frame.x * width, box.width - width, 0) + 0, top: clamp(box.height / 2 - frame.y * height, box.height - height, 0) + 0 };
}

/** The frame after dragging by (dx, dy) and zooming to `zoom`, kept inside the photo's edges. */
export function moveFrame(photo: Size, box: Size, start: BannerFrame, dx: number, dy: number, zoom = start.zoom): BannerFrame {
  const z = clamp(zoom, 1, MAX_ZOOM);
  const from = placePhoto(photo, box, { ...start, zoom: z });
  const wanted = { zoom: z, x: (box.width / 2 - from.left - dx) / from.width, y: (box.height / 2 - from.top - dy) / from.height };
  const at = placePhoto(photo, box, wanted);
  return { zoom: z, x: (box.width / 2 - at.left) / at.width, y: (box.height / 2 - at.top) / at.height };
}
