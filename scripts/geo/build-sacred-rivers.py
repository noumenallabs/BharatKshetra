#!/usr/bin/env python3
"""Build the sacred rivers used by "follow a river" (docs/design/revamp-spec.md, section 5.17).

Takes Natural Earth's 1:10m river and lake centrelines (public domain), joins the parts of
each named river into one line that runs from its source to its mouth (sea or confluence),
simplifies it to about 300 m, and writes src/lib/geo/sacred-rivers-data.json.

The line runs source first, so a temple's position along it (PostGIS ST_LineLocatePoint)
orders temples from source to mouth. Adding a river means adding one RIVERS entry here.

Usage (from the repo root; needs network access to raw.githubusercontent.com):
    python3 scripts/geo/build-sacred-rivers.py
"""
import heapq, json, math, os, sys, tempfile, urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'src', 'lib', 'geo', 'sacred-rivers-data.json')
NE_URL = ('https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'
          'ne_10m_rivers_lake_centerlines.geojson')
NE = os.path.join(tempfile.gettempdir(), 'bk-natural-earth', 'ne_10m_rivers_lake_centerlines.geojson')

# slug, Natural Earth name, English name, local names, source label, mouth label,
# mouth kind, source point (lon, lat), mouth point (lon, lat)
RIVERS = [
    # Natural Earth draws the Ganga from the Alaknanda above Badrinath and splits it at
    # Farakka; the Hooghly branch is the one that flows past Kolkata to the sea.
    ('ganga', 'Ganges', 'Ganga', ['गंगा'], 'Badrinath', 'Bay of Bengal', 'sea',
     (79.84, 30.89), (88.07, 22.0)),
    ('yamuna', 'Yamuna', 'Yamuna', ['यमुना'], 'Yamunotri', 'Ganga at Prayagraj', 'confluence',
     (78.46, 31.02), (81.89, 25.42)),
    ('narmada', 'Narmada', 'Narmada', ['नर्मदा'], 'Amarkantak', 'Arabian Sea', 'sea',
     (81.75, 22.67), (72.60, 21.63)),
    ('godavari', 'Godävari', 'Godavari', ['గోదావరి', 'गोदावरी'], 'Trimbak', 'Bay of Bengal', 'sea',
     (73.53, 19.93), (82.30, 16.60)),
    ('krishna', 'Krishna', 'Krishna', ['కృష్ణా', 'कृष्णा'], 'Mahabaleshwar', 'Bay of Bengal', 'sea',
     (73.66, 17.92), (81.10, 15.75)),
    ('kaveri', 'Cauvery', 'Kaveri', ['காவிரி', 'ಕಾವೇರಿ'], 'Talakaveri', 'Bay of Bengal', 'sea',
     (75.49, 12.38), (79.85, 11.14)),
    ('tungabhadra', 'Tungabhadra', 'Tungabhadra', ['ತುಂಗಭದ್ರಾ', 'తుంగభద్ర'], 'Koodli',
     'Krishna at Sangameshwaram', 'confluence', (75.68, 13.98), (78.25, 15.88)),
    ('sindhu', 'Indus', 'Sindhu', ['सिन्धु'], 'Tibet', 'Arabian Sea', 'sea',
     (79.73, 32.44), (67.45, 23.95)),
]

# Rivers whose Natural Earth line starts below the source point given above.
EXTEND_TO_SOURCE = {'yamuna', 'narmada', 'godavari', 'krishna', 'kaveri'}

SNAP = 0.02        # degrees: endpoints closer than this are the same node
GAP = 0.25         # degrees: largest gap bridged between parts (lakes, dams)
SIMPLIFY = 0.003   # degrees: about 300 m


def load():
    if not os.path.exists(NE):
        os.makedirs(os.path.dirname(NE), exist_ok=True)
        print('downloading Natural Earth rivers', file=sys.stderr)
        urllib.request.urlretrieve(NE_URL, NE)
    return json.load(open(NE, encoding='utf-8'))


def km(a, b):
    la1, la2 = math.radians(a[1]), math.radians(b[1])
    d = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin(math.radians(b[0] - a[0]) / 2) ** 2
    return 2 * 6371.0088 * math.asin(math.sqrt(d))


def deg(a, b):
    return math.hypot(a[0] - b[0], a[1] - b[1])


def parts_for(data, ne_name):
    out = []
    for f in data['features']:
        if f['properties'].get('name') != ne_name:
            continue
        g = f['geometry']
        lines = g['coordinates'] if g['type'] == 'MultiLineString' else [g['coordinates']]
        out += [[(float(x), float(y)) for x, y in l] for l in lines if len(l) >= 2]
    return out


def split_at_joins(parts):
    """Split a part wherever another part starts or ends on one of its inner points."""
    ends = [p for line in parts for p in (line[0], line[-1])]
    out = []
    for line in parts:
        cuts = [i for i in range(1, len(line) - 1) if any(deg(line[i], e) < SNAP for e in ends)]
        start = 0
        for i in cuts:
            if i - start >= 1:
                out.append(line[start:i + 1])
                start = i
        out.append(line[start:])
    return [l for l in out if len(l) >= 2]


def path(parts, src, mouth):
    """Shortest chain of parts from the node nearest the source to the node nearest the mouth."""
    nodes = []

    def node(p):
        for i, q in enumerate(nodes):
            if deg(p, q) < SNAP:
                return i
        nodes.append(p)
        return len(nodes) - 1

    edges = {}
    for k, line in enumerate(parts):
        a, b = node(line[0]), node(line[-1])
        w = sum(km(line[i], line[i + 1]) for i in range(len(line) - 1))
        edges.setdefault(a, []).append((b, w, line))
        edges.setdefault(b, []).append((a, w, line[::-1]))
    for i, p in enumerate(nodes):
        for j, q in enumerate(nodes):
            if i != j and deg(p, q) < GAP:
                edges.setdefault(i, []).append((j, km(p, q) * 3, [p, q]))  # bridging costs more
    s = min(range(len(nodes)), key=lambda i: deg(nodes[i], src))
    t = min(range(len(nodes)), key=lambda i: deg(nodes[i], mouth))
    dist, prev, heap = {s: 0.0}, {}, [(0.0, s)]
    while heap:
        d, u = heapq.heappop(heap)
        if u == t:
            break
        if d > dist.get(u, math.inf):
            continue
        for v, w, line in edges.get(u, []):
            nd = d + w
            if nd < dist.get(v, math.inf):
                dist[v], prev[v] = nd, (u, line)
                heapq.heappush(heap, (nd, v))
    if t not in dist:
        raise SystemExit(f'no path from source to mouth ({len(parts)} parts)')
    chain, u = [], t
    while u != s:
        u, line = prev[u]
        chain.append(line)
    coords = []
    for line in reversed(chain):
        coords += line if not coords else line[1:]
    return coords


def dp(pts, eps):
    if len(pts) < 3:
        return pts
    a, b = pts[0], pts[-1]
    dx, dy = b[0] - a[0], b[1] - a[1]
    L = math.hypot(dx, dy) or 1e-12
    imax, dmax = 0, 0.0
    for i in range(1, len(pts) - 1):
        d = abs(dy * (pts[i][0] - a[0]) - dx * (pts[i][1] - a[1])) / L
        if d > dmax:
            imax, dmax = i, d
    if dmax <= eps:
        return [a, b]
    return dp(pts[:imax + 1], eps)[:-1] + dp(pts[imax:], eps)


def main():
    sys.setrecursionlimit(20000)
    data = load()
    rivers = []
    for slug, ne_name, name, local, src_label, mouth_label, mouth_kind, src, mouth in RIVERS:
        parts = parts_for(data, ne_name)
        coords = path(split_at_joins(parts), src, mouth)
        # Natural Earth often starts a river some km below its sacred source (Trimbak,
        # Amarkantak, Talakaveri...). Join the source on with a straight headwater segment, so
        # the temples at the source fall inside the corridor and come first.
        if slug in EXTEND_TO_SOURCE and km(coords[0], src) > 3:
            coords = [src] + coords
        coords = dp(coords, SIMPLIFY)
        length = sum(km(coords[i], coords[i + 1]) for i in range(len(coords) - 1))
        rivers.append({
            'slug': slug, 'nameEn': name, 'nameLocal': local,
            'sourceLabel': src_label, 'mouthLabel': mouth_label, 'mouthKind': mouth_kind,
            'lengthKm': round(length),
            'coordinates': [[round(x, 4), round(y, 4)] for x, y in coords],
        })
        print(f'{slug}: {len(parts)} parts, {len(coords)} points, {round(length)} km', file=sys.stderr)
    out = {
        'source': 'Natural Earth 1:10m rivers and lake centerlines (public domain), '
                  'joined source to mouth by scripts/geo/build-sacred-rivers.py',
        'rivers': rivers,
    }
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    print('wrote', os.path.relpath(OUT, ROOT), os.path.getsize(OUT), 'bytes', file=sys.stderr)


if __name__ == '__main__':
    main()
