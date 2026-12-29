// Keep editorial content in server components. Only the active tool's controls
// and the directory's short search strings need to reach the client.
export const groups = {
  convert: "Convert files",
  prepare: "Inspect & edit",
  raster: "Raster tools",
  measure: "Measure & analyze",
  coordinates: "Coordinates & maps",
  surveys: "Plan a survey",
};
export type Group = keyof typeof groups;

type Guide = {
  name: string;
  searchTitle: string;
  description: string;
  group: Group;
  keywords?: string;
  action?: string;
  related: string[];
};

export const catalog = {
  "geotiff-viewer": {
    name: "GeoTIFF viewer",
    searchTitle: "GeoTIFF viewer – Free online raster tool",
    description:
      "View a GeoTIFF on a map and check its coordinates, dimensions and projection.",
    group: "raster",
    keywords: "tif tiff open display map",
    related: [
      "geotiff-metadata-viewer",
      "geotiff-optimizer",
      "geotiff-cropper",
    ],
  },
  "geotiff-optimizer": {
    name: "GeoTIFF optimizer",
    searchTitle: "GeoTIFF optimizer – Free online raster tool",
    description:
      "Make a copy of your GeoTIFF that fits Mapperoni’s upload limits.",
    group: "raster",
    keywords: "tif tiff upload resize shrink mapperoni compatible",
    related: ["geotiff-viewer", "geotiff-compressor", "image-georeferencer"],
  },
  "image-georeferencer": {
    name: "Image georeferencer",
    searchTitle: "Image georeferencer – Free online raster tool",
    description:
      "Line up a scanned map or site plan with a basemap and save it as a GeoTIFF. Start with a PNG or JPEG.",
    group: "raster",
    keywords:
      "tif tiff jpg png jpeg georeference scanned map plan overlay rotate",
    related: ["geotiff-viewer", "geotiff-optimizer", "geotiff-to-png"],
  },
  "geotiff-metadata-viewer": {
    name: "GeoTIFF metadata viewer",
    searchTitle: "GeoTIFF metadata viewer – Free online raster tool",
    description:
      "Check a GeoTIFF’s projection, pixel size, bands and compression without loading the whole image.",
    group: "raster",
    keywords: "tif tiff inspect tags header epsg resolution",
    related: ["geotiff-viewer", "geotiff-reprojector", "geotiff-to-geojson"],
  },
  "geotiff-reprojector": {
    name: "GeoTIFF reprojector",
    searchTitle: "GeoTIFF reprojector – Free online raster tool",
    description:
      "Convert a GeoTIFF to WGS 84, Web Mercator, British National Grid, Irish Transverse Mercator or a WGS 84 UTM zone.",
    group: "raster",
    keywords: "tif tiff reproject crs transform epsg utm",
    related: ["geotiff-metadata-viewer", "geotiff-optimizer", "geotiff-merger"],
  },
  "geotiff-compressor": {
    name: "GeoTIFF compressor",
    searchTitle: "GeoTIFF compressor – Free online raster tool",
    description:
      "Try lossless compression without changing your GeoTIFF’s resolution, coordinates or pixel values.",
    group: "raster",
    keywords: "tif tiff compress reduce size lossless zip",
    related: [
      "geotiff-optimizer",
      "geotiff-metadata-viewer",
      "geotiff-cropper",
    ],
  },
  "geotiff-to-png": {
    name: "GeoTIFF to PNG or JPEG",
    searchTitle: "GeoTIFF to PNG or JPEG – Free online raster tool",
    description:
      "Save a GeoTIFF as a PNG or JPEG for a report, presentation or website.",
    group: "raster",
    keywords: "tif tiff jpg convert image world file prj",
    related: ["image-georeferencer", "geotiff-to-kmz", "geotiff-viewer"],
  },
  "geotiff-cropper": {
    name: "GeoTIFF cropper",
    searchTitle: "GeoTIFF cropper – Free online raster tool",
    description:
      "Cut out part of a GeoTIFF and keep its original resolution and coordinates.",
    group: "raster",
    keywords: "tif tiff clip cut trim rectangle",
    related: ["geotiff-viewer", "geotiff-merger", "geotiff-compressor"],
  },
  "geotiff-to-geojson": {
    name: "GeoTIFF to GeoJSON",
    searchTitle: "GeoTIFF to GeoJSON – Free online raster tool",
    description:
      "Save the area covered by a GeoTIFF as a GeoJSON polygon in WGS 84.",
    group: "raster",
    keywords: "tif tiff bounds polygon convert extent footprint",
    related: ["geojson-viewer", "merge-geojson", "geotiff-metadata-viewer"],
  },
  "geotiff-to-kmz": {
    name: "GeoTIFF to KMZ",
    searchTitle: "GeoTIFF to KMZ – Free online raster tool",
    description:
      "Open a GeoTIFF in Google Earth by converting it to a KMZ file. Transparent areas stay transparent.",
    group: "raster",
    keywords: "tif tiff kml convert google earth overlay",
    related: ["geotiff-viewer", "geotiff-to-png", "geotiff-reprojector"],
  },
  "geotiff-merger": {
    name: "GeoTIFF merger",
    searchTitle: "GeoTIFF merger – Free online raster tool",
    description:
      "Join neighboring or overlapping GeoTIFFs into one image. Gaps between images stay transparent.",
    group: "raster",
    keywords: "tif tiff merge join stitch mosaic combine",
    related: ["geotiff-viewer", "geotiff-cropper", "geotiff-reprojector"],
  },
  "csv-to-geojson": {
    name: "CSV to GeoJSON converter",
    searchTitle: "CSV to GeoJSON Converter – Latitude & Longitude",
    description:
      "Turn a spreadsheet into a map layer. Each row becomes a feature, and fields such as names and IDs stay with it.",
    group: "convert",
    keywords: "excel table tsv lat lon lng x y pins",
    action: "Convert to GeoJSON",
    related: ["geojson-to-csv", "bulk-coordinate-converter", "join-csv-files"],
  },
  "geojson-to-csv": {
    name: "GeoJSON to CSV converter",
    searchTitle: "GeoJSON to CSV Converter for Excel & Sheets",
    description:
      "Open GeoJSON data in Excel or Google Sheets with one row per feature.",
    group: "convert",
    keywords: "attribute table spreadsheet excel properties lat lon",
    action: "Convert to CSV",
    related: ["csv-to-geojson", "geojson-to-wkt", "geojson-property-editor"],
  },
  "csv-to-kml": {
    name: "CSV to KML converter",
    searchTitle: "CSV to KML Converter for Google Earth",
    description:
      "Turn spreadsheet rows into named placemarks you can open in Google Earth.",
    group: "convert",
    keywords:
      "tsv excel google sheets points markers map locations pins latitude longitude",
    action: "Create KML",
    related: ["kml-to-csv", "csv-to-geojson", "bulk-coordinate-converter"],
  },
  "kml-to-csv": {
    name: "KML to CSV converter",
    searchTitle: "KML to CSV Converter – Open KML & KMZ in Excel",
    description:
      "Bring Google Earth placemarks into a spreadsheet with their coordinates and descriptions.",
    group: "convert",
    keywords:
      "excel google sheets zip placemarks latitude longitude points lines polygon table",
    action: "Convert to CSV",
    related: ["csv-to-kml", "kml-to-geojson", "kml-viewer"],
  },
  "bulk-coordinate-converter": {
    name: "Bulk coordinate converter for CSV",
    searchTitle: "Bulk Coordinate Converter – CSV, UTM, DMS & Lat/Lon",
    description:
      "Convert a spreadsheet of locations between decimal degrees, DMS, UTM and Web Mercator. Download the original rows with new coordinate columns.",
    group: "convert",
    keywords:
      "batch latitude longitude easting northing grid excel utm csv epsg 4326 3857 degrees minutes seconds",
    action: "Convert coordinates",
    related: ["coordinate-converter", "csv-to-geojson", "csv-to-kml"],
  },
  "kml-to-geojson": {
    name: "KML to GeoJSON converter",
    searchTitle: "KML to GeoJSON Converter – KML & KMZ Files",
    description:
      "Convert Google Earth KML or KMZ placemarks, paths and boundaries into a GeoJSON file for GIS software.",
    group: "convert",
    keywords: "google earth kmz zip polygons",
    action: "Convert to GeoJSON",
    related: ["geojson-to-kml", "kml-to-csv", "kml-viewer"],
  },
  "geojson-to-kml": {
    name: "GeoJSON to KML converter",
    searchTitle: "GeoJSON to KML Converter for Google Earth",
    description:
      "Create a KML file of placemarks, routes and areas that you can open in Google Earth.",
    group: "convert",
    keywords: "google earth placemarks",
    action: "Convert to KML",
    related: ["kml-viewer", "kml-to-geojson", "geojson-to-gpx"],
  },
  "shapefile-to-geojson": {
    name: "Shapefile to GeoJSON converter",
    searchTitle: "Shapefile to GeoJSON Converter – SHP ZIP to WGS 84",
    description:
      "Convert a zipped Shapefile to GeoJSON with longitude and latitude in WGS 84.",
    group: "convert",
    keywords: "shp prj dbf shx zip esri arcgis qgis",
    action: "Convert Shapefile",
    related: ["geojson-to-shapefile", "geojson-simplifier", "geojson-viewer"],
  },
  "geojson-to-shapefile": {
    name: "GeoJSON to Shapefile converter",
    searchTitle: "GeoJSON to Shapefile Converter – Download SHP ZIP",
    description:
      "Convert a 2D GeoJSON layer to a Shapefile you can open in QGIS or ArcGIS.",
    group: "convert",
    keywords: "export shp dbf shx prj cpg zip arcgis esri qgis dbf dbase",
    action: "Create Shapefile",
    related: [
      "shapefile-to-geojson",
      "geojson-property-editor",
      "geojson-validator",
    ],
  },
  "gpx-to-geojson": {
    name: "GPX to GeoJSON converter",
    searchTitle: "GPX to GeoJSON Converter – GPS Tracks & Waypoints",
    description:
      "Turn GPS tracks, routes and waypoints into GeoJSON features for a map or spatial analysis.",
    group: "convert",
    keywords: "gps walking hiking garmin strava elevation",
    action: "Convert to GeoJSON",
    related: ["geojson-to-gpx", "tcx-to-geojson", "geojson-measurements"],
  },
  "geojson-to-gpx": {
    name: "GeoJSON to GPX converter",
    searchTitle: "GeoJSON to GPX Converter – Tracks & Waypoints",
    description:
      "Save points as waypoints and lines as GPS tracks in a GPX file for navigation apps and handheld devices.",
    group: "convert",
    keywords: "gps garmin hiking trail waypoint",
    action: "Convert to GPX",
    related: ["gpx-to-geojson", "geojson-to-kml", "polyline-encoder-decoder"],
  },
  "tcx-to-geojson": {
    name: "TCX to GeoJSON converter",
    searchTitle: "TCX to GeoJSON Converter for Garmin GPS Tracks",
    description:
      "Turn the GPS track from a Garmin TCX activity into a GeoJSON line.",
    group: "convert",
    keywords: "garmin running cycling strava sports gps",
    action: "Extract tracks",
    related: ["gpx-to-geojson", "geojson-to-gpx", "geojson-measurements"],
  },
  "wkt-to-geojson": {
    name: "WKT to GeoJSON converter",
    searchTitle: "WKT to GeoJSON Converter – Well-Known Text",
    description:
      "Convert Well-Known Text geometries from a spatial database into GeoJSON, one shape or a batch at a time.",
    group: "convert",
    keywords: "ogc postgis geometry mysql sql well known text",
    action: "Convert WKT",
    related: ["geojson-to-wkt", "coordinate-converter", "geojson-validator"],
  },
  "geojson-to-wkt": {
    name: "GeoJSON to WKT converter",
    searchTitle: "GeoJSON to WKT Converter for PostGIS & QGIS",
    description:
      "Get Well-Known Text for each GeoJSON feature to use in spatial SQL, QGIS or PostGIS.",
    group: "convert",
    keywords: "well known text postgis sql geometry",
    action: "Convert to WKT",
    related: ["wkt-to-geojson", "geojson-to-csv", "geojson-viewer"],
  },
  "topojson-to-geojson": {
    name: "TopoJSON to GeoJSON converter",
    searchTitle: "TopoJSON to GeoJSON Converter – Expand Map Layers",
    description:
      "Turn TopoJSON into individual GeoJSON features you can edit or display on a map.",
    group: "convert",
    keywords: "topology arcs d3 atlas topo json",
    action: "Expand topology",
    related: ["geojson-to-topojson", "geojson-simplifier", "geojson-viewer"],
  },
  "geojson-to-topojson": {
    name: "GeoJSON to TopoJSON converter",
    searchTitle: "GeoJSON to TopoJSON Converter for Web Maps",
    description:
      "Save shared boundaries once in a TopoJSON file for a web map or D3 visualization.",
    group: "convert",
    keywords: "d3 topology arcs compress topo json",
    action: "Build topology",
    related: ["topojson-to-geojson", "geojson-precision", "geojson-simplifier"],
  },
  "polyline-encoder-decoder": {
    name: "Polyline encoder & decoder",
    searchTitle: "Polyline Encoder & Decoder – Google & Mapbox Routes",
    description:
      "Decode an encoded Google or Mapbox route to GeoJSON, or encode a LineString with five or six decimal places.",
    group: "convert",
    keywords: "google maps directions google polyline6 mapbox route",
    action: "Convert route",
    related: ["geojson-to-gpx", "distance-calculator", "geojson-viewer"],
  },
  "kml-viewer": {
    name: "KML viewer",
    searchTitle: "Free KML Viewer – Open KML & KMZ Files Online",
    description:
      "Open KML and KMZ files on an interactive map without Google Earth. Search placemarks, inspect paths and polygons, and save a PNG or GeoJSON file.",
    group: "prepare",
    keywords:
      "kmz viewer visualizer preview open google earth my maps keyhole markup language",
    action: "View on map",
    related: ["kml-to-csv", "kml-to-geojson", "geojson-viewer"],
  },
  "geojson-viewer": {
    name: "GeoJSON viewer",
    searchTitle: "Free GeoJSON Viewer – Interactive Map & Table",
    description:
      "Explore points, paths and polygons on an interactive map. Inspect attributes, find a feature and save a map image.",
    group: "prepare",
    keywords:
      "render preview visualizer online map table maplibre gis png image",
    action: "View GeoJSON",
    related: ["geojson-validator", "geojson-to-csv", "geojson-measurements"],
  },
  "geojson-validator": {
    name: "GeoJSON validator & formatter",
    searchTitle: "GeoJSON Validator & Formatter – Check Geometry",
    description:
      "Check JSON syntax, geometry structure, coordinate ranges and polygon rings. Download readable or compact GeoJSON.",
    group: "prepare",
    keywords: "lint prettier minify format check errors syntax rfc7946",
    action: "Validate GeoJSON",
    related: ["geojson-viewer", "geojson-precision", "merge-geojson"],
  },
  "geojson-simplifier": {
    name: "GeoJSON simplifier",
    searchTitle: "GeoJSON Simplifier – Reduce Vertices & File Size",
    description:
      "Reduce vertices in paths and polygons with an adjustable tolerance. Compare vertex counts and file sizes.",
    group: "prepare",
    keywords: "lighten reduce compress minify douglas peucker simplify",
    action: "Simplify shapes",
    related: ["geojson-precision", "geojson-to-topojson", "geojson-validator"],
  },
  "geojson-precision": {
    name: "GeoJSON precision reducer",
    searchTitle: "Reduce GeoJSON Precision – Round Coordinates",
    description:
      "Round longitude and latitude to a chosen number of decimal places and shrink a GeoJSON file while keeping feature properties.",
    group: "prepare",
    keywords: "truncate round decimals minify reduce file size",
    action: "Round coordinates",
    related: [
      "geojson-property-editor",
      "geojson-simplifier",
      "geojson-validator",
    ],
  },
  "merge-geojson": {
    name: "Merge GeoJSON files",
    searchTitle: "Merge GeoJSON Files into One FeatureCollection",
    description:
      "Combine several GeoJSON layers into one FeatureCollection while keeping properties and feature order.",
    group: "prepare",
    keywords: "combine append multiple union layers json",
    action: "Merge files",
    related: ["geojson-viewer", "geojson-property-editor", "geojson-to-csv"],
  },
  "geojson-property-editor": {
    name: "GeoJSON property editor",
    searchTitle: "GeoJSON Property Editor – Remove Fields & IDs",
    description:
      "Remove sensitive fields, feature IDs or all attributes from a layer before sharing a copy.",
    group: "prepare",
    keywords:
      "strip properties column remove delete cleanup privacy attributes",
    action: "Apply field selection",
    related: ["geojson-precision", "geojson-to-csv", "geojson-viewer"],
  },
  "join-csv-files": {
    name: "Join CSV files by column",
    searchTitle: "Join CSV Files by Column – Match Rows by ID",
    description:
      "Match spreadsheet rows by a common key. Connect map features to survey responses or look up names from a second table.",
    group: "prepare",
    keywords: "merge vlookup lookup left join submission_id tab excel",
    action: "Join tables",
    related: ["csv-to-geojson", "geojson-to-csv", "sample-size-calculator"],
  },
  "geojson-measurements": {
    name: "GeoJSON area & length calculator",
    searchTitle: "GeoJSON Area, Perimeter & Length Calculator",
    description:
      "Measure polygon area, perimeter and line length for each feature. Export a table in metric or US customary units.",
    group: "measure",
    keywords:
      "distance acreage hectares perimeter acres square feet kilometers miles",
    action: "Measure features",
    related: ["geojson-bounding-box", "distance-calculator", "geojson-viewer"],
  },
  "geojson-bounding-box": {
    name: "GeoJSON bounding box calculator",
    searchTitle: "GeoJSON Bounding Box Calculator – Get Map Extent",
    description:
      "Get the west, south, east and north limits of a GeoJSON layer and export its rectangular extent.",
    group: "measure",
    keywords: "bbox bounds min max extent center coordinates",
    action: "Calculate bounds",
    related: ["map-tile-calculator", "geojson-measurements", "geojson-viewer"],
  },
  "count-points-in-polygons": {
    name: "Count points in polygons",
    searchTitle: "Count Points in Polygons – GeoJSON Spatial Join",
    description:
      "Count observations in each district or study area and download the polygons with a new count field.",
    group: "measure",
    keywords:
      "spatial join aggregate sum points by area neighborhood district polygon",
    action: "Count points",
    related: ["csv-to-geojson", "geojson-to-csv", "geojson-measurements"],
  },
  "coordinate-converter": {
    name: "GPS coordinate converter",
    searchTitle: "GPS Coordinate Converter – Lat/Lon, DMS & UTM",
    description:
      "Convert latitude and longitude between decimal degrees, DMS, UTM and Web Mercator coordinates in WGS 84.",
    group: "coordinates",
    keywords: "dd degrees minutes seconds epsg 3857 4326 easting northing",
    related: [
      "bulk-coordinate-converter",
      "distance-calculator",
      "geohash-converter",
    ],
  },
  "distance-calculator": {
    name: "Distance between two coordinates",
    searchTitle: "Distance Calculator Between Two GPS Coordinates",
    description:
      "Calculate great-circle distance, compass bearings and the midpoint between two GPS coordinates.",
    group: "coordinates",
    keywords:
      "haversine miles kilometers gps bearing calculator measure latitude longitude",
    related: [
      "coordinate-converter",
      "radius-map-generator",
      "geojson-measurements",
    ],
  },
  "radius-map-generator": {
    name: "GeoJSON circle generator",
    searchTitle: "Radius Map Generator – Draw a GeoJSON Circle",
    description:
      "Draw a circle around a location and download the boundary as a GeoJSON polygon.",
    group: "coordinates",
    keywords: "circle polygon radius buffer kilometers miles ring",
    related: [
      "count-points-in-polygons",
      "distance-calculator",
      "geojson-viewer",
    ],
  },
  "geohash-converter": {
    name: "Geohash encoder & decoder",
    searchTitle: "Geohash Encoder & Decoder – GPS Coordinates",
    description:
      "Encode GPS coordinates as a geohash or decode a geohash to its center, bounds and a GeoJSON cell.",
    group: "coordinates",
    keywords: "geocode base32 latitude longitude geohash precision",
    related: [
      "coordinate-converter",
      "map-tile-calculator",
      "geojson-bounding-box",
    ],
  },
  "map-tile-calculator": {
    name: "XYZ & TMS map tile calculator",
    searchTitle: "Map Tile Calculator – XYZ, TMS & Lat/Lon",
    description:
      "Find a tile from latitude, longitude and zoom, or convert tile numbers into geographic bounds and GeoJSON.",
    group: "coordinates",
    keywords: "slippy web mercator zoom z x y osm mapbox",
    related: [
      "coordinate-converter",
      "map-scale-calculator",
      "geojson-bounding-box",
    ],
  },
  "map-scale-calculator": {
    name: "Map scale calculator",
    searchTitle: "Map Scale Calculator – Scale Ratio & Distance",
    description:
      "Convert between printed map distance, real-world ground distance and scale ratios using metric or imperial units.",
    group: "coordinates",
    keywords: "representative fraction print ratio scale bar cm inch feet km",
    related: [
      "distance-calculator",
      "map-tile-calculator",
      "geojson-measurements",
    ],
  },
  "sample-size-calculator": {
    name: "Survey sample size calculator",
    searchTitle: "Survey Sample Size Calculator – Free Online",
    description:
      "Estimate how many completed responses you need for a target margin of error and confidence level.",
    group: "surveys",
    keywords: "respondents sample population statistics polls",
    related: [
      "margin-of-error-calculator",
      "survey-response-rate-calculator",
      "join-csv-files",
    ],
  },
  "margin-of-error-calculator": {
    name: "Margin of error calculator",
    searchTitle: "Survey Margin of Error & Confidence Interval Calculator",
    description:
      "Estimate a confidence interval for a survey percentage using the number of completed responses and population size.",
    group: "surveys",
    keywords: "confidence level proportion poll survey sample error",
    related: [
      "sample-size-calculator",
      "survey-response-rate-calculator",
      "count-points-in-polygons",
    ],
  },
  "survey-response-rate-calculator": {
    name: "Survey response rate calculator",
    searchTitle: "Survey Response Rate & Invitation Calculator",
    description:
      "Calculate your survey response rate and estimate how many people to invite next time.",
    group: "surveys",
    keywords: "invitations recruitment survey participants completion target",
    related: [
      "sample-size-calculator",
      "margin-of-error-calculator",
      "join-csv-files",
    ],
  },
} satisfies Record<string, Guide>;

export type Slug = keyof typeof catalog;
export const slugs = Object.keys(catalog) as Slug[];

export function isTool(slug: string): slug is Slug {
  return Object.hasOwn(catalog, slug);
}
export function guide(slug: Slug): Guide {
  return catalog[slug];
}
