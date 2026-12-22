import type { Feature, LineString, Point, Polygon } from "geojson";
import { exampleShapefile, writeKml } from "./formats.ts";
import type { FileSlug } from "./workspace.ts";

const point: Point = { type: "Point", coordinates: [-122.48327, 37.77084] };
const path: LineString = {
  type: "LineString",
  coordinates: [
    [-122.489234, 37.769212],
    [-122.487926, 37.769881],
    [-122.486662, 37.770546],
    [-122.485323, 37.771089],
    [-122.484307, 37.771402],
    [-122.482943, 37.771345],
    [-122.481763, 37.771133],
    [-122.48024, 37.770852],
  ],
};
const polygon: Polygon = {
  type: "Polygon",
  coordinates: [
    [
      [-122.488, 37.769],
      [-122.482, 37.769],
      [-122.48, 37.773],
      [-122.487, 37.774],
      [-122.488, 37.769],
    ],
  ],
};
const shapes: Feature[] = [
  {
    type: "Feature",
    properties: { name: "Picnic table", condition: "Good", year: 2025 },
    geometry: point,
  },
  {
    type: "Feature",
    properties: { name: "Footpath", condition: "Repair", year: 2023 },
    geometry: path,
  },
  {
    type: "Feature",
    properties: { name: "Meadow", condition: "Good", year: 2024 },
    geometry: polygon,
  },
];
function layer(features: unknown[]) {
  return JSON.stringify({ type: "FeatureCollection", features }, null, 2);
}

export function samples(slug: FileSlug) {
  const positions =
    "submission_id,latitude,longitude,place\n001,37.77084,-122.48327,Picnic table\n002,37.7725,-122.48564,Fountain\n003,37.7681,-122.47954,Bus stop";
  switch (slug) {
    case "csv-to-geojson":
    case "csv-to-kml":
      return [positions];
    case "bulk-coordinate-converter":
      return [
        "site,latitude,longitude\n001,37.77084,-122.48327\n002,-33.8568,151.2153\n003,46.057,14.505",
      ];
    case "geojson-to-shapefile":
      return [
        layer([
          {
            ...shapes[0],
            properties: { name: "Picnic table", inspection_year: 2025 },
          },
          {
            type: "Feature",
            geometry: { type: "Point", coordinates: [-122.48564, 37.7725] },
            properties: { name: "Fountain", inspection_year: 2024 },
          },
        ]),
      ];
    case "join-csv-files":
      return [
        positions,
        'submission_id,priority,comment\n002,Medium,Add shade\n001,High,"New benches, please"',
      ];
    case "count-points-in-polygons":
      return [
        layer([
          shapes[0],
          {
            ...shapes[0],
            geometry: { type: "Point", coordinates: [-122.47954, 37.7681] },
            properties: { name: "Bus stop" },
          },
        ]),
        layer([shapes[2]]),
      ];
    case "merge-geojson":
      return [layer([shapes[0]]), layer(shapes.slice(1))];
    case "polyline-encoder-decoder":
      return ["wcpeF~zpjVfEo}@g^wj@"];
    case "topojson-to-geojson":
      return [
        JSON.stringify(
          {
            type: "Topology",
            arcs: [path.coordinates],
            objects: {
              trail: {
                type: "LineString",
                properties: { name: "Trail" },
                arcs: [0],
              },
            },
          },
          null,
          2,
        ),
      ];
    case "geojson-simplifier":
      return [layer([shapes[1]])];
    case "geojson-to-gpx":
      return [layer(shapes.slice(0, 2))];
    case "wkt-to-geojson":
      return [
        "POINT (-122.48327 37.77084)\nLINESTRING (-122.489 37.769, -122.482 37.771)",
      ];
    case "kml-viewer":
      return [writeKml({ type: "FeatureCollection", features: shapes })];
    case "kml-to-geojson":
    case "kml-to-csv":
      return [
        `<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <Placemark><name>Picnic table</name>
      <Point><coordinates>-122.48327,37.77084</coordinates></Point>
    </Placemark>
    <Placemark><name>Meadow</name>
      <Polygon><outerBoundaryIs><LinearRing>
        <coordinates>-122.488,37.769 -122.482,37.769 -122.48,37.773 -122.487,37.774 -122.488,37.769</coordinates>
      </LinearRing></outerBoundaryIs></Polygon>
    </Placemark>
  </Document>
</kml>`,
      ];
    case "gpx-to-geojson":
      return [
        `<gpx version="1.1" creator="Mapperoni" xmlns="http://www.topografix.com/GPX/1/1">
  <wpt lat="37.77084" lon="-122.48327"><name>Water stop</name></wpt>
  <trk><name>Park trail</name><trkseg>
    <trkpt lat="37.769" lon="-122.489"><ele>44</ele></trkpt>
    <trkpt lat="37.771" lon="-122.482"><ele>48</ele></trkpt>
  </trkseg></trk>
</gpx>`,
      ];
    case "tcx-to-geojson":
      return [
        `<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2">
  <Activities><Activity Sport="Running">
    <Id>2026-02-01T10:00:00Z</Id><Lap StartTime="2026-02-01T10:00:00Z"><Track>
    <Trackpoint><Time>2026-02-01T10:00:00Z</Time>
      <Position><LatitudeDegrees>37.769</LatitudeDegrees><LongitudeDegrees>-122.489</LongitudeDegrees></Position></Trackpoint>
    <Trackpoint><Time>2026-02-01T10:05:00Z</Time>
      <Position><LatitudeDegrees>37.771</LatitudeDegrees><LongitudeDegrees>-122.482</LongitudeDegrees></Position></Trackpoint>
    </Track></Lap>
  </Activity></Activities>
</TrainingCenterDatabase>`,
      ];
    case "shapefile-to-geojson":
      return [exampleShapefile()];
    default:
      return [layer(shapes)];
  }
}
