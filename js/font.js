// Eigen pixelfont van 3x5 pixels.
// Elke letter is 5 rijen; elke rij is een getal van 3 bits (4 = links, 2 = midden, 1 = rechts).
const FONT = {
  A: [2, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], C: [3, 4, 4, 4, 3], D: [6, 5, 5, 5, 6],
  E: [7, 4, 6, 4, 7], F: [7, 4, 6, 4, 4], G: [3, 4, 5, 5, 3], H: [5, 5, 7, 5, 5],
  I: [7, 2, 2, 2, 7], J: [1, 1, 1, 5, 2], K: [5, 5, 6, 5, 5], L: [4, 4, 4, 4, 7],
  M: [5, 7, 7, 5, 5], N: [6, 5, 5, 5, 5], O: [2, 5, 5, 5, 2], P: [6, 5, 6, 4, 4],
  Q: [2, 5, 5, 6, 3], R: [6, 5, 6, 5, 5], S: [3, 4, 2, 1, 6], T: [7, 2, 2, 2, 2],
  U: [5, 5, 5, 5, 7], V: [5, 5, 5, 5, 2], W: [5, 5, 7, 7, 5], X: [5, 5, 2, 5, 5],
  Y: [5, 5, 2, 2, 2], Z: [7, 1, 2, 4, 7],
  0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [6, 1, 2, 4, 7], 3: [6, 1, 2, 1, 6],
  4: [5, 5, 7, 1, 1], 5: [7, 4, 6, 1, 6], 6: [3, 4, 7, 5, 7], 7: [7, 1, 1, 2, 2],
  8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 6],
  ' ': [0, 0, 0, 0, 0], ':': [0, 2, 0, 2, 0], '.': [0, 0, 0, 0, 2], '!': [2, 2, 2, 0, 2],
  '-': [0, 0, 7, 0, 0], '+': [0, 2, 7, 2, 0], '/': [1, 1, 2, 4, 4], '?': [6, 1, 2, 0, 2], '%': [4, 1, 2, 4, 1],
  ',': [0, 0, 0, 2, 4], '>': [4, 2, 1, 2, 4], '<': [1, 2, 4, 2, 1], '(': [2, 4, 4, 4, 2], ')': [2, 1, 1, 1, 2],
};

// Tekent tekst met het pixelfont. align: 'left', 'center' of 'right'.
function drawText(ctx, text, x, y, color = COLORS.text, scale = 1, align = 'left') {
  text = String(text).toUpperCase();
  const charWidth = 4 * scale;
  const width = text.length * charWidth - scale;
  if (align === 'center') x -= Math.floor(width / 2);
  if (align === 'right') x -= width;

  ctx.fillStyle = color;
  for (let i = 0; i < text.length; i++) {
    const rows = FONT[text[i]] || FONT['?'];
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 3; col++) {
        if (rows[row] & (4 >> col)) {
          ctx.fillRect(x + i * charWidth + col * scale, y + row * scale, scale, scale);
        }
      }
    }
  }
}
