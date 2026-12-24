// The home film, moved by the customer's finger (see README, « Changer le film »). Images: /public/film/000.webp, 001.webp…
// FRAMES gives, for each image, its frame number in the original video.
export const FRAMES = [50, 52, 55, 58, 62, 65, 68, 71, 73, 76, 78, 81, 83, 86, 88, 90, 93, 95, 98, 100, 103, 105, 108, 110, 113, 115, 118, 120, 123, 125, 128, 130, 134, 137, 139, 142, 144, 147, 149, 152, 154, 157, 159, 162, 164, 167, 169, 173, 177, 181, 184, 186, 189, 191, 194, 196, 200, 204, 207, 211, 215, 219, 222, 225, 228, 231, 233, 236, 238, 241, 243, 246, 248, 251, 253, 256, 259, 262, 264, 267, 272, 276, 280, 282, 285, 290, 293, 296, 300, 304, 308, 312, 317, 320, 322, 325, 327, 330, 334, 338, 341, 344, 348, 351, 354, 358, 362, 366, 370, 374, 378, 382, 384, 387, 389, 392, 395, 398, 402, 407, 411, 415, 420, 425, 428, 432, 436, 440, 444, 446, 449, 451, 454, 458];

// Changes with the film: phones keep the images for a year.
export const VERSION = '51e1e9a2';
export const filmImage = (index) => `/film/${String(index).padStart(3, '0')}.webp?v=${VERSION}`;

// While nobody scrolls, the leaf of the O loops over the matcha swirl.
export const IDLE = [50, 76];
// Frame reached when the leaf fills the screen.
export const INSIDE = 92;

/**
 * The scenes of the film. `from` / `to`: frames of the original video.
 * The product shown on a scene is chosen in the admin (Réglages); otherwise it is the one named `dish`.
 * `raise`: on phones, moves the picture up (share of its height) so that the caption does not hide the product.
 */
export const SCENES = [
    { key: 'matcha', label: 'Matcha', dish: 'Matcha glacé', from: 128, to: 186, hold: [160, 182], raise: 0.05 },
    { key: 'latte', label: 'Latte', dish: 'Latte crème brûlée', from: 196, to: 246, hold: [211, 238] },
    { key: 'toast', label: 'Toast', dish: 'Avocado toast', from: 262, to: 322, hold: [296, 317], raise: 0.12 },
    { key: 'miel', label: 'Miel', dish: 'Pancakes au miel', from: 330, to: 384, hold: [341, 370], raise: 0.07 },
    { key: 'chocolat', label: 'Chocolat', dish: 'Pancakes chocolat & fruits rouges', from: 392, to: 440, hold: [402, 418] },
];
