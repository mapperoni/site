import assert from "node:assert/strict";
import test from "node:test";
import { strToU8, unzipSync, zipSync } from "fflate";
import type { FeatureCollection, Geometry } from "geojson";
import {
  exampleShapefile,
  readShapefile,
  readXml,
  writeGpx,
  writeKml,
} from "../../src/app/tools/_lib/formats.ts";

const kml = `<kml xmlns="http://www.opengis.net/kml/2.2"><Document>
  <Placemark><name>Pier &amp; jetty</name>
    <ExtendedData><Data name="access"><value>public</value></Data></ExtendedData>
    <Point><coordinates>-3.2,55.9,0</coordinates></Point>
  </Placemark>
</Document></kml>`;

function collection(
  ...geometries: (Geometry | null)[]
): FeatureCollection<Geometry | null> {
  return {
    type: "FeatureCollection",
    features: geometries.map((geometry) => ({
      type: "Feature",
      geometry,
      properties: { name: "Overlook <A> & B" },
    })),
  };
}

test("KML import accepts UTF-8 XML and KMZ, handles attributes and does not fetch linked data", (t) => {
  const fetch = t.mock.method(globalThis, "fetch", () => {
    throw new Error("Unexpected request");
  });
  const main = kml.replace(
    "</Document>",
    "<NetworkLink><Link><href>https://example.com/data</href></Link></NetworkLink></Document>",
  );
  const kmz = zipSync({
    "DOC.KML": strToU8(main),
    "images/pin.png": new Uint8Array(12),
    "secondary.kml": strToU8(kml),
  });
  const { collection, warnings } = readXml(kmz.buffer, "kml");
  assert.equal(fetch.mock.callCount(), 0);
  assert.equal(collection.features.length, 2);
  assert.deepEqual(collection.features[0], {
    type: "Feature",
    geometry: { type: "Point", coordinates: [-3.2, 55.9, 0] },
    properties: { name: "Pier & jetty", access: "public" },
  });
  assert.deepEqual(
    readXml(strToU8(kml).buffer, "kml").collection.features[0],
    collection.features[0],
  );
  assert.equal(collection.features[1].geometry, null);
  assert.match(warnings.join(" "), /doc.kml/);
  assert.match(warnings.join(" "), /not fetched/);
});

test("KML round trip preserves a polygon with a hole, names, altitude, and null shapes", () => {
  const polygon: Geometry = {
    type: "Polygon",
    coordinates: [
      [
        [0, 0],
        [3, 0],
        [3, 3],
        [0, 3],
        [0, 0],
      ],
      [
        [1, 1],
        [1, 2],
        [2, 2],
        [2, 1],
        [1, 1],
      ],
    ],
  };
  const source = collection(
    polygon,
    { type: "Point", coordinates: [0, 3, -10] },
    null,
  );
  const output = writeKml(source);
  assert.ok(!output.includes("<A>"));
  const result = readXml(output, "kml");
  assert.deepEqual(result.collection, source);
  assert.match(result.warnings.join(" "), /no geometry/);
});

test("prefixed KML coordinates convert without flattening other namespaces", () => {
  const source =
    '<k:kml xmlns:k="http://www.opengis.net/kml/2.2"><k:Placemark><k:Point><k:coordinates>12,45</k:coordinates></k:Point></k:Placemark></k:kml>';
  assert.deepEqual(readXml(source, "kml").collection.features[0].geometry, {
    type: "Point",
    coordinates: [12, 45],
  });
});

test("GPX exports waypoints before tracks, preserves zero elevation and separates track segments", () => {
  const lines: Geometry = {
    type: "MultiLineString",
    coordinates: [
      [
        [1, 2, 5],
        [2, 3, 6],
      ],
      [
        [3, 4],
        [4, 5],
      ],
    ],
  };
  const route: Geometry = {
    type: "LineString",
    coordinates: [
      [-1, -2],
      [-3, -4],
    ],
  };
  const source = collection(
    lines,
    {
      type: "MultiPoint",
      coordinates: [
        [0, 0, 0],
        [180, 1e-7, 10],
      ],
    },
    route,
    { type: "Point", coordinates: [10, 20] },
  );
  const output = writeGpx(source);
  assert.match(output, /version="1.1" creator="Mapperoni"/);
  assert.ok(output.lastIndexOf("<wpt ") < output.indexOf("<trk>"));
  assert.match(
    output,
    /<wpt lat="0" lon="0"><ele>0<\/ele><name>Overlook &lt;A&gt; &amp; B<\/name>/,
  );
  assert.match(output, /<wpt lat="0\.0000001" lon="-180">/);
  const result = readXml(output, "gpx");
  assert.deepEqual(result.warnings, []);
  assert.deepEqual(
    result.collection.features.map((feature) => feature.geometry),
    [
      lines,
      route,
      { type: "Point", coordinates: [0, 0, 0] },
      { type: "Point", coordinates: [-180, 1e-7, 10] },
      { type: "Point", coordinates: [10, 20] },
    ],
  );
  assert.ok(
    result.collection.features.every(
      (feature) => feature.properties?.name === "Overlook <A> & B",
    ),
  );
});

test("GPX import keeps route distinction and timestamps and warns about unusable segments", () => {
  const xml = `<gpx><trk>
    <trkseg><trkpt lat="2" lon="1"/></trkseg><trkseg>
      <trkpt lat="3" lon="2"><time>2026-01-01T00:00:00Z</time></trkpt>
      <trkpt lat="4" lon="3"><time>2026-01-01T00:01:00Z</time></trkpt>
    </trkseg></trk>
    <rte><name>Route 1</name><rtept lon="5" lat="6"/><rtept lon="7" lat="8"/></rte>
  </gpx>`;
  const { collection, warnings } = readXml(xml, "gpx");
  assert.deepEqual(
    collection.features[0].properties?.coordinateProperties.times,
    ["2026-01-01T00:00:00Z", "2026-01-01T00:01:00Z"],
  );
  assert.equal(collection.features[1].properties?._gpxType, "rte");
  assert.deepEqual(collection.features[1].geometry, {
    type: "LineString",
    coordinates: [
      [5, 6],
      [7, 8],
    ],
  });
  assert.match(warnings.join(" "), /fewer than two points/);
});

test("TCX imports GPS positions with altitude and warns about missing GPS samples", () => {
  const activity = `<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2">
    <Activities><Activity Sport="Running"><Lap><Track>
      <Trackpoint><Position><LatitudeDegrees>50</LatitudeDegrees><LongitudeDegrees>4</LongitudeDegrees></Position><AltitudeMeters>12.5</AltitudeMeters></Trackpoint>
      <Trackpoint><Time>2026-01-01T00:00:00Z</Time></Trackpoint>
      <Trackpoint><Position><LatitudeDegrees>51</LatitudeDegrees><LongitudeDegrees>5</LongitudeDegrees></Position></Trackpoint>
    </Track></Lap></Activity></Activities></TrainingCenterDatabase>`;
  const result = readXml(activity, "tcx");
  assert.deepEqual(result.collection.features[0].geometry, {
    type: "LineString",
    coordinates: [
      [4, 50, 12.5],
      [5, 51],
    ],
  });
  assert.match(result.warnings.join(" "), /without GPS/);
  assert.throws(
    () =>
      readXml(
        "<TrainingCenterDatabase><Activities/></TrainingCenterDatabase>",
        "tcx",
      ),
    /GPS/,
  );
});

test("XML conversion rejects malformed markup, invalid positions and unsupported data", () => {
  assert.throws(() => readXml("<gpx><wpt></gpx>", "gpx"), /Invalid GPX XML/);
  assert.throws(() => readXml("<!DOCTYPE kml><kml/>", "kml"), /document type/);
  assert.throws(() => readXml(kml, "gpx"), /Expected a GPX/);
  assert.throws(
    () => readXml(kml.replace("-3.2", "bad"), "kml"),
    /coordinates/,
  );
  assert.throws(
    () => readXml('<gpx><wpt lat="1X" lon="2"/></gpx>', "gpx"),
    /coordinates/,
  );
  assert.throws(() => readXml("<gpx><wpt/></gpx>", "gpx"), /coordinates/);
  assert.throws(
    () =>
      writeGpx(
        collection({
          type: "Polygon",
          coordinates: [
            [
              [0, 0],
              [1, 0],
              [0, 1],
              [0, 0],
            ],
          ],
        }),
      ),
    /cannot represent Polygon/,
  );
  assert.throws(() => writeGpx(collection(null)), /no geometry/);
});

test("archive imports enforce one unambiguous layer, relative paths and bounded extraction", async () => {
  const noKml = zipSync({ "info.txt": strToU8("No data") }).buffer;
  assert.throws(() => readXml(noKml, "kml"), /no KML/);
  assert.throws(
    () =>
      readXml(
        zipSync({ "a.kml": strToU8(kml), "b.kml": strToU8(kml) }).buffer,
        "kml",
      ),
    /multiple KML/,
  );
  assert.throws(
    () => readXml(zipSync({ "../data.kml": strToU8(kml) }).buffer, "kml"),
    /relative paths/,
  );
  assert.throws(
    () =>
      readXml(
        zipSync({ "doc.kml": strToU8(kml), "DOC.KML": strToU8(kml) }).buffer,
        "kml",
      ),
    /unique filenames/,
  );
  const tooLarge = zipSync(
    { "doc.kml": new Uint8Array(24 * 1024 * 1024 + 1) },
    { level: 1 },
  );
  assert.throws(() => readXml(tooLarge.buffer, "kml"), /24 MB/);
  await assert.rejects(readShapefile(noKml), /exactly one .shp/);
  await assert.rejects(readShapefile(new ArrayBuffer(0)), /ZIP/);
  const data = unzipSync(new Uint8Array(exampleShapefile()));
  await assert.rejects(
    readShapefile(zipSync({ ...data, "other.shp": data["places.shp"] }).buffer),
    /exactly one/,
  );
  await assert.rejects(
    readShapefile(
      zipSync({ ...data, "unrelated.dbf": data["places.dbf"] }).buffer,
    ),
    /share a filename/,
  );
});

test("the example Shapefile contains two WGS 84 points, index and associated UTF-8 records", async () => {
  const example = exampleShapefile();
  const archive = unzipSync(new Uint8Array(example));
  assert.deepEqual(Object.keys(archive).sort(), [
    "places.cpg",
    "places.dbf",
    "places.prj",
    "places.shp",
    "places.shx",
  ]);
  assert.equal(archive["places.shx"].length, 116);
  const nested = Object.fromEntries(
    Object.entries(archive).map(([name, file]) => [
      `folder/${name.toUpperCase()}`,
      file,
    ]),
  );
  nested["__MACOSX/._places.shp"] = new Uint8Array();
  const result = await readShapefile(zipSync(nested).buffer);
  assert.deepEqual(result.warnings, []);
  assert.deepEqual(result.collection.features, [
    {
      type: "Feature",
      geometry: { type: "Point", coordinates: [-122.3933, 37.7955] },
      properties: { name: "Ferry Building" },
    },
    {
      type: "Feature",
      geometry: { type: "Point", coordinates: [-122.4058, 37.8024] },
      properties: { name: "Coit Tower" },
    },
  ]);
});

test("Shapefile conversion respects projection and .cpg and warns about absent files", async () => {
  const archive = unzipSync(new Uint8Array(exampleShapefile()));
  const bare = await readShapefile(
    zipSync({ "places.shp": archive["places.shp"] }).buffer,
  );
  assert.match(bare.warnings.join(" "), /WGS 84/);
  assert.match(bare.warnings.join(" "), /no attributes/);
  const coords = new DataView(archive["places.shp"].buffer);
  coords.setFloat64(112, 1113194.9079327357, true);
  coords.setFloat64(120, 2273030.9269876895, true);
  archive["places.prj"] = strToU8("EPSG:3857");
  archive["places.cpg"] = strToU8("1252");
  archive["places.dbf"][67] = 0xe9;
  const converted = await readShapefile(zipSync(archive).buffer);
  const { geometry, properties } = converted.collection.features[0];
  assert.ok(geometry?.type === "Point");
  assert.ok(Math.abs(geometry.coordinates[0] - 10) < 1e-8);
  assert.ok(Math.abs(geometry.coordinates[1] - 20) < 1e-8);
  assert.equal(properties?.name, "Férry Building");
  archive["places.prj"] = strToU8("unknown");
  await assert.rejects(
    readShapefile(zipSync(archive).buffer),
    /Unrecognized .prj/,
  );
});

test("Shapefile import rejects unequal tables and incomplete rows instead of losing data", async () => {
  const parts = unzipSync(new Uint8Array(exampleShapefile()));
  const shape = new DataView(parts["places.shp"].buffer);
  const table = new DataView(parts["places.dbf"].buffer);
  table.setUint32(4, 1, true);
  await assert.rejects(readShapefile(zipSync(parts).buffer), /record counts/);
  table.setUint32(4, 2, true);
  shape.setUint32(132, 1000);
  await assert.rejects(readShapefile(zipSync(parts).buffer), /incomplete/);
  shape.setUint32(132, 10);
  table.setUint16(10, 0, true);
  await assert.rejects(readShapefile(zipSync(parts).buffer), /.dbf/);
});

test("XML literal text is escaped while CDATA stays readable", () => {
  assert.throws(
    () => readXml(kml.replace("&amp;", "&"), "kml"),
    /Invalid XML text/,
  );
  assert.throws(() => readXml(kml.replace("&amp;", "&#x0;"), "kml"), /control/);
  const data = readXml(
    kml.replace("Pier &amp; jetty", "<![CDATA[Q & A]]>"),
    "kml",
  );
  assert.equal(data.collection.features[0].properties?.name, "Q & A");
  data.collection.features[0].properties = { name: "text ]]> next" };
  assert.deepEqual(
    readXml(writeKml(data.collection), "kml").collection,
    data.collection,
  );
  assert.throws(
    () => readXml("<kml><Placemark><Point/></Placemark></kml>", "kml"),
    /coordinates/,
  );
});

test("UTM WKT projection converts metres from zone 32N and keeps null geometry aligned with its attributes", async () => {
  const source = unzipSync(new Uint8Array(exampleShapefile()));
  const shp = source["places.shp"].slice(0, 140);
  const view = new DataView(shp.buffer);
  view.setUint32(24, 70);
  view.setFloat64(112, 500000, true);
  view.setFloat64(120, 0, true);
  view.setUint32(132, 2);
  view.setUint32(136, 0, true);
  const projection =
    'PROJCS["WGS_1984_UTM_Zone_32N",GEOGCS["GCS_WGS_1984",DATUM["D_WGS_1984",SPHEROID["WGS_1984",6378137,298.257223563]],PRIMEM["Greenwich",0],UNIT["Degree",0.0174532925199433]],PROJECTION["Transverse_Mercator"],PARAMETER["False_Easting",500000],PARAMETER["False_Northing",0],PARAMETER["Central_Meridian",9],PARAMETER["Scale_Factor",0.9996],PARAMETER["Latitude_Of_Origin",0],UNIT["Meter",1]]';
  const result = await readShapefile(
    zipSync({
      "data.shp": shp,
      "data.dbf": source["places.dbf"],
      "data.prj": strToU8(projection),
    }).buffer,
  );
  const [first, second] = result.collection.features;
  assert.ok(first.geometry?.type === "Point");
  assert.ok(Math.abs(first.geometry.coordinates[0] - 9) < 1e-7);
  assert.equal(first.geometry.coordinates[1], 0);
  assert.equal(second.geometry, null);
  assert.equal(second.properties?.name, "Coit Tower");
});

test("Esri polygons use GeoJSON exterior winding and invalid part lengths fail", async () => {
  const bytes = new Uint8Array(236);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, 9994);
  view.setUint32(24, 118);
  view.setUint32(28, 1000, true);
  view.setUint32(32, 5, true);
  view.setUint32(100, 1);
  view.setUint32(104, 64);
  view.setUint32(108, 5, true);
  view.setFloat64(128, 2, true);
  view.setFloat64(136, 2, true);
  view.setUint32(144, 1, true);
  view.setUint32(148, 5, true);
  const points = [
    [0, 0],
    [0, 2],
    [2, 2],
    [2, 0],
    [0, 0],
  ];
  for (const [i, [x, y]] of points.entries()) {
    view.setFloat64(156 + 16 * i, x, true);
    view.setFloat64(164 + 16 * i, y, true);
  }
  const result = await readShapefile(zipSync({ "park.shp": bytes }).buffer);
  const geometry = result.collection.features[0].geometry;
  assert.ok(geometry?.type === "Polygon");
  assert.deepEqual(geometry.coordinates, [points.reverse()]);
  view.setUint32(144, 12, true);
  await assert.rejects(
    readShapefile(zipSync({ "park.shp": bytes }).buffer),
    /invalid shape/,
  );
});

test("MultiPointZ keeps one or many elevations, with or without optional measures", async () => {
  for (const points of [1, 2]) {
    for (const measures of [false, true]) {
      const zBlock = 16 + 8 * points;
      const shp = new Uint8Array(
        148 + 16 * points + zBlock * (measures ? 2 : 1),
      );
      const view = new DataView(shp.buffer);
      view.setUint32(0, 9994);
      view.setUint32(24, shp.length / 2);
      view.setUint32(28, 1000, true);
      view.setUint32(32, 18, true);
      view.setUint32(100, 1);
      view.setUint32(104, (shp.length - 108) / 2);
      view.setUint32(108, 18, true);
      view.setUint32(144, points, true);
      const z = 148 + 16 * points;
      view.setFloat64(z, 271.25, true);
      view.setFloat64(z + 8, 271.25 + points - 1, true);
      const coordinates = Array.from({ length: points }, (_, i) => {
        view.setFloat64(148 + i * 16, 9 + i, true);
        view.setFloat64(156 + i * 16, 20 + i, true);
        view.setFloat64(z + 16 + 8 * i, 271.25 + i, true);
        return [9 + i, 20 + i, 271.25 + i];
      });
      const result = await readShapefile(zipSync({ "sites.shp": shp }).buffer);
      assert.deepEqual(result.collection.features[0].geometry, {
        type: "MultiPoint",
        coordinates,
      });
    }
  }
});
