// The home film, moved by the customer's finger (see README, « Changer le film »). In /public/film:
// 000.webp, 001.webp… the images; motion.bin, how things move from one image to the next; glass.webp, the glass of the first image, alone.
// FRAMES gives, for each image, its frame number in the original video.
export const FRAMES = [0, 3, 7, 11, 15, 18, 21, 24, 27, 30, 32, 34, 36, 37, 39, 40, 42, 44, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 72, 75, 79, 82, 85, 88, 91, 94, 96, 97, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 115, 117, 120, 124, 128, 132, 136, 140, 144, 148, 152, 156, 160, 164, 168, 171, 173, 175, 176, 177, 178, 179, 180, 181, 182, 183, 184, 185, 186, 187, 188, 189, 190, 191, 192, 193, 195, 197, 198, 200, 201, 203, 207, 211, 214, 218, 220, 221, 222, 223, 224, 225, 226, 227, 228, 229, 230, 231, 232, 233, 234, 235, 236, 237, 238, 239, 240, 241, 242, 243, 244, 246, 247, 249, 251, 253, 256, 259, 261, 265, 268, 271, 273, 274, 275, 278, 280, 282, 284, 287];

// Changes with the film: phones keep these files for a year.
export const VERSION = '25c468e3';
export const filmFile = (name) => `/film/${name}?v=${VERSION}`;
export const filmImage = (index) => filmFile(`${String(index).padStart(3, '0')}.webp`);

// Columns and rows of motion.bin, for each pair of images.
export const MOTION = [12, 21];

// The glass in the first images: centre and radius (in widths of the picture), angle (in degrees).
// It stands alone on the page until it fills the screen. Empty for a film that does not start with a glass.
export const GLASS = [
    [0.0, 0.0, 0.4616, 0.0], [0.0012, -0.0, 0.4724, 6.99], [0.0026, 0.0, 0.4895, 16.8], [0.0041, 0.0003, 0.5105, 27.4], [0.0053, 0.0007, 0.533, 38.31], [0.0061, 0.0012, 0.5528, 46.89],
    [0.0065, 0.0017, 0.5755, 55.75], [0.0066, 0.0025, 0.5998, 64.81], [0.0063, 0.0029, 0.6268, 74.32], [0.0058, 0.0031, 0.6564, 83.86], [0.0053, 0.003, 0.6794, 90.46], [0.0054, 0.0027, 0.7016, 97.31],
    [0.0051, 0.0026, 0.7259, 104.26], [0.0048, 0.0027, 0.7386, 107.76], [0.0042, 0.0029, 0.7641, 114.78], [0.0036, 0.003, 0.7773, 118.31], [0.0038, 0.0029, 0.8063, 125.64], [0.0041, 0.0027, 0.8357, 133.3],
    [0.0038, 0.0027, 0.8678, 140.75], [0.0036, 0.0028, 0.8843, 144.54], [0.0034, 0.003, 0.9026, 148.32], [0.0032, 0.0029, 0.9199, 152.07], [0.003, 0.0025, 0.9377, 155.97], [0.0029, 0.0023, 0.9588, 159.81],
    [0.0025, 0.0018, 0.9779, 163.56], [0.0025, 0.0017, 0.9988, 167.22], [0.002, 0.0012, 1.0196, 170.91], [0.0017, 0.0008, 1.0397, 174.52], [0.0011, 0.0004, 1.0603, 178.02], [0.0008, -0.0005, 1.0824, 181.49],
    [0.0005, -0.0008, 1.1041, 185.03], [-0.0007, -0.0013, 1.1271, 188.63], [-0.0011, -0.0024, 1.1493, 192.02], [-0.0021, -0.0026, 1.1763, 195.43], [-0.0029, -0.0031, 1.2037, 198.91],
];

/**
 * The scenes of the film: one per category. `hold`: the frames during which the caption is shown.
 * The product of a scene is chosen in the admin (Réglages); otherwise it is the one named `dish`. Its category gives the title.
 * `span`: top and bottom of the product in the picture (0 to 1). On phones it is kept between the logo and the caption.
 * `focus`: on wide screens, the height of the picture shown in the middle of the screen.
 */
export const SCENES = [
    { key: 'matcha', label: 'Matcha & Coffee', dish: 'Matcha glacé', hold: [0, 32], span: [0.24, 0.76], focus: 0.5 },
    { key: 'toast', label: 'Brunch All-Day', dish: 'Avocado toast', hold: [114, 174], span: [0.47, 0.84], focus: 0.67 },
    { key: 'chocolat', label: 'Sweets', dish: 'Pancakes chocolat & fruits rouges', hold: [246, 287], span: [0.19, 0.72], focus: 0.5 },
];
