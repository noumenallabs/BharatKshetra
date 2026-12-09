#!/usr/bin/env python3
"""Build the survey-atlas India map geometry used by src/components/atlas/india-survey-map.tsx.

Projects the official Survey of India outline (public/tiles/india-soi-polygon.geojson)
with India's Lambert Conformal Conic (standard parallels 12°28'22.6"N and 35°10'22.2"N,
origin 24°N 80°E), adds Natural Earth rivers, state lines and neighbouring countries,
simplifies everything to a fixed 800-unit-wide SVG frame, and writes
src/lib/geo/india-survey-map.json together with the projection parameters, so the app
can place any latitude/longitude on the same frame.

Usage (from the repo root; needs network access to raw.githubusercontent.com):
    python3 scripts/geo/build-india-survey-map.py
"""
import json, math, os, sys, tempfile, urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SOI = os.path.join(ROOT, 'public', 'tiles', 'india-soi-polygon.geojson')
OUT = os.path.join(ROOT, 'src', 'lib', 'geo', 'india-survey-map.json')
NE_BASE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'
NE = os.path.join(tempfile.gettempdir(), 'bk-natural-earth') + os.sep
os.makedirs(NE, exist_ok=True)
for f in ('ne_10m_rivers_lake_centerlines', 'ne_10m_admin_1_states_provinces_lines', 'ne_50m_admin_0_countries'):
    dest = NE + f + '.geojson'
    if not os.path.exists(dest):
        print('downloading', f, file=sys.stderr)
        urllib.request.urlretrieve(NE_BASE + f + '.geojson', dest)

# LCC — India: standard parallels 12°28'22.6" and 35°10'22.2", origin 24N 80E
R = 1.0
p1, p2, p0, l0 = map(math.radians, (12.472944, 35.172806, 24.0, 80.0))
n = math.log(math.cos(p1) / math.cos(p2)) / math.log(math.tan(math.pi/4 + p2/2) / math.tan(math.pi/4 + p1/2))
F = math.cos(p1) * math.tan(math.pi/4 + p1/2) ** n / n
rho0 = R * F / math.tan(math.pi/4 + p0/2) ** n
def proj(lon, lat):
    rho = R * F / math.tan(math.pi/4 + math.radians(lat)/2) ** n
    th = n * (math.radians(lon) - l0)
    return rho * math.sin(th), rho0 - rho * math.cos(th)

def dp(pts, eps):
    if len(pts) < 3: return pts
    a, b = pts[0], pts[-1]
    dx, dy = b[0]-a[0], b[1]-a[1]; L = math.hypot(dx, dy) or 1e-12
    imax, dmax = 0, 0
    for i in range(1, len(pts)-1):
        d = abs(dy*(pts[i][0]-a[0]) - dx*(pts[i][1]-a[1])) / L
        if d > dmax: imax, dmax = i, d
    if dmax <= eps: return [a, b]
    return dp(pts[:imax+1], eps)[:-1] + dp(pts[imax:], eps)

g = json.load(open(SOI)); geom = g['features'][0]['geometry']
polys = [p[0] for p in geom['coordinates']]
main = max(polys, key=len)

def inside(lon, lat, ring=main):
    c = False; j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i]; xj, yj = ring[j]
        if (yi > lat) != (yj > lat) and lon < (xj-xi)*(lat-yi)/(yj-yi) + xi: c = not c
        j = i
    return c

# bounds over everything
allp = [proj(*c) for p in polys for c in p]
minx = min(p[0] for p in allp); maxx = max(p[0] for p in allp)
miny = min(p[1] for p in allp); maxy = max(p[1] for p in allp)
W = 800; pad = 16
s = (W - 2*pad) / (maxx - minx)
H = round((maxy - miny) * s + 2*pad)
def px(lon, lat):
    x, y = proj(lon, lat)
    return (pad + (x - minx) * s, pad + (maxy - y) * s)

def path(rings, eps, closed=True, minlen=0):
    out = []
    for r in rings:
        raw = [px(c[0], c[1]) for c in r]
        if closed and len(raw) > 3:
            k = max(range(len(raw)), key=lambda i: (raw[i][0]-raw[0][0])**2 + (raw[i][1]-raw[0][1])**2)
            pts = dp(raw[:k+1], eps)[:-1] + dp(raw[k:], eps)
        else:
            pts = dp(raw, eps)
        if len(pts) < 2: continue
        if closed and len(pts) < 4: continue
        xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
        if max(max(xs)-min(xs), max(ys)-min(ys)) < minlen: continue
        out.append('M' + 'L'.join(f'{x:.1f},{y:.1f}' for x, y in pts) + ('Z' if closed else ''))
    return ''.join(out)


def clip_rect(pts, x0, y0, x1, y1):
    def clip(pts, inside, inter):
        out = []
        for i in range(len(pts)):
            cur, prev = pts[i], pts[i-1]
            if inside(cur):
                if not inside(prev): out.append(inter(prev, cur))
                out.append(cur)
            elif inside(prev): out.append(inter(prev, cur))
        return out
    def ix(x):
        return lambda a, b: (x, a[1] + (b[1]-a[1]) * (x-a[0]) / ((b[0]-a[0]) or 1e-9))
    def iy(y):
        return lambda a, b: (a[0] + (b[0]-a[0]) * (y-a[1]) / ((b[1]-a[1]) or 1e-9), y)
    for ins, it in ((lambda p: p[0] >= x0, ix(x0)), (lambda p: p[0] <= x1, ix(x1)),
                    (lambda p: p[1] >= y0, iy(y0)), (lambda p: p[1] <= y1, iy(y1))):
        if not pts: break
        pts = clip(pts, ins, it)
    return pts

def path_clipped(rings, eps):
    out = []
    for r in rings:
        raw = clip_rect([px(c[0], c[1]) for c in r], -10, -10, W + 10, H + 10)
        if len(raw) < 4: continue
        k = max(range(len(raw)), key=lambda i: (raw[i][0]-raw[0][0])**2 + (raw[i][1]-raw[0][1])**2)
        pts = dp(raw[:k+1], eps)[:-1] + dp(raw[k:], eps)
        if len(pts) < 3: continue
        out.append('M' + 'L'.join(f'{x:.1f},{y:.1f}' for x, y in pts) + 'Z')
    return ''.join(out)

land = path(polys, 0.5, True, 0.6)

# state lines (India only), keep vertices inside the SOI mainland
st = json.load(open(NE + 'ne_10m_admin_1_states_provinces_lines.geojson'))
segs = []
for f in st['features']:
    pr = f['properties']
    if pr.get('adm0_a3') != 'IND' and pr.get('ADM0_A3') != 'IND': continue
    gm = f['geometry']; lines = gm['coordinates'] if gm['type'] == 'MultiLineString' else [gm['coordinates']]
    for ln in lines:
        cur = []
        for lon, lat in ln:
            if inside(lon, lat): cur.append((lon, lat))
            else:
                if len(cur) > 1: segs.append(cur)
                cur = []
        if len(cur) > 1: segs.append(cur)
states = path(segs, 0.9, False, 0)

# rivers: the big named systems only
KEEP = ['Ganges', 'Ganga', 'Yamuna', 'Brahmaputra', 'Godavari', 'Krishna', 'Narmada', 'Kaveri', 'Cauvery',
        'Mahanadi', 'Tapi', 'Indus', 'Chambal', 'Son', 'Ghaghara', 'Tungabhadra', 'Bhima', 'Sutlej']
rv = json.load(open(NE + 'ne_10m_rivers_lake_centerlines.geojson'))
rsegs = []; names = set()
for f in rv['features']:
    pr = f['properties']; nm = (pr.get('name') or pr.get('name_en') or '')
    if (pr.get('scalerank') or 10) > 6 or pr.get('featurecla') != 'River': continue
    gm = f['geometry']; lines = gm['coordinates'] if gm['type'] == 'MultiLineString' else [gm['coordinates']]
    for ln in lines:
        cur = []
        for lon, lat in ln:
            if inside(lon, lat): cur.append((lon, lat))
            else:
                if len(cur) > 1: rsegs.append(cur)
                cur = []
        if len(cur) > 1: rsegs.append(cur); names.add(nm)
rivers = path(rsegs, 0.8, False, 10)


# neighbouring countries (drawn under the SOI outline)
cn = json.load(open(NE + 'ne_50m_admin_0_countries.geojson'))
nb = []
for f in cn['features']:
    pr = f['properties']
    if pr.get('ADM0_A3') in ('IND',): continue
    gm = f['geometry']
    polys2 = gm['coordinates'] if gm['type'] == 'MultiPolygon' else [gm['coordinates']]
    for p in polys2:
        ring = p[0]
        xs = [c[0] for c in ring]; ys = [c[1] for c in ring]
        if max(xs) < 60 or min(xs) > 105 or max(ys) < 0 or min(ys) > 42: continue
        nb.append(ring)
neighbours = path_clipped(nb, 0.8)

# graticule every 5°
grat = []
for lon in range(70, 100, 5):
    grat.append([(lon, la/2) for la in range(10, 80)])
for lat in range(10, 40, 5):
    grat.append([(lo/2, lat) for lo in range(130, 200)])
graticule = path(grat, 0.3, False)
gl = {'lon': [(lon, *px(lon, 6.6)) for lon in range(70, 100, 5)], 'lat': [(lat, *px(67.2, lat)) for lat in range(10, 40, 5)]}

seas = {'arabian': px(66.9, 16.5), 'bengal': px(88.2, 15.2)}
scale500 = s * 500 / 6371.0  # pixels per 500 km (LCC scale is ~1 near the standard parallels)
json.dump({'projection': {'name': 'LCC India', 'lat1': 12.472944, 'lat2': 35.172806, 'lat0': 24.0, 'lon0': 80.0, 'minx': minx, 'maxy': maxy, 'scale': s, 'pad': pad},
           'source': {'boundary': 'Survey of India (public/tiles/india-soi-polygon.geojson)', 'context': 'Natural Earth (public domain)'},
           'neighbours': neighbours, 'seas': seas, 'scale500': scale500, 'W': W, 'H': H, 'land': land, 'states': states, 'rivers': rivers, 'graticule': graticule,
           'gl': gl}, open(OUT, 'w'), separators=(',', ':'))
print('W', W, 'H', H, 'land', len(land), 'states', len(states), 'rivers', len(rivers), sorted(names))
