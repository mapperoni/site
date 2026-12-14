import assert from "node:assert/strict";
import test from "node:test";
import {
  convertGrid,
  type GridColumns,
  suggestGrid,
} from "../../src/app/tools/_lib/bulk-coordinates.ts";
import { csvToGeoJson, table } from "../../src/app/tools/_lib/tables.ts";

function convert(csv: string, options: GridColumns = {}) {
  const result = convertGrid(csv, options);
  const { header, rows } = table(result.text);
  assert.equal(result.rows, rows.length);
  return {
    header,
    warnings: result.warnings,
    data: rows.map((row) =>
      Object.fromEntries(header.map((name, index) => [name, row[index]])),
    ),
  };
}

test("decimal degrees retain quoted UTF-8 attributes and add coordinates in the right order", () => {
  const {
    data: [row],
    warnings,
  } = convert(
    '\ufeffid;note;Lng;LAT;extra\r\n001;"Café; ""A""";2.000;4.9e1;=1+1',
  );
  assert.deepEqual(warnings, []);
  assert.equal(row.id, "001");
  assert.equal(row.note, 'Café; "A"');
  assert.equal(row.extra, "'=1+1");
  assert.equal(row.Lng, "2.000");
  assert.equal(row.LAT, "4.9e1");
  assert.equal(row.latitude_dd, "49");
  assert.equal(row.longitude_dd, "2");
  assert.equal(row.latitude_dms, "49° 0′ 0″ N");
  assert.equal(row.longitude_dms, "2° 0′ 0″ E");
  assert.equal(row.utm_epsg, "EPSG:32631");
  // https://proj.org/en/stable/operations/projections/webmerc.html
  assert.equal(Number(row.web_mercator_x_m).toFixed(2), "222638.98");
  assert.equal(Number(row.web_mercator_y_m).toFixed(2), "6274861.39");
});

test("DMS columns use the selected axes, preserve original values and avoid heading collisions", () => {
  const input =
    "longitude_dms,latitude_dms,latitude_dms_2\n123 30 00 W,44° 15′ 0″ S,keep";
  assert.equal(suggestGrid(table(input).header).projection, "dms");
  const {
    data: [row],
    header,
  } = convert(input);
  assert.equal(row.latitude_dd, "-44.25");
  assert.equal(row.longitude_dd, "-123.5");
  assert.equal(row.latitude_dms_2, "keep");
  assert.equal(row.latitude_dms_3, "44° 15′ 0″ S");
  assert.equal(row.longitude_dms_2, "123 30 00 W");
  assert.equal(new Set(header).size, header.length);
  const custom = convert("north angle,east angle,longitude_dd\n0,180,old", {
    latitude: "north angle",
    longitude: "east angle",
  }).data[0];
  assert.equal(custom.longitude_dd, "180");
  assert.equal(custom.longitude_dd_2, "old");
  assert.equal(custom.utm_zone, "60");
});

test("UTM accepts zoned and separate hemispheres and preserves the input zone at boundaries", () => {
  // https://proj.org/en/stable/operations/projections/utm.html
  const input =
    "UTM Easting (m),Northing,Zone,Hemisphere\n687071.44,6210141.33,32,N\n740526.32,5123750.87,59 s,";
  const [north, south] = convert(input).data;
  assert.ok(Math.abs(Number(north.latitude_dd) - 56) < 1e-7);
  assert.ok(Math.abs(Number(north.longitude_dd) - 12) < 1e-7);
  assert.equal(north.utm_zone, "32");
  assert.equal(north.utm_epsg, "EPSG:32632");
  assert.ok(Math.abs(Number(south.latitude_dd) + 44) < 1e-7);
  assert.ok(Math.abs(Number(south.longitude_dd) - 174) < 1e-7);
  assert.equal(south.utm_hemisphere, "S");
  assert.equal(south.utm_epsg, "EPSG:32759");
  assert.equal(south.utm_easting_m, "740526.32");
  const onlyZone = convert("zone,easting,northing\n10N,500000,0").data[0];
  assert.equal(onlyZone.longitude_dd, "-123");
  assert.equal(onlyZone.latitude_dd, "0");
});

test("Web Mercator X/Y round-trip through decimal degrees, including the rounded world limit", () => {
  const {
    data: [sample, edge],
    warnings,
  } = convert("X,Y\n222638.98,6274861.39\n20037508.343,-20037508.343");
  assert.ok(Math.abs(Number(sample.latitude_dd) - 49) < 1e-7);
  assert.ok(Math.abs(Number(sample.longitude_dd) - 2) < 1e-7);
  assert.equal(sample.web_mercator_x_m, "222638.98");
  assert.equal(sample.web_mercator_y_m, "6274861.39");
  assert.equal(edge.longitude_dd, "180");
  assert.equal(edge.utm_zone, "");
  assert.match(warnings[0], /1 row.*UTM/);
});

test("CSV to GeoJSON detects the derived decimal columns ahead of original X/Y and DMS fields", () => {
  const mercator = convertGrid("id,X,Y\n0041,222638.98,6274861.39", {});
  const [feature] = csvToGeoJson(mercator.text, {}).features;
  assert.equal(feature.properties?.id, "0041");
  assert.equal(feature.geometry?.type, "Point");
  const [lon, lat] = feature.geometry.coordinates;
  assert.ok(Math.abs(lon - 2) < 1e-7);
  assert.ok(Math.abs(lat - 49) < 1e-7);
  const dms = convertGrid("lat,lon,LATITUDE_DD\n49 0 0 N,2 0 0 E,old", {
    projection: "dms",
    latitude: "lat",
    longitude: "lon",
  });
  const [point] = csvToGeoJson(dms.text, {}).features;
  assert.deepEqual(point.geometry, { type: "Point", coordinates: [2, 49] });
  assert.equal(point.properties?.LATITUDE_DD_2, "old");
});

test("blank pairs and polar rows remain in the CSV with unavailable conversions left blank", () => {
  const {
    data: [a, b, c, d],
    warnings,
  } = convert("id,lat,lon\n01,,\n02,-90,-1\n03,85,0\n04,84,10");
  assert.equal(a.id, "01");
  assert.equal(a.latitude_dd, "");
  assert.equal(a.web_mercator_x_m, "");
  assert.equal(b.latitude_dms, "90° 0′ 0″ S");
  assert.equal(b.utm_epsg, "");
  assert.equal(b.web_mercator_y_m, "");
  assert.equal(c.utm_northing_m, "");
  assert.equal(c.web_mercator_x_m, "0");
  assert.equal(d.utm_zone, "33");
  assert.equal(warnings.length, 3);
  assert.match(warnings[1], /2 rows.*UTM/);
  assert.match(warnings[2], /1 row.*Web Mercator/);
});

test("missing or reused columns and invalid row values fail with actionable errors", () => {
  assert.throws(() => convertGrid("a,b\n1,2", {}), /latitude/);
  assert.throws(
    () => convertGrid("lat,lon\n1,2", { longitude: "lat" }),
    /different column/,
  );
  for (const bad of [",1", "1,", "91,0", "0,181", "abc,0", "1e999,1"]) {
    assert.throws(() => convertGrid(`lat,lon\n0,0\n${bad}`, {}), /CSV row 3/);
  }
  assert.throws(
    () => convertGrid("lat,lon\n45 0 0 E,0 0 0 W", { projection: "dms" }),
    /CSV row 2.*latitude/,
  );
  assert.throws(
    () => convertGrid("x,y\n20037509,0", {}),
    /CSV row 2.*Mercator/,
  );
  for (const bad of ["10,", "10N,S", "10T,N", "10,E", "61,N", "0,S"]) {
    assert.throws(
      () =>
        convertGrid(
          `easting,northing,zone,hemisphere\n500000,5000000,${bad}`,
          {},
        ),
      /CSV row 2/,
    );
  }
});

test("conversion enforces row and output-cell limits before projecting data", () => {
  assert.throws(
    () => convertGrid(`lat,lon\n${"x,y\n".repeat(50_001)}`, {}),
    /50,000/,
  );
  const headers = [
    "lat",
    "lon",
    ...Array.from({ length: 28 }, (_, i) => `value${i}`),
  ];
  const row = `x,y${",".repeat(28)}\n`;
  const wide = `${headers.join(",")}\n${row.repeat(50_000)}`;
  assert.throws(() => convertGrid(wide, {}), /two million/);
});
