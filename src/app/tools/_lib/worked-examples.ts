import type { Slug } from "./catalog.ts";

// Server-rendered walkthroughs. File examples use the same data as the
// “Use example” button so readers can check each result without a file.
export const examples = {
  "geotiff-viewer": {
    title: "Compare a shoreline",
    text: "Open the example over San Francisco Bay. Fade the raster to see the grid underneath, then switch to Satellite if available to compare the coastline.",
  },
  "geotiff-optimizer": {
    title: "Fitting a large scan",
    text: "A 6,000 × 3,000 pixel Web Mercator plan exceeds both the side and area limits. The optimizer reduces it proportionally and can shrink it again to fit 10 MB.",
  },
  "image-georeferencer": {
    title: "Place a park plan",
    text: "Match a path junction to the map first. Use a second junction across the park to check rotation and scale, then check a third landmark.",
  },
  "geotiff-metadata-viewer": {
    title: "Pixels and map units",
    text: "For a north-up grid in metres with 5 m pixels, 1,000 columns span 5 km in the projected coordinate system. In a geographic CRS the spacing is usually in degrees.",
  },
  "geotiff-reprojector": {
    title: "Choosing a UTM zone",
    text: "For a site in San Francisco, use WGS 84 / UTM zone 10N (EPSG:32610). Check that the site lies inside the zone before measuring distances.",
  },
  "geotiff-compressor": {
    title: "Compressing a land-use grid",
    text: "Large regions of repeated class codes tend to compress well. A noisy aerial photograph usually saves less space.",
  },
  "geotiff-to-png": {
    title: "Sharing an overlay",
    text: "Choose PNG for a transparent overlay in a presentation. For a report on white paper, choose JPEG with a white background.",
  },
  "geotiff-cropper": {
    title: "Extract a neighbourhood",
    text: "Zoom in on a few streets and draw a box around them. The smaller file keeps the source pixel spacing, even if you drew the box at a low zoom.",
  },
  "geotiff-to-geojson": {
    title: "Index aerial imagery",
    text: "Create a footprint for each sheet, then use Merge GeoJSON to assemble a coverage index without distributing the image pixels.",
  },
  "geotiff-to-kmz": {
    title: "Check the waterfront",
    text: "Use the example and compare the centre of the overlay with the Ferry Building on the San Francisco waterfront.",
  },
  "geotiff-merger": {
    title: "Join two survey sheets",
    text: "For overlapping east and west sheets, place the more recent survey on top. Check the seam in the preview before downloading.",
  },
  "csv-to-geojson": {
    title: "CSV to Shapefile in two steps",
    text: "Try the example to turn three rows into three point features. Choose Convert to Shapefile in the result and click Open. Export the ZIP to bring the sites into QGIS with their original submission IDs.",
  },
  "geojson-to-csv": {
    title: "Reading a mixed geometry table",
    text: "The example creates three rows. Only Picnic table has a latitude and longitude. Keep geometry_geojson when sorting the spreadsheet so the Footpath and Meadow shapes can be mapped again.",
  },
  "csv-to-kml": {
    title: "Name your Google Earth pins",
    text: "In the example, choose place as the label column and run the conversion. The three placemarks will appear as Picnic table, Fountain and Bus stop. Use submission_id instead to match a pin to a survey record.",
  },
  "kml-to-csv": {
    title: "One row per placemark",
    text: "The example contains a point and a meadow boundary. The five coordinates of the boundary stay in one cell, so the file has two data rows. Count these rows to count placemarks.",
  },
  "bulk-coordinate-converter": {
    title: "UTM across hemispheres",
    text: "In the example, site 001 falls in zone 10 north and site 002 in zone 56 south. Keep utm_zone and utm_hemisphere alongside the easting and northing so each row can be located again.",
  },
  "kml-to-geojson": {
    title: "View KML or KMZ on a map",
    text: "Try the example and choose Open in GeoJSON viewer from the result. Select the Meadow polygon to see its name. For a KMZ archive, check that the expected placemarks came through before saving the map.",
  },
  "geojson-to-kml": {
    title: "Check names in Google Earth",
    text: "The example has one point, one path and one polygon. Look for Picnic table, Footpath and Meadow in Google Earth. The name property provides the placemark label for each shape.",
  },
  "shapefile-to-geojson": {
    title: "Shapefile to CSV in two steps",
    text: "Try the example, choose Convert to CSV in the result and click Open. The two points become two spreadsheet rows with longitude, latitude and name columns. Look for Ferry Building in the first row.",
  },
  "geojson-to-shapefile": {
    title: "Checking renamed fields",
    text: "In the example, inspection_year becomes inspection in the DBF table. Open fields.txt in the ZIP to match the shortened name to the original before joining a second dataset.",
  },
  "gpx-to-geojson": {
    title: "GPX to KML for Google Earth",
    text: "Try the example, choose Convert to KML in the result and click Open. In Google Earth, check that Water stop appears as a pin and Park trail as a path. These come from a GPX waypoint and track.",
  },
  "geojson-to-gpx": {
    title: "Waypoint or track?",
    text: "The example exports Picnic table as a waypoint and Footpath as a track with eight positions. The track preserves the path between turns so you can follow the route on a GPS device.",
  },
  "tcx-to-geojson": {
    title: "TCX to GPX for a GPS device",
    text: "The two track positions in the example become one line. Choose Convert to GPX in the result and click Open to save that line as a track. Keep the TCX file for the original workout times and sensor data.",
  },
  "wkt-to-geojson": {
    title: "Plot WKT on a map",
    text: "The example combines a POINT and a LINESTRING on separate lines. Choose Open in GeoJSON viewer from the result to check which end of the line lies closest to the point.",
  },
  "geojson-to-wkt": {
    title: "Copy a WKT point",
    text: "The example’s first line is POINT (-122.48327 37.77084). The first value is longitude, so the negative sign places the location west of the prime meridian. The next two lines describe a path and an area.",
  },
  "topojson-to-geojson": {
    title: "TopoJSON to KML in two steps",
    text: "Try the example and inspect the eight coordinates of the Trail line. Choose Convert to KML in the result and click Open to turn the expanded arc into a Google Earth path.",
  },
  "geojson-to-topojson": {
    title: "Why three features use two arcs",
    text: "The example contains a point, a line and a polygon. One arc describes the path and one describes the polygon ring. The point stores its position directly, so it adds no arcs.",
  },
  "polyline-encoder-decoder": {
    title: "Check the decoding precision",
    text: "Decode the example at five decimal places. The result is a line with three positions near longitude -122.48 and latitude 37.77. At six decimal places the same string starts near -12.25, 3.78.",
  },
  "kml-viewer": {
    title: "Find a picnic spot in the sample KML",
    text: "Choose Use example to open a park map. Search for Picnic table and select its row to see the longitude and latitude. Zoom out to check whether the point falls inside the Meadow polygon. Save PNG captures the current map view.",
  },
  "geojson-viewer": {
    title: "Find a feature by attribute",
    text: "Open the example and search for Repair. The Footpath feature has that condition. Select it to locate the line on the map and check its inspection year before saving an image.",
  },
  "geojson-validator": {
    title: "Find an open polygon ring",
    text: "In the example, change only the final longitude of the Meadow ring and check it again. The last position must match the first. Restore the original value to close the boundary.",
  },
  "geojson-simplifier": {
    title: "Check a simplified footpath",
    text: "The example path starts with eight positions. Compare the two endpoints and the bend in the middle after simplifying. If the path cuts across a nearby building, reduce the tolerance.",
  },
  "geojson-precision": {
    title: "Round a coordinate pair",
    text: "At five decimal places the first Footpath position changes from [-122.489234, 37.769212] to [-122.48923, 37.76921]. The example still contains fourteen positions across three features.",
  },
  "merge-geojson": {
    title: "Combine points and boundaries",
    text: "The example merges a point from the first file with a line and polygon from the second. The result is a three-feature collection, with Picnic table first. Open it in the viewer to inspect all three shapes together.",
  },
  "geojson-property-editor": {
    title: "Share condition data",
    text: "In the example, keep condition and remove name and year. The path still reports Repair. Open the result in the viewer to check which details remain visible on each feature.",
  },
  "join-csv-files": {
    title: "Match survey responses to pins",
    text: "The example tables list submissions in different orders. Joining on submission_id matches 001 and 002 correctly. Bus stop has ID 003 and stays in the output with empty priority and comment fields.",
  },
  "geojson-measurements": {
    title: "Measure a path and a meadow",
    text: "The example’s Footpath is about 862 m long. The Meadow boundary is about 2,194 m around and encloses 29.3 hectares. The point contributes zero to all three measurements.",
  },
  "geojson-bounding-box": {
    title: "Read a GeoJSON bounding box",
    text: "The example returns [-122.489234, 37.769, -122.48, 37.774]. The first pair is the southwest corner and the second is the northeast corner. Hide the source features to see the rectangle by itself.",
  },
  "count-points-in-polygons": {
    title: "Count facilities in a park",
    text: "In the example, Picnic table falls inside the Meadow boundary and Bus stop falls outside it. The output keeps the Meadow polygon and adds a point_count value of 1.",
  },
  "coordinate-converter": {
    title: "DMS to decimal degrees",
    text: "Enter 52° 12′ 18″ N and 0° 7′ 8.4″ W. The result is 52.205, -0.119 in latitude, longitude order. When creating a GeoJSON point, write the longitude first as [-0.119, 52.205].",
  },
  "distance-calculator": {
    title: "Cambridge to Paris",
    text: "Try 52.205, 0.119 and 48.857, 2.351. The great-circle distance is about 404.3 km with an initial bearing of 156.2°. The halfway point is near 50.5363, 1.2746.",
  },
  "radius-map-generator": {
    title: "Draw a 5 km survey area",
    text: "A 5 km radius covers about 78.5 km². Save the boundary and use it as the polygon layer in Count points in polygons to see how many survey locations fall within that distance.",
  },
  "geohash-converter": {
    title: "Decode a four-character geohash",
    text: "Enter 9qqj to find a cell centered near latitude 36.12305 and longitude -115.13672. Encode the center with four characters to recover the same hash.",
  },
  "map-tile-calculator": {
    title: "XYZ to TMS at zoom 18",
    text: "For the XYZ tile with x = 232798 and y = 103246, the TMS row is 262143 - 103246 = 158897. The zoom level, x value and geographic footprint stay the same.",
  },
  "map-scale-calculator": {
    title: "Inches to feet on a printed map",
    text: "At a scale of 1 to 24,000, one inch represents 24,000 inches on the ground. Divide by 12 to get 2,000 feet. A route measuring 2.5 inches on the map covers 5,000 feet.",
  },
  "sample-size-calculator": {
    title: "Sample size for 1,000 people",
    text: "For a random sample with 95% confidence, a 5 percentage point margin and a 50% expected proportion, plan for 278 responses from 1,000 people. With an unknown population, the target rises to 385.",
  },
  "margin-of-error-calculator": {
    title: "A small survey example",
    text: "If 2 of 20 respondents choose an option, enter 10% and 20 responses. With 95% confidence and no population correction, the Wilson interval runs from about 2.8% to 30.1%. The two ends are unevenly spaced around 10%.",
  },
  "survey-response-rate-calculator": {
    title: "Plan an invitation list",
    text: "If 180 of 800 invitees complete a survey, the response rate is 22.5%. At that rate, divide a target of 300 responses by 0.225 and round up to 1,334 invitations.",
  },
} satisfies Record<Slug, { title: string; text: string }>;
