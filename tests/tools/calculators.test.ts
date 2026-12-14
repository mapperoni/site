import assert from "node:assert/strict";
import { test } from "node:test";
import type { Position } from "geojson";
import {
  circle,
  earthRadius,
  greatCircle,
  parsePoint,
  pastedPoint,
  point,
  readNumber,
  webLimit,
} from "../../src/app/tools/_calculators/geo.ts";
import {
  boundsFeature,
  decodeGeohash,
  encodeGeohash,
  tileAt,
  tileInfo,
} from "../../src/app/tools/_calculators/grids.ts";
import {
  formatDms,
  fromMercator,
  fromUtm,
  parseDms,
  toMercator,
  toUtm,
  utmZone,
} from "../../src/app/tools/_calculators/projections.ts";
import {
  type ScaleFields,
  solveScale,
} from "../../src/app/tools/_calculators/scale.ts";

function near(actual: number, expected: number, tolerance: number) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${actual} is outside ${expected} ± ${tolerance}`,
  );
}

test("coordinate fields accept a pasted pair and reject blank or invalid numbers", () => {
  assert.deepEqual(pastedPoint("−33.867, 151.207"), {
    lat: "-33.867",
    lon: "151.207",
  });
  assert.deepEqual(pastedPoint("+12.25\t-2"), { lat: "+12.25", lon: "-2" });
  assert.equal(pastedPoint("13.4"), undefined);
  assert.equal(pastedPoint("NaN,0"), undefined);
  assert.deepEqual(parsePoint({ lat: "−.5", lon: "+165" }), point(-0.5, 165));
  for (const text of [" ", "-", "0x21", "1 2", "2.1 m", "NaN", "Infinity"])
    assert.throws(() => readNumber(text, "X"));
  assert.throws(() => parsePoint({ lat: "90.1", lon: "2" }), /Latitude/);
  assert.throws(() => parsePoint({ lat: "0", lon: "-181" }), /Longitude/);
});

test("DMS accepts common notation, handles negative sub-degree values and carries rounding", () => {
  near(parseDms("52°12′18.0″N", "lat"), 52.205, 1e-10);
  near(parseDms("000°07'08.4\"W", "lon"), -0.119, 1e-10);
  assert.equal(parseDms("−0:30:00", "lat"), -0.5);
  assert.equal(parseDms("33 30 0 s", "lat"), -33.5);
  assert.equal(formatDms(89.999999999, "lat"), "90° 0′ 0″ N");
  for (const degree of [-90, -12.023456, -0.01, 0, 27.66666, 90])
    near(parseDms(formatDms(degree, "lat"), "lat"), degree, 2e-8);
  for (const text of [
    "55°",
    "55 61 0 N",
    "55 00 60 S",
    "50 0 0 W",
    "90 0 1 N",
    "-10 20 30 N",
  ])
    assert.throws(() => parseDms(text, "lat"));
});

test("WGS 84 UTM matches the northern and southern PROJ examples", () => {
  // https://proj.org/en/stable/operations/projections/utm.html
  for (const [location, zone, hemisphere, easting, northing] of [
    [point(56, 12), 32, "N", 687071.44, 6210141.33],
    [point(-44, 174), 59, "S", 740526.32, 5123750.87],
  ] as const) {
    const utm = toUtm(location, { zone, hemisphere });
    assert.ok(utm);
    near(utm.easting, easting, 0.005);
    near(utm.northing, northing, 0.005);
    const inverse = fromUtm({ zone, hemisphere, easting, northing });
    near(inverse.lat, location.lat, 1e-7);
    near(inverse.lon, location.lon, 1e-7);
  }
});

test("UTM automatic zones respect Norway, Svalbard and extent edges", () => {
  assert.equal(utmZone(point(60, 4)), 32);
  assert.equal(utmZone(point(64, 4)), 31);
  assert.deepEqual(
    [8, 9, 21, 33, 42].map((lon) => utmZone(point(78, lon))),
    [31, 33, 35, 37, 38],
  );
  assert.equal(toUtm(point(0, 180))?.epsg, "EPSG:32660");
  assert.equal(toUtm(point(-1, -180))?.epsg, "EPSG:32701");
  for (const lat of [-80, -33.8688, 0, 84]) {
    const utm = toUtm(point(lat, 151.2093));
    assert.ok(utm);
    const inverse = fromUtm(utm);
    near(inverse.lat, lat, 1e-8);
    near(inverse.lon, 151.2093, 1e-8);
  }
  for (const lat of [-80.1, 84.1]) assert.equal(toUtm(point(lat, 0)), null);
  const sample = {
    zone: 32,
    hemisphere: "N",
    easting: 500000,
    northing: 4000000,
  } as const;
  for (const change of [
    { zone: 0 },
    { zone: 1.5 },
    { zone: 61 },
    { easting: 1 },
    { northing: -1 },
    { northing: 9999999 },
  ])
    assert.throws(() => fromUtm({ ...sample, ...change }));
});

test("Web Mercator matches PROJ and handles the rounded world edge", () => {
  // https://proj.org/en/stable/operations/projections/webmerc.html
  const projected = toMercator(point(49, 2));
  assert.ok(projected);
  near(projected.x, 222638.98, 0.005);
  near(projected.y, 6274861.39, 0.005);
  const inverse = fromMercator(projected.x, projected.y);
  near(inverse.lat, 49, 1e-10);
  near(inverse.lon, 2, 1e-10);
  assert.ok(toMercator(point(85.05112878, -180)));
  assert.equal(toMercator(point(90, 0)), null);
  const edge = fromMercator(20037508.343, -20037508.343);
  near(edge.lat, -webLimit, 1e-10);
  near(edge.lon, 180, 1e-10);
  assert.throws(() => fromMercator(20037509, 0), /Mercator/);
});

test("Cambridge to Paris gives the published distance, bearings and midpoint", () => {
  // https://www.movable-type.co.uk/scripts/geodesy/docs/latlon-spherical.js.html
  const trip = greatCircle(point(52.205, 0.119), point(48.857, 2.351));
  assert.ok(trip.midpoint && trip.initial !== null && trip.final !== null);
  near(trip.metres, 404300, 50);
  near(trip.initial, 156.2, 0.05);
  near(trip.final, 157.9, 0.05);
  near(trip.midpoint.lat, 50.5363, 0.00005);
  near(trip.midpoint.lon, 1.2746, 0.00005);
});

test("great-circle measurement takes the short path across the date line and avoids ambiguous bearings", () => {
  const crossing = greatCircle(point(0, 179), point(0, -179));
  near(crossing.metres, (earthRadius * Math.PI) / 90, 1e-6);
  assert.ok(crossing.midpoint);
  near(Math.abs(crossing.midpoint.lon), 180, 1e-9);
  assert.equal(crossing.initial, 90);
  const same = greatCircle(point(0, 180), point(0, -180));
  assert.equal(same.metres, 0);
  assert.equal(same.initial, null);
  const opposite = greatCircle(point(30, 20), point(-30, -160));
  assert.equal(opposite.midpoint, null);
  assert.equal(opposite.final, null);
  near(opposite.metres, Math.PI * earthRadius, 1e-6);
  assert.equal(greatCircle(point(90, 0), point(0, 0)).initial, null);
});

function checkRing(ring: Position[]) {
  assert.ok(ring.length >= 4);
  assert.deepEqual(ring[0], ring.at(-1));
  let signedArea = 0;
  const [x0, y0] = ring[0];
  for (let i = 1; i < ring.length; i++) {
    const [x, y] = ring[i],
      [a, b] = ring[i - 1];
    assert.ok(Math.abs(x) <= 180 && Math.abs(y) <= 90);
    signedArea += (a - x0) * (y - y0) - (b - y0) * (x - x0);
  }
  assert.ok(signedArea > 0, "exterior ring must be counterclockwise");
}

test("GeoJSON circles have a closed exterior and vertices at the requested distance", () => {
  const center = point(37, -122);
  const { feature, area, circumference } = circle(center, 5000, 128);
  assert.equal(feature.geometry.type, "Polygon");
  const [ring] = feature.geometry.coordinates;
  assert.equal(ring.length, 129);
  checkRing(ring);
  for (const [x, y] of ring)
    near(greatCircle(center, point(y, x)).metres, 5000, 1e-6);
  near(area, Math.PI * 5000 ** 2, 5);
  near(circumference, Math.PI * 10000, 0.004);
  assert.throws(() => circle(center, 0, 128), /at least/);
  assert.throws(() => circle(point(89.99, 0), 5000, 128), /poles/);
  assert.throws(() => circle(center, 10, 1e6), /segments/);
});

test("date-line circles split into two small correctly wound polygons", () => {
  for (const lon of [-180, -179.99, 179.99, 180]) {
    const { geometry } = circle(point(10, lon), 5000, 128).feature;
    assert.equal(geometry.type, "MultiPolygon");
    assert.equal(geometry.coordinates.length, 2);
    for (const [ring] of geometry.coordinates) {
      checkRing(ring);
      for (let i = 1; i < ring.length; i++)
        assert.ok(Math.abs(ring[i][0] - ring[i - 1][0]) < 1);
    }
  }
});

test("geohash conversions match PostGIS and preserve cells at every precision", () => {
  // https://postgis.net/docs/ST_GeoHash.html and ST_PointFromGeoHash
  assert.equal(encodeGeohash(point(48, -126), 5), "c0w3h");
  const cell = decodeGeohash(" 9QQJ ");
  assert.deepEqual(cell.center, point(36.123046875, -115.13671875));
  const feature = boundsFeature(cell.bounds, { geohash: cell.hash });
  assert.deepEqual(
    feature.bbox,
    [-115.3125, 36.03515625, -114.9609375, 36.2109375],
  );
  checkRing(feature.geometry.coordinates[0]);
  for (let digits = 1; digits <= 12; digits++) {
    for (const p of [
      point(0, 0),
      point(-90, -180),
      point(90, 180),
      point(60, -130),
    ]) {
      const hash = encodeGeohash(p, digits);
      const { center, bounds } = decodeGeohash(hash);
      assert.equal(encodeGeohash(center, digits), hash);
      assert.ok(
        bounds.south <= p.lat &&
          bounds.north >= p.lat &&
          bounds.west <= p.lon &&
          bounds.east >= p.lon,
      );
    }
  }
  for (const invalid of ["", "a", "99 li", "2?3", "1234567890123"])
    assert.throws(() => decodeGeohash(invalid));
  assert.throws(() => encodeGeohash(point(0, 0), 13));
});

test("Hachiko's XYZ and TMS tile addresses resolve to one Web Mercator tile", () => {
  // https://wiki.openstreetmap.org/wiki/Slippy_map_tilenames
  const tile = tileAt(point(35.6590699, 139.7006793), 18);
  assert.equal(tile.x, 232798);
  assert.equal(tile.y, 103246);
  assert.deepEqual(tileInfo(18, 232798, 158897, "tms"), tile);
  assert.deepEqual(tileAt(tile.center, 18), tile);
  checkRing(boundsFeature(tile.bounds, {}).geometry.coordinates[0]);
});

test("tile boundaries stay in the grid and invalid addresses fail", () => {
  assert.equal(tileAt(point(0, 180), 2).x, 3);
  assert.equal(tileAt(point(-85.05112878, 0), 2).y, 3);
  assert.equal(tileAt(point(webLimit, 0), 2).y, 0);
  assert.deepEqual(tileInfo(0, 0, 0).center, point(0, 0));
  for (const z of [0, 1, 15, 24, 30]) {
    const tile = tileInfo(z, 2 ** z - 1, 2 ** z - 1);
    assert.deepEqual(tileAt(tile.center, z), tile);
  }
  for (const z of [-1, 1.5, 31]) assert.throws(() => tileInfo(z, 0, 0));
  for (const index of [-1, 2.5, 4]) assert.throws(() => tileInfo(2, 0, index));
  assert.throws(() => tileAt(point(86, 0), 2), /latitudes/);
});

test("map scale solves ground, paper and denominator in metric and imperial units", () => {
  // USGS quadrangles use one inch per 2000 feet.
  const sample: ScaleFields = {
    find: "ground",
    ratio: "1:24,000",
    paper: "1",
    paperUnit: "in",
    ground: "2000",
    groundUnit: "ft",
  };
  near(solveScale(sample).ground, 2000, 1e-10);
  near(solveScale({ ...sample, find: "paper" }).paper, 1, 1e-10);
  near(solveScale({ ...sample, find: "ratio" }).ratio, 24000, 1e-10);
  assert.equal(
    solveScale({
      ...sample,
      ratio: "25000",
      paper: "4",
      paperUnit: "cm",
      groundUnit: "km",
    }).ground,
    1,
  );
  for (const ratio of ["0", "-1", "1:25,00", "1:0.1"])
    assert.throws(() => solveScale({ ...sample, ratio }));
  assert.throws(() => solveScale({ ...sample, find: "ratio", paper: "0" }));
});
