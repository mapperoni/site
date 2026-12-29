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
  how: string;
  question: string;
  answer: string;
  related: string[];
};

export const catalog = {
  "geotiff-viewer": {
    name: "GeoTIFF viewer",
    searchTitle: "GeoTIFF viewer – Free online raster tool",
    description:
      "Open a GeoTIFF on an interactive map. Adjust opacity and check the image bounds, dimensions and coordinate reference system.",
    group: "raster",
    keywords: "tif tiff open display map",
    how: "Drop a TIFF to fit the map to its extent. Lower the opacity to compare the image with the layer below. The default map uses local outlines.",
    question: "Why is my image missing?",
    answer:
      "A TIFF needs both an embedded location and a known coordinate reference system (CRS). Check the metadata before requesting a georeferenced copy from the supplier.",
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
      "Prepare a GeoTIFF for Mapperoni uploads. Check the changes, then download a compact Web Mercator image.",
    group: "raster",
    keywords: "tif tiff upload resize shrink mapperoni compatible",
    how: "Review the source details and prepare the file. The optimizer resamples into EPSG:3857, converts to 8-bit imagery and uses Deflate. Check the final dimensions and byte count before downloading.",
    question: "Should I keep the original?",
    answer:
      "Yes. This preset creates a display layer. Keep your original for measurements, elevation values and full-resolution analysis.",
    related: ["geotiff-viewer", "geotiff-compressor", "image-georeferencer"],
  },
  "image-georeferencer": {
    name: "Image georeferencer",
    searchTitle: "Image georeferencer – Free online raster tool",
    description:
      "Position a PNG or JPEG on a map. Move, rotate and resize the image, then download a GeoTIFF with transparent margins.",
    group: "raster",
    keywords:
      "tif tiff jpg png jpeg georeference scanned map plan overlay rotate",
    how: "Find a location, zoom to your site and place the image. Lower opacity to match landmarks and adjust the angle and size. Only the image goes into the export.",
    question: "How accurate is manual alignment?",
    answer:
      "Placement is approximate. Use surveyed ground control points in desktop GIS for measurements or to correct distortion in a scan.",
    related: ["geotiff-viewer", "geotiff-optimizer", "geotiff-to-png"],
  },
  "geotiff-metadata-viewer": {
    name: "GeoTIFF metadata viewer",
    searchTitle: "GeoTIFF metadata viewer – Free online raster tool",
    description:
      "Read a TIFF header to check its EPSG code, pixel size, bands, compression, masks and NoData without decoding the full image.",
    group: "raster",
    keywords: "tif tiff inspect tags header epsg resolution",
    how: "Choose a file to inspect the first image directory. Check the source extent and compare it with the geographic bounds where available.",
    question: "What does NoData mean?",
    answer:
      "It marks missing observations. A zero elevation can be valid, so only treat zero as missing when the dataset says so.",
    related: ["geotiff-viewer", "geotiff-reprojector", "geotiff-to-geojson"],
  },
  "geotiff-reprojector": {
    name: "GeoTIFF reprojector",
    searchTitle: "GeoTIFF reprojector – Free online raster tool",
    description:
      "Transform a raster onto a new coordinate grid. Choose WGS 84, Web Mercator, British National Grid, Irish Transverse Mercator or a WGS 84 UTM zone.",
    group: "raster",
    keywords: "tif tiff reproject crs transform epsg utm",
    how: "Choose a destination and sampling method. The tool calculates a new pixel grid and samples the source at each destination pixel.",
    question: "Which sampling method should I choose?",
    answer:
      "Nearest neighbour keeps class codes distinct. Bilinear interpolation blends neighbouring pixels to smooth continuous imagery.",
    related: ["geotiff-metadata-viewer", "geotiff-optimizer", "geotiff-merger"],
  },
  "geotiff-compressor": {
    name: "GeoTIFF compressor",
    searchTitle: "GeoTIFF compressor – Free online raster tool",
    description:
      "Apply lossless Deflate compression to a GeoTIFF and compare file sizes while keeping the original grid and sample values.",
    group: "raster",
    keywords: "tif tiff compress reduce size lossless zip",
    how: "Open a supported raster and compress it. Compare the size of the rewritten TIFF with your source before choosing which copy to keep.",
    question: "Why did the file grow?",
    answer:
      "An already compressed raster may use fewer bytes. To meet an upload limit by changing the imagery, try the GeoTIFF optimizer.",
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
      "Export a display image with optional world and projection files. Keep transparency in PNG or choose a background colour for JPEG.",
    group: "raster",
    keywords: "tif tiff jpg convert image world file prj",
    how: "Select a format and prepare the image. Include companion files to place it in GIS software. Keep the files together with matching names.",
    question: "Will the image keep its location?",
    answer:
      "The image alone loses geographic placement. A world file describes the pixel grid and a projection file identifies the coordinate system.",
    related: ["image-georeferencer", "geotiff-to-kmz", "geotiff-viewer"],
  },
  "geotiff-cropper": {
    name: "GeoTIFF cropper",
    searchTitle: "GeoTIFF cropper – Free online raster tool",
    description:
      "Draw a rectangle on the map to extract part of a GeoTIFF at the original pixel resolution.",
    group: "raster",
    keywords: "tif tiff clip cut trim rectangle",
    how: "Select a region on the preview. The crop follows the source pixel grid and updates the origin to the new upper-left corner.",
    question: "Why is the crop slightly larger?",
    answer:
      "A selection can cut through pixels. The output includes whole pixels and may extend past the rectangle, particularly on a rotated grid.",
    related: ["geotiff-viewer", "geotiff-merger", "geotiff-compressor"],
  },
  "geotiff-to-geojson": {
    name: "GeoTIFF to GeoJSON",
    searchTitle: "GeoTIFF to GeoJSON – Free online raster tool",
    description:
      "Download the outer footprint of a raster as a WGS 84 polygon in longitude and latitude.",
    group: "raster",
    keywords: "tif tiff bounds polygon convert extent footprint",
    how: "Open the raster to read its georeferencing. Points along the edges account for rotation and for edges that curve when transformed to geographic coordinates.",
    question: "Does this trace features?",
    answer:
      "No. The footprint includes transparent and NoData areas. It describes the whole grid, including empty margins.",
    related: ["geojson-viewer", "merge-geojson", "geotiff-metadata-viewer"],
  },
  "geotiff-to-kmz": {
    name: "GeoTIFF to KMZ",
    searchTitle: "GeoTIFF to KMZ – Free online raster tool",
    description:
      "Package a raster as a Google Earth GroundOverlay with a transparent image and its KML placement in one KMZ.",
    group: "raster",
    keywords: "tif tiff kml convert google earth overlay",
    how: "Prepare the overlay and open the KMZ in Google Earth. Check familiar landmarks and adjust opacity there to compare with the imagery below.",
    question: "Do I need to host the image?",
    answer:
      "No. The KML references an image inside the archive. You can share the KMZ as a single file.",
    related: ["geotiff-viewer", "geotiff-to-png", "geotiff-reprojector"],
  },
  "geotiff-merger": {
    name: "GeoTIFF merger",
    searchTitle: "GeoTIFF merger – Free online raster tool",
    description:
      "Combine adjacent or overlapping GeoTIFFs into one mosaic. Review the combined extent and choose which image appears on top.",
    group: "raster",
    keywords: "tif tiff merge join stitch mosaic combine",
    how: "Select multiple files together. Check that their coordinate systems, pixel spacing, alignment and bands match, then choose an overlap order.",
    question: "Can I join rasters with different grids?",
    answer:
      "Align them to a common grid first. Reprojecting to the same CRS alone does not guarantee matching pixel sizes or origins.",
    related: ["geotiff-viewer", "geotiff-cropper", "geotiff-reprojector"],
  },
  "csv-to-geojson": {
    name: "CSV to GeoJSON converter",
    searchTitle: "CSV to GeoJSON Converter – Latitude & Longitude",
    description:
      "Turn spreadsheet rows into map features using latitude and longitude columns or an existing GeoJSON geometry column.",
    group: "convert",
    keywords: "excel table tsv lat lon lng x y pins",
    action: "Convert to GeoJSON",
    how: "Export a sheet as UTF-8 CSV. Check the column names detected from the first row, or select your own. Keep coordinates in decimal degrees. Each remaining column becomes a property, so identifiers such as 0012 keep their leading zeros.",
    question: "Can I convert a Mapperoni export?",
    answer:
      "Yes. Unzip the export and choose a map_layer CSV. Its geometry_geojson column holds the complete shape for each row. You can also convert ordinary spreadsheets with separate longitude and latitude columns.",
    related: ["geojson-to-csv", "bulk-coordinate-converter", "join-csv-files"],
  },
  "geojson-to-csv": {
    name: "GeoJSON to CSV converter",
    searchTitle: "GeoJSON to CSV Converter for Excel & Sheets",
    description:
      "Open map features in Excel or Sheets with one row per feature, separate point coordinates and a column for the full geometry.",
    group: "convert",
    keywords: "attribute table spreadsheet excel properties lat lon",
    action: "Convert to CSV",
    how: "Paste a geometry, Feature or FeatureCollection. The converter combines property names across features and writes nested values as JSON. Point features also get longitude and latitude columns.",
    question: "What happens to lines and polygons?",
    answer:
      "Each shape stays in one geometry_geojson cell. Its longitude and latitude cells stay empty because a single position cannot represent the whole shape. Choose that geometry column when converting back to GeoJSON.",
    related: ["csv-to-geojson", "geojson-to-wkt", "geojson-property-editor"],
  },
  "csv-to-kml": {
    name: "CSV to KML converter",
    searchTitle: "CSV to KML Converter for Google Earth",
    description:
      "Make Google Earth placemarks from a CSV or spreadsheet. Choose coordinates and a label column, then download a KML file.",
    group: "convert",
    keywords:
      "tsv excel google sheets points markers map locations pins latitude longitude",
    action: "Create KML",
    how: "Save the sheet as a UTF-8 CSV. Choose your latitude and longitude columns in decimal degrees, then choose a field such as a site name for the placemark label. Open the KML in Google Earth and check a familiar location.",
    question: "What if I only have street addresses?",
    answer:
      "This converter uses coordinates. It doesn’t send addresses to a geocoding service. Add a latitude and longitude for each row, or choose a column containing complete GeoJSON geometries.",
    related: ["kml-to-csv", "csv-to-geojson", "bulk-coordinate-converter"],
  },
  "kml-to-csv": {
    name: "KML to CSV converter",
    searchTitle: "KML to CSV Converter – Open KML & KMZ in Excel",
    description:
      "Extract placemarks, coordinates and attributes from a Google Earth KML or KMZ file into a spreadsheet-ready CSV.",
    group: "convert",
    keywords:
      "excel google sheets zip placemarks latitude longitude points lines polygon table",
    action: "Convert to CSV",
    how: "Choose a KML or KMZ file or paste KML text. Check the row count and download the CSV. Each feature gets its own row, so multiple locations can share the same name.",
    question: "Where are the coordinates of a line or polygon?",
    answer:
      "The latitude and longitude columns are for single points. The geometry_geojson column stores the full shape for each feature, including every vertex in a line or polygon.",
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
    how: "Choose a CSV with up to 50,000 rows, select the source format and check the columns. For WGS 84 UTM, enter a zone such as 10N or use separate zone and hemisphere columns. N and S stand for hemispheres. The output includes latitude_dd and longitude_dd for mapping.",
    question: "Why are some UTM or Web Mercator columns blank?",
    answer:
      "UTM covers 80° S to 84° N. Standard Web Mercator tiles reach about 85.05° north and south. If a point falls outside a grid, it keeps its decimal and DMS values in the output.",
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
    how: "Open a KML file or its compressed KMZ archive. Check the placemarks and attributes before downloading the result. Use the geometry viewer to spot a misplaced boundary or pin.",
    question: "Will the converter fetch linked files?",
    answer:
      "No. Conversion uses only the document you provide. Network links and external images stay unloaded. A GeoJSON layer describes features and cannot reproduce a Google Earth tour or a 3D scene.",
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
    how: "Use longitude and latitude in WGS 84. Give features a name property to label them in Google Earth, then convert and open the downloaded KML.",
    question: "How are feature attributes saved?",
    answer:
      "KML uses text for extended data. Numbers and structured values may come back as strings if you convert the KML again. Keep the original GeoJSON when the exact data types matter.",
    related: ["kml-viewer", "kml-to-geojson", "geojson-to-gpx"],
  },
  "shapefile-to-geojson": {
    name: "Shapefile to GeoJSON converter",
    searchTitle: "Shapefile to GeoJSON Converter – SHP ZIP to WGS 84",
    description:
      "Read a zipped Esri Shapefile and convert its shapes and attributes to GeoJSON in WGS 84.",
    group: "convert",
    keywords: "shp prj dbf shx zip esri arcgis qgis",
    action: "Convert Shapefile",
    how: "Place a single .shp and its matching .dbf, .prj, .shx and .cpg files in a ZIP. Use the same base name for each part. The projection file helps convert coordinates from a local grid to longitude and latitude.",
    question: "Why does my Shapefile need companion files?",
    answer:
      "The .shp holds shapes, the .dbf contains attributes, the .prj describes coordinates and the .cpg identifies the text encoding. Without a .prj, only supply data you know is already in WGS 84 degrees.",
    related: ["geojson-to-shapefile", "geojson-simplifier", "geojson-viewer"],
  },
  "geojson-to-shapefile": {
    name: "GeoJSON to Shapefile converter",
    searchTitle: "GeoJSON to Shapefile Converter – Download SHP ZIP",
    description:
      "Download an Esri Shapefile ZIP with shapes, a shape index, a UTF-8 attribute table and WGS 84 projection files for QGIS or ArcGIS.",
    group: "convert",
    keywords: "export shp dbf shx prj cpg zip arcgis esri qgis dbf dbase",
    action: "Create Shapefile",
    how: "Choose a 2D GeoJSON layer of points, lines or polygons. Each Shapefile holds one geometry family, so export a separate file for each. Unzip the result and keep the .shp, .shx, .dbf, .prj and .cpg files together.",
    question: "What happens to long property names?",
    answer:
      "Shapefile column names are limited to ten characters. Check the field mapping before downloading. When names change, the ZIP includes a copy of the mapping in fields.txt. If a value is too long to fit in the table, shorten it or remove that field and try again.",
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
    how: "Choose a GPX file from a GPS device or activity app. Recorded points along a track form a line, and individual waypoints become point features. Inspect the result before sharing a route.",
    question: "Does a track reveal where I live?",
    answer:
      "A route may contain your first and last positions, times, and other identifying details. Removing properties alone leaves the shape intact. Review the coordinates before sharing a file.",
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
    how: "Choose GeoJSON with point or line features. Use the name property for readable labels and the third coordinate for elevation in meters. Review the GPX before importing it on your device.",
    question: "Can GPX store a polygon?",
    answer:
      "GPX has no area feature. This tool reports polygons so you can remove them or explicitly turn the outlines into line features before converting. Keep a copy of the GeoJSON for the original attributes.",
    related: ["gpx-to-geojson", "geojson-to-kml", "polyline-encoder-decoder"],
  },
  "tcx-to-geojson": {
    name: "TCX to GeoJSON converter",
    searchTitle: "TCX to GeoJSON Converter for Garmin GPS Tracks",
    description:
      "Extract GPS tracks from Garmin Training Center XML activity files for use in a GIS or map viewer.",
    group: "convert",
    keywords: "garmin running cycling strava sports gps",
    action: "Extract tracks",
    how: "Load the TCX export for an outdoor activity. Convert the recorded track positions to GeoJSON and inspect the line. Only workouts with geographic positions produce a route.",
    question: "What about indoor or treadmill activities?",
    answer:
      "Exercise time and distance alone do not locate a track. If a file has no GPS positions, export an activity recorded with location enabled.",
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
    how: "Paste a geometry such as POINT (-73.9857 40.7484). For a batch, put one complete WKT geometry on each line. The first number is longitude, followed by latitude.",
    question: "Which coordinate system should I use?",
    answer:
      "Supply WGS 84 coordinates in degrees. An SRID of 4326 is accepted. If your coordinates are in a projected grid, transform them to EPSG:4326 in your source database first.",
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
    how: "Enter a GeoJSON object, then copy the WKT or download it as a text file. Each line describes one geometry in longitude, latitude order. The order of features is preserved.",
    question: "Does WKT include my attribute table?",
    answer:
      "WKT describes geometry only. Use the CSV converter to keep IDs and attributes alongside geometry, or retain the original GeoJSON for editing.",
    related: ["wkt-to-geojson", "geojson-to-csv", "geojson-viewer"],
  },
  "topojson-to-geojson": {
    name: "TopoJSON to GeoJSON converter",
    searchTitle: "TopoJSON to GeoJSON Converter – Expand Map Layers",
    description:
      "Expand shared TopoJSON arcs into GeoJSON features that you can inspect and use in other mapping tools.",
    group: "convert",
    keywords: "topology arcs d3 atlas topo json",
    action: "Expand topology",
    how: "Open a Topology with geographic coordinates. The converter expands each named object into features, combines them in one collection and decodes any scale and translation in the topology.",
    question: "Why is the new file larger?",
    answer:
      "TopoJSON can store a shared boundary once. GeoJSON writes the coordinates of that edge into each neighboring polygon, which makes the independent features easier to exchange.",
    related: ["geojson-to-topojson", "geojson-simplifier", "geojson-viewer"],
  },
  "geojson-to-topojson": {
    name: "GeoJSON to TopoJSON converter",
    searchTitle: "GeoJSON to TopoJSON Converter for Web Maps",
    description:
      "Build a topology from a GeoJSON layer and reuse shared boundary arcs for web maps and D3.",
    group: "convert",
    keywords: "d3 topology arcs compress topo json",
    action: "Build topology",
    how: "Load adjoining boundaries as one collection. The converter builds a Topology with a named object called layer. Coordinates stay in the original precision.",
    question: "Does this simplify the boundaries?",
    answer:
      "The conversion shares matching arcs without removing detail. For smaller files, try reducing the number of vertices first. Independent simplification can create small gaps between neighboring polygons.",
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
    how: "Paste a raw encoded string to decode it, or paste a GeoJSON LineString to encode it. Match the route provider’s precision. Use the literal text without JSON wrapping or extra escaping.",
    question: "Why is the line in the wrong place?",
    answer:
      "A string encoded with six decimals and read with five scales the coordinates by ten. Switch the precision and try again. Encoding stores a 2D path with no names, times or elevation.",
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
    how: "Drop a .kml or .kmz file up to 12 MB, or paste KML text and choose View on map. Select a shape to read its attributes. Search the table by name or value and select a row to zoom to that feature.",
    question: "Can I open a KMZ without unzipping it?",
    answer:
      "Yes. A KMZ is a ZIP archive containing KML and sometimes images or other files. The viewer opens the KML in your browser. If there are several KML files, it uses doc.kml at the top level. To view another layer, extract that file and open it separately.",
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
    how: "Open a GeoJSON file or paste a feature. Pan and zoom the map, select a shape to inspect its fields or use the table to find a feature by value. Save a PNG when you need a quick illustration.",
    question: "Is the map private?",
    answer:
      "The default map uses bundled country outlines and sends no map requests. If you switch to Streets or Satellite, Mapbox receives your IP address and requests for the area in view. Your file stays in your browser. Return to Default to save a PNG.",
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
    how: "Paste a geometry, Feature or FeatureCollection. An error identifies the part to fix. Run the check again after editing. Choose compact output to remove whitespace or indented output for easier review.",
    question: "Does this prove a shape is topologically valid?",
    answer:
      "The checks cover structure, valid longitude and latitude ranges, minimum vertex counts and closed rings. They do not detect every self-intersection, overlapping hole or reversed coordinate pair.",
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
    how: "Start with a small tolerance in degrees. Compare the new point count and inspect the edges on the map. Raise the tolerance for a smaller file, or lower it to preserve more detail.",
    question: "Will adjacent areas still fit exactly?",
    answer:
      "Each feature is simplified independently with the Douglas–Peucker algorithm. Adjacent polygons may develop gaps or overlaps. Keep the original layer for measurements or shared administrative borders.",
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
    how: "Select the decimal places to retain, then compare the new size to the input. Six decimal places represent about 11 cm of latitude. The output omits bounding boxes and extra geometry metadata that could be out of date after rounding.",
    question: "Is rounding enough to anonymize location data?",
    answer:
      "No. Nearby features, property values and the shape of a route may still identify a person. Inspect the result and remove sensitive attributes separately before publishing.",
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
    how: "Choose two or more files together or paste one GeoJSON object in each box. Features are appended in the order shown, with the properties and IDs from each source.",
    question: "Are overlapping polygons dissolved?",
    answer:
      "No. Merging appends features. Overlaps, repeated shapes and duplicate IDs stay in the output so you can decide how to treat them.",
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
    how: "Load a layer and select the fields to keep. Clear the selection for a geometry-only copy. The tool builds a clean collection using only the selected properties, geometries and optional feature IDs.",
    question: "Can field removal guarantee anonymity?",
    answer:
      "No. A coordinate or a route can identify someone on its own. Selected fields also keep their nested values. Inspect the new file carefully before sharing it.",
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
    how: "Load the table to keep first, followed by a lookup table with one row per key. Select a column in each. To link a Mapperoni export, use a map layer first and form_responses.csv second, matching on submission_id.",
    question: "What happens to unmatched rows?",
    answer:
      "A left join keeps every row of the first table. Missing matches get empty cells. Repeated lookup keys are reported so you can fix ambiguity before joining. Leading zeros in identifiers matter.",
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
    how: "Add a collection of routes or boundaries. Split polygons that cross the date line at 180° first. Choose units and check the totals before downloading the per-feature CSV. Polygon holes subtract from area and their edges contribute to perimeter.",
    question: "How are distances measured?",
    answer:
      "Distances follow great-circle segments on a sphere. The calculation ignores elevation and adds areas independently, so overlapping polygons count twice. Use a local survey projection for precision work.",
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
    how: "Paste or choose GeoJSON to see the bounding box over the original features. Switch the source layer off to inspect the extent alone. Copy the coordinates in west, south, east, north order or download the box as GeoJSON.",
    question: "How does it handle the date line?",
    answer:
      "The calculation uses minimum and maximum longitude. A layer on both sides of the date line may have a nearly global box. Single points and perfectly horizontal or vertical extents have no area.",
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
    how: "Supply two GeoJSON layers, points first and polygons second. Split polygons at 180° if they cross the date line. The new count field lets you color the resulting polygons by the number of observations.",
    question: "How are points on the boundary treated?",
    answer:
      "Choose whether edges count. When edges count, a point on a shared edge can belong to both districts. Overlaps count a point in each matching area. Points inside polygon holes do not count.",
    related: ["csv-to-geojson", "geojson-to-csv", "geojson-measurements"],
  },
  "coordinate-converter": {
    name: "GPS coordinate converter",
    searchTitle: "GPS Coordinate Converter – Lat/Lon, DMS & UTM",
    description:
      "Convert latitude and longitude between decimal degrees, DMS, UTM and Web Mercator coordinates in WGS 84.",
    group: "coordinates",
    keywords: "dd degrees minutes seconds epsg 3857 4326 easting northing",
    how: "Choose the format you have and enter one location. For UTM, supply the zone and hemisphere. Copy the result in the format required by your GPS device, spreadsheet or GIS.",
    question: "Why is a coordinate format unavailable near the poles?",
    answer:
      "UTM covers 80° south to 84° north. Web Mercator web tiles reach roughly 85.0511° in either direction. Outside those limits use geographic coordinates.",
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
    how: "Enter latitude and longitude in decimal degrees for the two locations. Use a negative sign for west and south. The initial bearing tells you which direction to start along the shortest great-circle path.",
    question: "Why does a driving route look longer?",
    answer:
      "The calculation measures distance over a spherical Earth. Roads, terrain and turns are outside the calculation. Use a routing service for travel times and directions.",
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
      "Create a radius around a GPS position and download a polygon for a study area or distance buffer.",
    group: "coordinates",
    keywords: "circle polygon radius buffer kilometers miles ring",
    how: "Enter the center, choose a radius and unit, and set the number of segments. More segments make a smoother boundary and increase the file size. Save the polygon for use as a reference layer.",
    question: "What happens at the international date line?",
    answer:
      "A circle crossing 180° longitude is split into a MultiPolygon. Circles that reach a pole are outside the supported range. The boundary represents equal spherical distance from the center.",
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
    how: "Enter a location and choose the number of characters to set cell precision. To reverse the process, enter an existing geohash and copy the center or download the cell boundary.",
    question: "Why does decoding change the coordinates?",
    answer:
      "A geohash identifies a rectangular cell. Decoding returns its center. Longer hashes narrow the range of locations inside the cell, and the width in meters depends on latitude.",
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
    how: "Choose a zoom level and provide either a location or a tile address. Copy the tile coordinates or download the footprint to check which area is covered.",
    question: "How do XYZ and TMS differ?",
    answer:
      "For the same Web Mercator grid, XYZ counts rows from the north and TMS counts from the south. At zoom z, subtract the row from 2 to the power of z minus one to switch conventions.",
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
    how: "Choose which quantity to find. Enter the other two values and their units. For example, at a scale of 1 to 25,000, four centimeters on paper represent one kilometer on the ground.",
    question: "Why does my printed scale differ?",
    answer:
      "Printing with fit to page can resize a map. Measure a known scale bar on the actual paper, then use the ground distance it represents to calculate the effective ratio.",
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
    how: "Choose a confidence level and the largest margin of error you can accept. Use 50% for the expected proportion when you have no prior estimate. Enter a known population to apply a finite population correction.",
    question: "Does this work for an open community survey?",
    answer:
      "The formula assumes simple random sampling. A link that anyone can answer attracts a self-selected group. Use this result as a planning benchmark and describe how you recruited participants.",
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
    how: "Enter the number of respondents who answered the question and their observed percentage. Select a confidence level. If the sample was drawn without replacement from a known population, include that size.",
    question: "Should I count each map pin as a response?",
    answer:
      "Use the number of independently sampled people for an estimate about people. One person can place several pins. A margin of error does not account for nonresponse, selection bias or clustered observations.",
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
      "Calculate a completion rate for invited participants and plan how many invitations a future survey needs.",
    group: "surveys",
    keywords: "invitations recruitment survey participants completion target",
    how: "Use eligible invitations as the denominator and completed responses as the numerator. Enter a target number of completed surveys to plan the outreach needed at the observed rate.",
    question: "Can I use page views as invitations?",
    answer:
      "Repeat visits and shared links can inflate a page-view count. Use unique eligible invitations for a closed survey. For an open survey, report what you measured, such as completions per survey start.",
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
