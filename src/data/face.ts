// The face in the photo as dots, darkest places biggest. The numbers are pixels in the 960 by 1200 original.
import sharp from 'sharp';

export const FACE = { x: 478, y: 478, r: 345 };

export const portrait = async (across: number) => {
  const size = 224;
  const { data } = await sharp('src/assets/parthiv.webp')
    .extract({ left: FACE.x - FACE.r, top: FACE.y - FACE.r, width: FACE.r * 2, height: FACE.r * 2 })
    .resize(size, size).greyscale().blur(1).raw().toBuffer({ resolveWithObject: true });
  const dots: { x: number; y: number; weight: number }[] = [];
  const gap = 2 / across, rise = gap * Math.sqrt(0.75), pixel = (v: number) => Math.min(size - 1, Math.floor(((v + 1) / 2) * size));
  for (let row = 0, y = -1 + rise / 2; y < 1; row++, y += rise)
    for (let x = -1 + (row % 2 ? gap : gap / 2); x < 1; x += gap) {
      if (Math.hypot(x, y) > 0.985) continue;
      const light = data[pixel(y) * size + pixel(x)] / 255;
      dots.push({ x, y, weight: Math.round(Math.min(1, Math.max(0, (0.8 - light) / 0.62)) ** 0.62 * 40) });
    }
  return { dots, gap };
};
