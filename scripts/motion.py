# Measures how things move between each image of the home film and the next one. With it, the film slides from one
# image to the next while the customer scrolls; without it, it only fades. Needs Python, numpy and opencv-python.
#   python3 scripts/motion.py            writes public/film/motion.bin
import hashlib
import re
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import cv2
import numpy as np

SITE = Path(__file__).resolve().parent.parent
FILM, LIST = SITE / 'public/film', SITE / 'src/content/film.js'
COLUMNS, ROWS = 12, 21
W, H = 360, 640


def soft(image, size):
    return cv2.GaussianBlur(image, (0, 0), size)


def trust(there, back, picture):
    """How sure a movement is: the way back must agree, and there must be some detail to follow."""
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    x, y = xx + there[..., 0], yy + there[..., 1]
    error = np.linalg.norm(there + cv2.remap(back, x, y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE), axis=2)
    detail = soft(np.abs(cv2.Laplacian(picture.astype(np.float32), cv2.CV_32F, ksize=3)), 3)
    inside = (x > 0) & (x < W - 1) & (y > 0) & (y < H - 1)
    return (np.exp(-(error / 1.5) ** 2) * inside + 1e-4) * (0.2 + np.minimum(detail / 6, 1))


def movement(files):
    """The movement between two images on a coarse grid, in widths of the picture, seen from halfway."""
    cv2.setNumThreads(1)
    a, b = (cv2.cvtColor(cv2.resize(cv2.imread(str(f)), (W, H), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY) for f in files)
    flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    flow.setFinestScale(0)
    there, back = flow.calc(a, b, None), flow.calc(b, a, None)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    total, weight = np.zeros((H, W, 2), np.float32), np.zeros((H, W), np.float32)
    for move, sure, sign in ((there, trust(there, back, a), 1), (back, trust(back, there, b), -1)):
        x = np.clip((xx + move[..., 0] / 2).round().astype(int), 0, W - 1)
        y = np.clip((yy + move[..., 1] / 2).round().astype(int), 0, H - 1)
        np.add.at(weight, (y, x), sure)
        for k in (0, 1):
            np.add.at(total[..., k], (y, x), sure * move[..., k] * sign)
    cell = W / COLUMNS
    total, weight = soft(total, cell * 0.42), soft(weight, cell * 0.42)
    around = soft(total, 60) / np.maximum(soft(weight, 60), 1e-6)[..., None]  # where nothing can be followed
    smooth = (total + around * 0.02) / (weight + 0.02)[..., None]
    middles = np.meshgrid((np.arange(COLUMNS, dtype=np.float32) + 0.5) * cell - 0.5, (np.arange(ROWS, dtype=np.float32) + 0.5) * H / ROWS - 0.5)
    return cv2.remap(smooth.astype(np.float32), *middles, cv2.INTER_LINEAR) / W


if __name__ == '__main__':
    images = sorted(FILM.glob('[0-9]*.webp'))
    with ProcessPoolExecutor() as pool:
        grids = np.stack(list(pool.map(movement, zip(images, images[1:]), chunksize=6)))
    # The largest move of each pair (float32), then its grid (int8, x and y, in shares of that move)
    reach = np.maximum(np.abs(grids).reshape(len(grids), -1).max(1), 1e-6).astype('<f4')
    shares = np.round(grids / reach[:, None, None, None] * 127).astype(np.int8)
    (FILM / 'motion.bin').write_bytes(reach.tobytes() + shares.tobytes())
    version = hashlib.sha1(b''.join(f.read_bytes() for f in sorted(FILM.iterdir()))).hexdigest()[:8]
    LIST.write_text(re.sub(r"VERSION = '[^']*'", f"VERSION = '{version}'", LIST.read_text()))
    print(len(images), 'images,', (FILM / 'motion.bin').stat().st_size // 1000, 'ko')
