import type { Slug } from "./catalog.ts";

// Server-rendered walkthroughs. File examples use the same data as the
// “Use example” button so readers can check each result without a file.
export const examples = {
  "geotiff-viewer": {
    title: "Checking the fit",
    text: "Lower the opacity until you can see through the image. If you have Satellite available, look for a road or shoreline that runs across both layers. Check the edges as well as the center.",
  },
  "geotiff-optimizer": {
    title: "Why a small file can still be too large",
    text: "A 6,000 × 3,000 image can take up less than 10 MB on disk and still have too many pixels for Mapperoni. The optimizer checks both limits and reduces the dimensions if needed.",
  },
  "image-georeferencer": {
    title: "How to get a closer fit",
    text: "Find two landmarks that are far apart and visible on both maps. Line up the first, then adjust the size and rotation until the second lines up too. Small errors are easier to spot over a longer distance.",
  },
  "geotiff-metadata-viewer": {
    title: "What does pixel size tell me?",
    text: "If a pixel is 5 meters wide, 1,000 columns span 5 kilometers on that grid. If the units are degrees, the ground distance across a pixel also depends on latitude.",
  },
  "geotiff-reprojector": {
    title: "Which UTM zone do I need?",
    text: "Use the zone that covers your site. For example, San Francisco is in zone 10 in the Northern Hemisphere. Look for WGS 84 / UTM zone 10N (EPSG:32610).",
  },
  "geotiff-compressor": {
    title: "What compresses well?",
    text: "A land use map often has thousands of neighboring pixels with the same value. Those runs of identical values compress well. In an aerial photo, even a clear sky can vary from pixel to pixel.",
  },
  "geotiff-to-png": {
    title: "PNG or JPEG?",
    text: "Choose PNG if you want the map underneath to show through gaps in the image. JPEG fills those gaps with a solid color. Pick the background color of the page where you’ll use it.",
  },
  "geotiff-cropper": {
    title: "Does zooming change the resolution?",
    text: "Zoom in as far as you like to get the edges right. The crop uses pixels from your original GeoTIFF, so the zoom level has no effect on the detail in the download.",
  },
  "geotiff-to-geojson": {
    title: "Mapping the coverage of several files",
    text: "Create a footprint for each GeoTIFF, then combine them with Merge GeoJSON. Open the result in the GeoJSON viewer to spot gaps and overlaps without loading the images.",
  },
  "geotiff-to-kmz": {
    title: "Checking the overlay in Google Earth",
    text: "Open the example KMZ and zoom in on the center of the rings. The cross should fall near the Ferry Building on San Francisco’s waterfront.",
  },
  "geotiff-merger": {
    title: "Which file goes on top?",
    text: "Try the example and switch the overlap priority. Watch the strip where the two colors meet. That’s the only part of the image that changes.",
  },
  "csv-to-geojson": {
    title: "Taking a CSV into QGIS",
    text: "If you need a Shapefile, choose “Convert to Shapefile” in the result and click “Open”. Download the ZIP and keep its files together so QGIS can read both the points and their attributes.",
  },
  "geojson-to-csv": {
    title: "Keeping shapes when you sort",
    text: "In the example, only Picnic table has separate latitude and longitude values. Keep the geometry_geojson column with the rest of each row when sorting, or you could attach a shape to the wrong record.",
  },
  "csv-to-kml": {
    title: "Choosing labels for your pins",
    text: "In the example, select place to see names like “Fountain” in Google Earth. Select submission_id if you’d rather look up each pin by its survey ID.",
  },
  "kml-to-csv": {
    title: "Why are there only two rows?",
    text: "The example has a point and a meadow boundary. The boundary has five coordinates, but they all describe one shape, so they share a row.",
  },
  "bulk-coordinate-converter": {
    title: "Keep the zone with the coordinates",
    text: "The example includes sites in zones 10N and 56S. An easting and northing alone could describe a location in either zone. Keep utm_zone and utm_hemisphere when you copy the results.",
  },
  "kml-to-geojson": {
    title: "Checking for missing placemarks",
    text: "Choose “Open in GeoJSON viewer” and search for a placemark you know by name. If a whole group is missing, check whether your KML links to another file.",
  },
  "geojson-to-kml": {
    title: "Naming features in Google Earth",
    text: "The example uses the name property for Picnic table, Footpath and Meadow. If your labels are in a column called title, rename it to name before converting.",
  },
  "shapefile-to-geojson": {
    title: "Getting a Shapefile into a spreadsheet",
    text: "Choose “Convert to CSV” in the result and click “Open”. In the sample spreadsheet, the first row gives the name and coordinates of the Ferry Building.",
  },
  "geojson-to-shapefile": {
    title: "Where did my column go?",
    text: "In the example, inspection_year becomes inspection. If you can’t find a column by its original name, open fields.txt in the ZIP to look up the shorter name.",
  },
  "gpx-to-geojson": {
    title: "Opening a GPS track in Google Earth",
    text: "Choose “Convert to KML” in the result and click “Open”. In the example, Google Earth shows Water stop as a pin and Park trail as a line.",
  },
  "geojson-to-gpx": {
    title: "What will my GPS show?",
    text: "In the example, Picnic table is a waypoint you can navigate to. Footpath is a track made up of eight positions that trace the route.",
  },
  "tcx-to-geojson": {
    title: "Saving a workout as GPX",
    text: "Choose “Convert to GPX” in the result and click “Open”. Keep the original TCX if you also need the workout times or sensor readings.",
  },
  "wkt-to-geojson": {
    title: "Checking coordinate order",
    text: "If the shape appears on the wrong continent, check the order of the numbers. POINT (-73.9857 40.7484) is in New York. Swapping the numbers puts it in Antarctica.",
  },
  "geojson-to-wkt": {
    title: "Reading a WKT point",
    text: "The first line in the example is POINT (-122.48327 37.77084). The negative longitude puts it west of Greenwich. The positive latitude puts it north of the equator.",
  },
  "topojson-to-geojson": {
    title: "Opening TopoJSON in Google Earth",
    text: "Choose “Convert to KML” in the result and click “Open”. The eight coordinates in the sample Trail become a single path in Google Earth.",
  },
  "geojson-to-topojson": {
    title: "Why three features use two arcs",
    text: "The example stores the path as one arc and the polygon boundary as another. A point only needs a pair of coordinates, so it doesn’t need an arc.",
  },
  "polyline-encoder-decoder": {
    title: "Five or six decimal places?",
    text: "At five decimal places, the sample route starts near San Francisco. At six, it lands in the Atlantic. If your route looks wildly misplaced, check whether the source uses polyline or polyline6.",
  },
  "kml-viewer": {
    title: "Finding a placemark",
    text: "Choose “Use example” and search for Picnic table. Select the row to zoom to the pin, then zoom out to see how it sits inside the Meadow boundary.",
  },
  "geojson-viewer": {
    title: "Searching by something other than a name",
    text: "Try searching the example for “Repair”. That’s the condition of the Footpath. Select the matching row to zoom to the path and see when it was last inspected.",
  },
  "geojson-validator": {
    title: "Fixing an open polygon",
    text: "A polygon boundary needs to end exactly where it started. If the first position is [2, 48], copy that same pair to the end of the ring, including any extra decimal places.",
  },
  "geojson-simplifier": {
    title: "How much detail can I lose?",
    text: "Watch the bend in the example footpath as you raise the tolerance. If the line starts cutting across the bend, lower the tolerance until the path looks right.",
  },
  "geojson-precision": {
    title: "How much does rounding change?",
    text: "At five decimal places, the first point on the example footpath changes from [-122.489234, 37.769212] to [-122.48923, 37.76921]. All eight points stay in the path.",
  },
  "merge-geojson": {
    title: "Does the order matter?",
    text: "Yes, if another program reads features in sequence. In the example, Picnic table comes first because it’s in the first file. The path and meadow follow it.",
  },
  "geojson-property-editor": {
    title: "Checking what others will see",
    text: "In the example, keep only condition. Open the result in the viewer and select the path. You’ll still see “Repair” and the shape of the path, even though you removed its name and year.",
  },
  "join-csv-files": {
    title: "Checking a join",
    text: "The example tables list submissions in different orders. Match them by submission_id. Bus stop (003) has no match, so its priority and comment cells should be blank.",
  },
  "geojson-measurements": {
    title: "Reading the measurement table",
    text: "The example footpath is about 862 m long. The meadow covers 29.3 hectares and has a perimeter of about 2,194 m. The picnic table is a point, so all three measurements are zero.",
  },
  "geojson-bounding-box": {
    title: "Reading the four coordinates",
    text: "The example gives [-122.489234, 37.769, -122.48, 37.774]. The first two numbers locate the southwest corner and the last two locate the northeast corner.",
  },
  "count-points-in-polygons": {
    title: "Checking the count",
    text: "In the example, the picnic table is inside the meadow and the bus stop is outside. Select the meadow in the result and you’ll see point_count is 1.",
  },
  "coordinate-converter": {
    title: "Which number goes first?",
    text: "52° 12′ 18″ N and 0° 7′ 8.4″ W convert to 52.205, -0.119 in latitude, longitude order. GeoJSON expects longitude first, so the same point is [-0.119, 52.205].",
  },
  "distance-calculator": {
    title: "Cambridge to Paris",
    text: "Enter 52.205, 0.119 for Cambridge and 48.857, 2.351 for Paris. The cities are about 404 km apart as the crow flies. The initial bearing is about 156°, roughly south-southeast.",
  },
  "radius-map-generator": {
    title: "Counting locations within 5 km",
    text: "Download the circle as GeoJSON. In Count points in polygons, use your locations as the first layer and the circle as the second. The count tells you how many locations fall within 5 km of the center.",
  },
  "geohash-converter": {
    title: "How precise is a short geohash?",
    text: "Decode 9qqj to get a cell centered near 36.12305, -115.13672. Look at the bounds to see how far the original location could be from that center.",
  },
  "map-tile-calculator": {
    title: "Converting an XYZ tile to TMS",
    text: "At zoom 18, rows run from 0 to 262143. For XYZ row 103246, the TMS row is 262143 − 103246 = 158897. The column stays the same.",
  },
  "map-scale-calculator": {
    title: "Reading a 1:24,000 map",
    text: "One inch on this map represents 24,000 inches on the ground. That’s 2,000 feet. If you measure 2.5 inches along a route, the route is 5,000 feet long.",
  },
  "sample-size-calculator": {
    title: "Surveying a group of 1,000",
    text: "For 95% confidence and a margin of ±5 percentage points, use 50% as your estimate if you’re unsure. You’ll need 278 responses from a group of 1,000. Leave the population blank and the target rises to 385.",
  },
  "margin-of-error-calculator": {
    title: "What can 20 responses tell you?",
    text: "If 2 of 20 people chose an answer, enter 10% and 20 responses. With 95% confidence and no population correction, the interval runs from about 2.8% to 30.1%. That wide range reflects how little data you have.",
  },
  "survey-response-rate-calculator": {
    title: "How many invitations should I send?",
    text: "If 180 of 800 people completed your last survey, your response rate was 22.5%. To get 300 responses at the same rate, plan to invite 1,334 people.",
  },
} satisfies Record<Slug, { title: string; text: string }>;
