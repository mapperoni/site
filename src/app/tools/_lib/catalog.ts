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
      "View a GeoTIFF on a map and check its coordinates, dimensions and projection.",
    group: "raster",
    keywords: "tif tiff open display map",
    how: "Open a TIFF to see where it sits on the map. Choose “Fit all” to get back to the full image after zooming in.",
    question: "Why can I see the image but no map?",
    answer:
      "Check Source details. The viewer needs to know which coordinate system the file uses and where its pixels belong. If either is missing, ask for a georeferenced copy or align a PNG or JPEG yourself with the image georeferencer.",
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
    how: "Open your file and review the proposed changes. Choose “Optimize GeoTIFF” to see the final dimensions and file size before you download it.",
    question: "Can I use the new file for analysis?",
    answer:
      "Keep the original for analysis. The optimizer turns the data into an 8-bit image for display. If your pixels contain elevations, for example, you can’t read the original heights back from that image.",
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
    how: "Find the area on the map, zoom in and choose “Place image here”. Lower the opacity so you can see the map underneath. Drag the image to move it or pull a corner to resize it. When it lines up, choose “Download GeoTIFF”.",
    question: "What if only part of the image lines up?",
    answer:
      "A scan can stretch or warp. Moving, rotating and resizing the whole image won’t fix that. If you need precise measurements, use a GIS with surveyed control points.",
    related: ["geotiff-viewer", "geotiff-optimizer", "geotiff-to-png"],
  },
  "geotiff-metadata-viewer": {
    name: "GeoTIFF metadata viewer",
    searchTitle: "GeoTIFF metadata viewer – Free online raster tool",
    description:
      "Check a GeoTIFF’s projection, pixel size, bands and compression without loading the whole image.",
    group: "raster",
    keywords: "tif tiff inspect tags header epsg resolution",
    how: "Open a file to read its header. Source bounds use the file’s own coordinates. WGS 84 bounds show the same area in longitude and latitude when the viewer can convert them.",
    question: "What does NoData mean?",
    answer:
      "It marks missing observations. A zero elevation can be valid, so only treat zero as missing when the dataset says so.",
    related: ["geotiff-viewer", "geotiff-reprojector", "geotiff-to-geojson"],
  },
  "geotiff-reprojector": {
    name: "GeoTIFF reprojector",
    searchTitle: "GeoTIFF reprojector – Free online raster tool",
    description:
      "Convert a GeoTIFF to WGS 84, Web Mercator, British National Grid, Irish Transverse Mercator or a WGS 84 UTM zone.",
    group: "raster",
    keywords: "tif tiff reproject crs transform epsg utm",
    how: "Choose the coordinate system you want under Target CRS. If another layer needs to line up with this one, look up its EPSG code and select the same code here.",
    question: "Which sampling method should I choose?",
    answer:
      "Use nearest neighbor for categories such as land use. Blending the codes for forest and water could give you a different category altogether. Bilinear works well for photos because it blends neighboring colors.",
    related: ["geotiff-metadata-viewer", "geotiff-optimizer", "geotiff-merger"],
  },
  "geotiff-compressor": {
    name: "GeoTIFF compressor",
    searchTitle: "GeoTIFF compressor – Free online raster tool",
    description:
      "Try lossless compression without changing your GeoTIFF’s resolution, coordinates or pixel values.",
    group: "raster",
    keywords: "tif tiff compress reduce size lossless zip",
    how: "Choose “Compress GeoTIFF” to compare the original and compressed sizes. If the new file is larger, you can just keep the original.",
    question: "Why did the file grow?",
    answer:
      "Your file may already use a more efficient compression method. If you have a strict upload limit and can accept a lower resolution, try the GeoTIFF optimizer.",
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
    how: "Choose a format and click “Create image”. If you plan to open the image in a GIS, include the world and projection files. Unzip the download and keep all three files together.",
    question: "Will the image keep its location?",
    answer:
      "The image alone has no map coordinates. The world file tells your GIS where the pixels go and the projection file tells it how to read those coordinates.",
    related: ["image-georeferencer", "geotiff-to-kmz", "geotiff-viewer"],
  },
  "geotiff-cropper": {
    name: "GeoTIFF cropper",
    searchTitle: "GeoTIFF cropper – Free online raster tool",
    description:
      "Cut out part of a GeoTIFF and keep its original resolution and coordinates.",
    group: "raster",
    keywords: "tif tiff clip cut trim rectangle",
    how: "Drag across the map to draw a rectangle. To move the map first, choose “Pan map”, then “Draw crop” when you’re ready to select the area.",
    question: "Why is the crop slightly larger?",
    answer:
      "A selection can cut through pixels. The output includes whole pixels and may extend past the rectangle, particularly on a rotated grid.",
    related: ["geotiff-viewer", "geotiff-merger", "geotiff-compressor"],
  },
  "geotiff-to-geojson": {
    name: "GeoTIFF to GeoJSON",
    searchTitle: "GeoTIFF to GeoJSON – Free online raster tool",
    description:
      "Save the area covered by a GeoTIFF as a GeoJSON polygon in WGS 84.",
    group: "raster",
    keywords: "tif tiff bounds polygon convert extent footprint",
    how: "Open the GeoTIFF and choose “Create GeoJSON”. The tool follows the edges of the image, including any rotation, and converts them to longitude and latitude.",
    question: "Will this trace buildings or roads?",
    answer:
      "No. The polygon follows the outside of the image. It includes transparent margins and pixels marked as NoData.",
    related: ["geojson-viewer", "merge-geojson", "geotiff-metadata-viewer"],
  },
  "geotiff-to-kmz": {
    name: "GeoTIFF to KMZ",
    searchTitle: "GeoTIFF to KMZ – Free online raster tool",
    description:
      "Open a GeoTIFF in Google Earth by converting it to a KMZ file. Transparent areas stay transparent.",
    group: "raster",
    keywords: "tif tiff kml convert google earth overlay",
    how: "Choose “Create KMZ”, download the file and open it in Google Earth. Adjust the overlay’s opacity there to compare the two images.",
    question: "What do I need to send someone?",
    answer:
      "Just the KMZ. It contains both the image and the KML file that tells Google Earth where to put it.",
    related: ["geotiff-viewer", "geotiff-to-png", "geotiff-reprojector"],
  },
  "geotiff-merger": {
    name: "GeoTIFF merger",
    searchTitle: "GeoTIFF merger – Free online raster tool",
    description:
      "Join neighboring or overlapping GeoTIFFs into one image. Gaps between images stay transparent.",
    group: "raster",
    keywords: "tif tiff merge join stitch mosaic combine",
    how: "Select all the files at once. Choose whether the first or last file takes priority where the images overlap, then check the preview before merging.",
    question: "Why won’t images with the same EPSG code merge?",
    answer:
      "The pixel grids also need to line up. Check the pixel sizes and origins in your GIS, then align the images to the same grid. The bands and data types need to match too.",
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
    how: "Save your spreadsheet as a UTF-8 CSV. Check that the tool picked the right latitude and longitude columns. Use decimal degrees. If a column already contains GeoJSON shapes, select that column instead.",
    question: "Can I convert a Mapperoni export?",
    answer:
      "Yes. Unzip the export and choose a map_layer CSV. Its geometry_geojson column holds the complete shape for each row. You can also convert ordinary spreadsheets with separate longitude and latitude columns.",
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
    how: "Open a GeoJSON file or paste its contents. Each feature becomes a row and each property gets a column. If a property contains a list or another object, you’ll see JSON in that cell.",
    question: "What happens to lines and polygons?",
    answer:
      "Each shape stays in one geometry_geojson cell. Its longitude and latitude cells stay empty because a single position cannot represent the whole shape. Choose that geometry column when converting back to GeoJSON.",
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
    how: "Save your spreadsheet as a UTF-8 CSV. Select the latitude and longitude columns, then choose the column you want to use for placemark names.",
    question: "What if I only have street addresses?",
    answer:
      "This converter uses coordinates. It doesn’t send addresses to a geocoding service. Add a latitude and longitude for each row, or choose a column containing complete GeoJSON geometries.",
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
    how: "Open a KML or KMZ file, or paste KML text. Each placemark gets its own row in the CSV, even if several have the same name.",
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
    how: "Open a CSV with up to 50,000 rows. Choose the format your coordinates are in and match the columns. For UTM, use a zone like 10N or separate columns for the zone number and hemisphere.",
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
    how: "Open the KML or KMZ and compare the feature count with the number of placemarks you expected. You can open the result in the GeoJSON viewer before downloading it.",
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
    how: "Use WGS 84 coordinates in longitude, latitude order. Download the KML and open it in Google Earth to see the points, paths and areas.",
    question: "How are feature attributes saved?",
    answer:
      "KML uses text for extended data. Numbers and structured values may come back as strings if you convert the KML again. Keep the original GeoJSON when the exact data types matter.",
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
    how: "Zip the .shp file with its companion files. Keep the original names together in one folder, for example roads.shp, roads.dbf and roads.prj. Include the .shx and .cpg files if you have them.",
    question: "Why does my Shapefile need companion files?",
    answer:
      "The .shp holds shapes, the .dbf contains attributes, the .prj describes coordinates and the .cpg identifies the text encoding. Without a .prj, only supply data you know is already in WGS 84 degrees.",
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
    how: "Use a layer with just points, just lines or just polygons. If yours contains several types, export each type separately. Keep all the files in the ZIP together when you unzip it.",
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
    how: "Open the GPX file from your GPS device or activity app. The converter joins recorded track points into lines and keeps individual waypoints as separate points.",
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
    how: "Use points for waypoints and lines for tracks. Put labels in the name property. If you include elevation, it goes after longitude and latitude, in meters.",
    question: "Can GPX store a polygon?",
    answer:
      "GPX has no area feature. This tool reports polygons so you can remove them or explicitly turn the outlines into line features before converting. Keep a copy of the GeoJSON for the original attributes.",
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
    how: "Open a TCX file from an activity recorded with GPS. The converter uses the recorded positions to draw the route.",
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
    how: "Paste one complete WKT shape per line. After converting, choose “Open in GeoJSON viewer” to see where the shapes land.",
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
    how: "Open or paste GeoJSON. The result gives you one line of WKT per geometry in the same order as the original features. Copy the text straight into your query or download it.",
    question: "Does WKT include my attribute table?",
    answer:
      "WKT describes geometry only. Use the CSV converter to keep IDs and attributes alongside geometry, or retain the original GeoJSON for editing.",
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
    how: "Open a TopoJSON file that uses longitude and latitude. The converter applies the file’s scale and offset and puts all the named objects into one GeoJSON collection.",
    question: "Why is the new file larger?",
    answer:
      "TopoJSON can store a shared boundary once. GeoJSON writes the coordinates of that edge into each neighboring polygon, which makes the independent features easier to exchange.",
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
    how: "Put neighboring polygons in the same GeoJSON collection so the converter can find shared edges. In the TopoJSON file, look for an object called layer.",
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
    how: "Drop a KML or KMZ file here or paste KML text. Choose “View on map”, then select a shape to see its details. To find a placemark by name, search the table.",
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
    how: "Open a file or paste GeoJSON. Click a shape to see its properties, or select a row in the table to zoom to that feature. Choose “Save PNG” to download the current view.",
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
    how: "Paste your GeoJSON and run the check. If there’s an error, edit the part it points to and try again. Choose indented output to read the file or compact output to save space.",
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
    how: "Select the fields you want to share. To keep just the shapes, clear all the fields and leave out feature IDs too.",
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
    how: "Start with the table whose rows you want to keep. In the second table, each ID should appear only once. For a Mapperoni export, load the map layer first and form_responses.csv second. Select submission_id in both.",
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
    question: "Why is the driving distance longer?",
    answer:
      "This measures the shortest path over a spherical Earth. A driving route follows roads and has to go around obstacles. Use a route planner for driving directions or travel times.",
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
      "XYZ counts rows from the top of the map and TMS counts from the bottom. To convert in either direction, subtract the row number from the highest row number at that zoom level (2ᶻ − 1).",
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
      "Calculate your survey response rate and estimate how many people to invite next time.",
    group: "surveys",
    keywords: "invitations recruitment survey participants completion target",
    how: "Enter how many eligible people you invited and how many finished the survey. Add a target to estimate how many invitations you’ll need next time.",
    question: "Can I use page views as invitations?",
    answer:
      "One person can visit the page several times. Count each person you invited once. If anyone could take the survey, you can report the percentage of people who started it and went on to finish.",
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
