import type { Attempt } from './practice';
import { earthGravity } from './scenes';

export const labels = { coffee: 'Catch the coffee', shot: 'Take the shot', jump: 'Land on the mark' };
export const rounds = Object.keys(labels) as Attempt[];
export const storageKey = 'jump:passport:gravity:1';
export type Stamp = { g: number; tries: number; value: number };
export type Book = Partial<Record<Attempt, Stamp>>;
export function readBook(raw: string | null): Book {
  const book: Book = {};
  try {
    const saved = JSON.parse(raw ?? '{}');
    for (const id of rounds) {
      const row = saved?.[id];
      if (
        row &&
        Number.isFinite(row.g) &&
        row.g >= 4.9 &&
        row.g <= 14.71 &&
        Number.isInteger(row.tries) &&
        row.tries > 0 &&
        Number.isFinite(row.value)
      )
        book[id] = row;
    }
  } catch {}
  return book;
}
export function stamp(book: Book, id: Attempt, result: Stamp): Book {
  return (book[id]?.tries ?? Infinity) <= result.tries ? book : { ...book, [id]: result };
}
export async function downloadCard(canvas: HTMLCanvasElement, id: Attempt, result: Stamp) {
  const card = document.createElement('canvas');
  card.width = 1200;
  card.height = 1200;
  const c = card.getContext('2d')!;
  c.fillStyle = '#153e35';
  c.fillRect(0, 0, 1200, 1200);
  c.fillStyle = '#ffda9a';
  c.font = 'bold 32px system-ui';
  c.fillText('THE JUMP UNIVERSE    /    GRAVITY', 68, 85);
  c.fillStyle = '#faf7ef';
  c.font = '80px Georgia';
  c.fillText(labels[id], 64, 190);
  c.fillStyle = '#faf7ef';
  c.fillRect(64, 235, 1072, 670);
  // Freeze the successful frame before loading the backdrop.
  const frame = document.createElement('canvas');
  frame.width = canvas.width;
  frame.height = canvas.height;
  frame.getContext('2d')!.drawImage(canvas,0,0);
  const image = new Image();
  image.src = '/gravity/' + id + '.webp';
  try {
    await image.decode();
    const ratio = Math.max(1072 / image.width, 670 / image.height);
    c.save();
    c.beginPath();
    c.rect(64, 235, 1072, 670);
    c.clip();
    c.drawImage(
      image,
      600 - (image.width * ratio) / 2,
      570 - (image.height * ratio) / 2,
      image.width * ratio,
      image.height * ratio,
    );
    c.restore();
  } catch {}
  c.drawImage(frame, 64, 235, 1072, 670);
  c.fillStyle = '#ffda9a';
  c.font = 'bold 46px system-ui';
  c.fillText(
    result.g.toFixed(2) +
      ' m/s²   ·   ' +
      (result.g / earthGravity).toFixed(2) +
      '× Earth   ·   ' +
      result.tries +
      (result.tries === 1 ? ' try' : ' tries'),
    64,
    997,
  );
  c.fillStyle = '#faf7ef';
  c.font = '36px Georgia';
  c.fillText(
    'My ' +
      { coffee: 'cup position', shot: 'release speed', jump: 'takeoff speed' }[id] +
      ' was ' +
      result.value +
      (id === 'coffee' ? ' cm' : ' m/s') +
      '. Can you match it?',
    64,
    1070,
  );
  c.font = '30px system-ui';
  c.fillText('thejumpuniverse.com/articles/gravity/?g=' + result.g.toFixed(2) + '#' + id, 64, 1140);
  const a = document.createElement('a');
  a.href = card.toDataURL();
  a.download = 'jump-' + id + '.png';
  a.click();
}
