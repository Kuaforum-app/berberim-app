import { useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';

/**
 * Kare ızgara ölçüsü (galeri, portfolyo). Yüzde genişlik + aspectRatio flexWrap içinde Android'de
 * alt satıra kayan kareleri 0 boyuta düşürüp görünmez yapıyordu; ölçü ızgaranın gerçek genişliğinden pikselle hesaplanır.
 * Kullanım: <View style={grid} onLayout={g.onLayout}> ... <View style={[tileStyle, g.tile]}>
 */
export function useGridTile(columns = 3, gap = 8) {
  const [width, setWidth] = useState(0);
  const size = width > 0 ? Math.floor((width - gap * (columns - 1)) / columns) : 0;
  return { onLayout: (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width), tile: { width: size, height: size } };
}
