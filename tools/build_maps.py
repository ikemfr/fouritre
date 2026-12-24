#!/usr/bin/env python3
"""Builds assets/maps/*.json, the data of the 3D maps.

Land and sea floor: Terrain Tiles (https://registry.opendata.aws/terrain-tiles/). The places used here come from
  ETOPO1 (NOAA), GMTED2010, SRTM and 3DEP (USGS), all free of restrictions.
Cities: 3D city models of PLATEAU (MLIT, Japan), https://www.mlit.go.jp/plateau/ , PDL 1.0 / CC BY 4.0: credit is required.

    pip install numpy pillow DracoPy
    python3 tools/build_maps.py [name ...]
"""
import http.client, io, json, math, os, struct, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'maps')
TILE = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{}/{}/{}.png'
CATALOG = 'https://api.plateauview.mlit.go.jp/datacatalog/plateau-datasets'
SOURCES = {'etopo1', 'gmted', 'srtm', 'ned', 'ned13', 'ned_topobathy', '3dep'}

# name: west, south, east, north, columns, zoom of the tiles
LAND = {
    'earth': (-180, -90, 180, 90, 384, 3),
    'japan': (122.5, 24, 149.5, 46, 260, 6),
    'fuji': (138.42, 35.15, 139.04, 35.60, 200, 10),
    'sakura': (130.42, 31.33, 130.90, 31.79, 200, 10),
    'aso': (130.86, 32.73, 131.30, 33.08, 200, 10),
    'canyon': (-112.44, 36.0, -112.02, 36.33, 200, 11),
    'everest': (86.66, 27.80, 87.16, 28.20, 200, 10),
    'hawaii': (-160.6, 18.4, -154.4, 22.6, 260, 7),
}
# name: dataset, longitude and latitude of the middle, width in metres
CITY = {
    'shinjuku': ('13104_bldg_lod2_no_texture', 139.6925, 35.6905, 900),
    'tokyo': ('13101_bldg_lod2_no_texture', 139.7640, 35.6810, 900),
    'shibuya': ('13113_bldg_lod2_no_texture', 139.7016, 35.6585, 560),
    'matsue': ('32201_bldg_lod3_no_texture', 133.0507, 35.4751, 50),
}


def get(url):
    for i in range(4):
        try:
            with urllib.request.urlopen(url, timeout=30) as r:
                return r.read(), r.headers
        except (OSError, http.client.HTTPException):
            if i == 3:
                raise


def number(x, out):
    x = ~(x << 1) if x < 0 else x << 1
    while x >= 32:
        out.append(chr((32 | (x & 31)) + 63))
        x >>= 5
    out.append(chr(x + 63))


def text(values):
    out = []
    for x in values:
        number(int(x), out)
    return ''.join(out)


# ---------- land ----------
def heights(w, s, e, n, nx, zoom):
    """metres, north first; cells are square on the ground (the whole Earth: square in degrees)"""
    globe = e - w > 359
    ny = nx // 2 if globe else round(nx * (n - s) / ((e - w) * math.cos(math.radians((n + s) / 2))))
    size = 256 * 2 ** zoom
    k = 3  # each cell is the mean of k x k points
    lon = w + (np.arange(nx * k) + .5) / (nx * k) * (e - w)
    lat = n - (np.arange(ny * k) + .5) / (ny * k) * (n - s)
    X = (lon + 180) / 360 * size - .5
    Y = (1 - np.arcsinh(np.tan(np.radians(np.clip(lat, -85.05, 85.05)))) / math.pi) / 2 * size - .5
    Y = np.clip(Y, 0, size - 1.001)
    x0, x1, y0, y1 = int(X.min() // 256), int((X.max() + 1) // 256), int(Y.min() // 256), int((Y.max() + 1) // 256)
    T = [(x, y) for y in range(y0, min(y1, 2 ** zoom - 1) + 1) for x in range(x0, x1 + 1)]
    big = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256))
    used = set()

    def load(t):
        b, head = get(TILE.format(zoom, t[0] % 2 ** zoom, t[1]))
        a = np.asarray(Image.open(io.BytesIO(b)).convert('RGB')).astype(float)
        big[(t[1] - y0) * 256:(t[1] - y0 + 1) * 256, (t[0] - x0) * 256:(t[0] - x0 + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
        return {q.strip().split('/')[0] for q in head.get('x-amz-meta-x-imagery-sources', '').split(',')}
    with ThreadPoolExecutor(12) as pool:
        used.update(*pool.map(load, T))
    assert used <= SOURCES, used
    X, Y = X - x0 * 256, Y - y0 * 256
    xi, yi = np.floor(X).astype(int), np.floor(Y).astype(int)
    fx, fy = (X - xi)[None, :], (Y - yi)[:, None]
    at = lambda j, i: big[np.clip(j, 0, big.shape[0] - 1)][:, np.clip(i, 0, big.shape[1] - 1)]
    z = (at(yi, xi) * (1 - fx) + at(yi, xi + 1) * fx) * (1 - fy) + (at(yi + 1, xi) * (1 - fx) + at(yi + 1, xi + 1) * fx) * fy
    z = z.reshape(ny, k, nx, k).mean((1, 3))
    if globe:  # the tiles end at 85 degrees: fade to the mean of the last ring at each pole
        r = int(ny * 5 / 180) + 1
        for a in (z, z[::-1]):
            m = a[r].mean()
            for j in range(r):
                a[j] = m + (a[r] - m) * j / r
    return z, used


def land(name):
    w, s, e, n, nx, zoom = LAND[name]
    z, used = heights(w, s, e, n, nx, zoom)
    q = max(1, round((z.max() - z.min()) / 900))
    v = np.rint(z / q).astype(int)
    p = np.zeros((v.shape[0] + 1, v.shape[1] + 1), int)
    p[1:, 1:] = v
    d = p[1:, 1:] - p[1:, :-1] - p[:-1, 1:] + p[:-1, :-1]  # what the left, upper and upper-left neighbours do not tell
    cell = (e - w) / nx * 111320 * math.cos(math.radians((n + s) / 2))
    print(name, z.shape, 'cell %.0f m,' % cell, 'heights %.0f..%.0f m, step %d m' % (z.min(), z.max(), q), sorted(used))
    return {'w': nx, 'h': z.shape[0], 'cell': round(cell, 1), 'q': q, 'z': text(d.ravel())}


# ---------- cities ----------
def ecef(lon, lat, h=0):
    lon, lat = math.radians(lon), math.radians(lat)
    e2, N = 0.00669437999014, 6378137 / math.sqrt(1 - 0.00669437999014 * math.sin(lat) ** 2)
    return np.array([(N + h) * math.cos(lat) * math.cos(lon), (N + h) * math.cos(lat) * math.sin(lon), (N * (1 - e2) + h) * math.sin(lat)])


def buildings(url, lon, lat, size):
    """list of (points in metres east, north, up; triangles), one per building whose middle lies in the square"""
    import DracoPy
    tree = json.loads(get(url)[0])['root']
    dl, da = size * .75 / (6378137 * math.cos(math.radians(lat))), size * .75 / 6378137
    lo, la, files = math.radians(lon), math.radians(lat), []

    def walk(t):
        r = t['boundingVolume']['region']
        if r[0] > lo + dl or r[2] < lo - dl or r[1] > la + da or r[3] < la - da:
            return
        if t.get('children'):
            for c in t['children']:
                walk(c)
        else:
            files.append(t['content'].get('uri') or t['content']['url'])
    walk(tree)
    o = ecef(lon, lat)
    R = np.array([[-math.sin(lo), math.cos(lo), 0], [-math.sin(la) * math.cos(lo), -math.sin(la) * math.sin(lo), math.cos(la)], [math.cos(la) * math.cos(lo), math.cos(la) * math.sin(lo), math.sin(la)]])

    def load(name):
        b = get(url.replace('tileset.json', name))[0]
        fj, fb, bj, bb = struct.unpack('<4I', b[12:28])
        g = b[28 + fj + fb + bj + bb:]
        n = struct.unpack('<I', g[12:16])[0]
        j, blob, out = json.loads(g[20:20 + n]), g[28 + n:], []
        for m in j['meshes']:
            for pr in m['primitives']:
                x = pr['extensions']['KHR_draco_mesh_compression']
                v = j['bufferViews'][x['bufferView']]
                d = DracoPy.decode(blob[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])
                P = np.asarray(d.points, float).reshape(-1, 3)
                ids = np.asarray(d.get_attribute_by_unique_id(x['attributes']['_BATCHID'])['data']).ravel().astype(int)
                P = np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1) + np.array(j['extensions']['CESIUM_RTC']['center']) - o
                P, F = P @ R.T, np.asarray(d.faces, int).reshape(-1, 3)
                P[:, 2] += (P[:, 0] ** 2 + P[:, 1] ** 2) / 2 / 6371000
                for i in np.unique(ids):
                    f = F[ids[F[:, 0]] == i]
                    u, k = np.unique(f, return_inverse=True)
                    q = P[u]
                    c = (q.min(0) + q.max(0)) / 2
                    if max(abs(c[0]), abs(c[1])) < size / 2:
                        out.append((q, k.reshape(-1, 3)))
        return out
    with ThreadPoolExecutor(12) as pool:
        return [b for l in pool.map(load, files) for b in l]


def city(name):
    ds, lon, lat, size = CITY[name]
    D = {d['id']: d for d in json.loads(get(CATALOG)[0])['datasets']}
    B = buildings(D[ds]['url'], lon, lat, size)
    q, low, out = (.5 if size > 300 else .1), [], []
    for P, F in B:
        base, top = P[:, 2].min(), P[:, 2].max()
        a, b = P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]
        roof = np.abs(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]).sum() / 4
        if top - base < 3 or roof < 25:
            continue
        V, k = np.unique(np.rint(P / q).astype(int), axis=0, return_inverse=True)
        F = k.ravel()[F]
        F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
        F = F[~np.all(V[F][:, :, 2] <= round(base / q) + 1, axis=1)]  # nobody sees the floor
        if not len(F):
            continue
        u, k = np.unique(F, return_inverse=True)
        V, F = V[u], k.reshape(-1, 3)
        out.append((V, F, base))
        low.append(base)
    g = int(round(np.percentile(low, 2) / q))
    seq = []
    out.sort(key=lambda b: (int(b[0][:, 0].mean() // 200), b[0][:, 1].mean()))
    seq.append(len(out))
    last = np.zeros(3, int)
    for V, F, _ in out:
        seq += [len(V), len(F)]
        for v in V - [0, 0, g]:
            seq += (v - last).tolist()
            last = v
        F = np.array([np.roll(f, -int(np.argmin(f))) for f in F])
        F = F[np.lexsort((F[:, 2], F[:, 1], F[:, 0]))]
        a = 0
        for f in F.tolist():
            seq += [f[0] - a, f[1] - f[0], f[2] - f[0]]
            a = f[0]
    print(name, len(out), 'buildings of', len(B), sum(len(b[0]) for b in out), 'points', sum(len(b[1]) for b in out), 'triangles, top %.0f m,' % (max(b[0][:, 2].max() for b in out) * q - g * q), 'ground differs by %.1f m' % (np.percentile(low, 98) - np.percentile(low, 2)))
    return {'size': size, 'q': q, 'b': text(seq)}


def main(names):
    os.makedirs(OUT, exist_ok=True)
    for k in names or [*LAND, *CITY]:
        d, path = land(k) if k in LAND else city(k), os.path.join(OUT, k + '.json')
        with open(path, 'w') as f:
            json.dump(d, f, separators=(',', ':'))
        print('  ', os.path.getsize(path) // 1024, 'KB')


if __name__ == '__main__':
    main(sys.argv[1:])
