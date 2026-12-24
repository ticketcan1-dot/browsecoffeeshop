// The home film, moved by the customer's finger (see README, « Changer le film »). Images: /public/film/000.webp, 001.webp…
// FRAMES gives, for each image, its frame number in the original video.
export const FRAMES = [50, 52, 55, 58, 62, 65, 68, 71, 73, 76, 78, 81, 83, 86, 88, 90, 93, 95, 98, 100, 103, 105, 108, 110, 113, 115, 118, 120, 123, 125, 128, 130, 134, 137, 139, 142, 144, 147, 149, 152, 154, 157, 159, 160, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172, 173, 174, 175, 176, 177, 178, 179, 180, 181, 182, 183, 184, 185, 186, 189, 191, 194, 196, 200, 204, 207, 209, 211, 213, 215, 217, 219, 220, 222, 224, 225, 226, 228, 230, 231, 233, 234, 236, 238, 240, 241, 243, 246, 248, 251, 253, 256, 259, 262, 264, 267, 272, 276, 280, 282, 285, 290, 293, 296, 300, 304, 308, 312, 317, 320, 322, 325, 327, 330, 334, 338, 339, 340, 341, 342, 343, 344, 345, 346, 347, 348, 349, 350, 351, 352, 353, 354, 355, 356, 357, 358, 359, 360, 361, 362, 363, 364, 365, 366, 367, 368, 369, 370, 371, 372, 374, 378, 382, 384, 387, 389, 392, 395, 398, 399, 400, 401, 402, 403, 404, 405, 406, 407, 408, 409, 410, 411, 412, 413, 414, 415, 416, 417, 418, 419, 420, 425, 428, 432, 436, 440, 444, 446, 449, 451, 454, 458];

// Changes with the film: phones keep the images for a year.
export const VERSION = '770d332d';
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
