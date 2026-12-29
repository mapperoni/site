import type { Slug } from "./catalog.ts";

export const faqs = {
  "geotiff-viewer": [
    {
      question: "How do I open a GeoTIFF on a map?",
      answer:
        "Choose a .tif or .tiff file. The viewer zooms to the area it covers. Drag to pan, scroll to zoom and choose “Fit all” to see the whole image again.",
    },
    {
      question: "What’s the difference between a TIFF and a GeoTIFF?",
      answer:
        "A TIFF stores an image. A GeoTIFF can also store map coordinates and a coordinate reference system (CRS). That’s how a map viewer knows where to draw it and how much ground it covers.",
    },
    {
      question: "How can I check whether my GeoTIFF lines up?",
      answer:
        "Lower the opacity until you can see through the image. If you have Satellite available, look for a road or shoreline that runs across both layers. Check the edges as well as the center.",
    },
    {
      question: "Why can I see the image but no map?",
      answer:
        "Check Source details. The viewer needs to know which coordinate system the file uses and where its pixels belong. If either is missing, ask for a georeferenced copy or align a PNG or JPEG yourself with the image georeferencer.",
    },
  ],
  "geotiff-optimizer": [
    {
      question: "How do I prepare a GeoTIFF for Mapperoni?",
      answer:
        "Open your file and review the proposed changes. Choose “Optimize GeoTIFF” to see the final dimensions and file size before you download it.",
    },
    {
      question: "Should I compress or optimize my GeoTIFF?",
      answer:
        "Try lossless compression first if you need the original pixel values. Choose the optimizer if you need a display layer for Mapperoni. It can change the projection, color depth and resolution to fit the upload limits.",
    },
    {
      question: "Why is my GeoTIFF too large if it’s under 10 MB?",
      answer:
        "A 6,000 × 3,000 image can take up less than 10 MB on disk and still have too many pixels for Mapperoni. The optimizer checks both limits and reduces the dimensions if needed.",
    },
    {
      question: "Can I use the new file for analysis?",
      answer:
        "Keep the original for analysis. The optimizer turns the data into an 8-bit image for display. If your pixels contain elevations, for example, you can’t read the original heights back from that image.",
    },
  ],
  "image-georeferencer": [
    {
      question: "How do I turn a PNG or JPEG into a GeoTIFF?",
      answer:
        "Find the area on the map, zoom in and choose “Place image here”. Lower the opacity so you can see the map underneath. Drag the image to move it or pull a corner to resize it. When it lines up, choose “Download GeoTIFF”.",
    },
    {
      question: "Does the GeoTIFF include the map underneath?",
      answer:
        "Only your image goes into the file. The basemap helps you line it up. The opacity slider affects the preview, so you can turn it down while working without making your download faint.",
    },
    {
      question: "How do I line up a scanned map with a basemap?",
      answer:
        "Find two landmarks that are far apart and visible on both maps. Line up the first, then adjust the size and rotation until the second lines up too. Small errors are easier to spot over a longer distance.",
    },
    {
      question: "What if only part of the image lines up?",
      answer:
        "A scan can stretch or warp. Moving, rotating and resizing the whole image won’t fix that. If you need precise measurements, use a GIS with surveyed control points.",
    },
  ],
  "geotiff-metadata-viewer": [
    {
      question: "How do I find the coordinates of a GeoTIFF?",
      answer:
        "Open the file and look for WGS 84 bounds. The four numbers give the west, south, east and north edges in degrees. Source bounds use the file’s own coordinate system, which may use meters or feet.",
    },
    {
      question: "What is an EPSG code?",
      answer:
        "It’s a number that identifies a coordinate system. For example, EPSG:4326 uses latitude and longitude in degrees. EPSG:3857 uses Web Mercator coordinates in meters.",
    },
    {
      question: "How much ground does one pixel cover?",
      answer:
        "If a pixel is 5 meters wide, 1,000 columns span 5 kilometers on that grid. If the units are degrees, the ground distance across a pixel also depends on latitude.",
    },
    {
      question: "What does NoData mean?",
      answer:
        "It marks missing observations. A zero elevation can be valid, so only treat zero as missing when the dataset says so.",
    },
  ],
  "geotiff-reprojector": [
    {
      question: "How do I change the projection of a GeoTIFF?",
      answer:
        "Choose the coordinate system you want under Target CRS. If another layer needs to line up with this one, look up its EPSG code and select the same code here.",
    },
    {
      question: "Can I just change the EPSG code?",
      answer:
        "Only if the coordinates are correct and the label is wrong. Reprojection calculates a new grid and moves the data onto it. Changing the label alone can put the image in the wrong place.",
    },
    {
      question: "How do I choose a UTM zone?",
      answer:
        "Use the zone that covers your site. For example, San Francisco is in zone 10 in the Northern Hemisphere. Look for WGS 84 / UTM zone 10N (EPSG:32610).",
    },
    {
      question: "Which sampling method should I choose?",
      answer:
        "Use nearest neighbor for categories such as land use. Blending the codes for forest and water could give you a different category altogether. Bilinear works well for photos because it blends neighboring colors.",
    },
  ],
  "geotiff-compressor": [
    {
      question:
        "How can I reduce the size of a GeoTIFF without losing quality?",
      answer:
        "Open the file and choose “Compress GeoTIFF”. Compare the two sizes before downloading. If the original is smaller, keep it.",
    },
    {
      question: "Does compression change the resolution?",
      answer:
        "Lossless Deflate keeps the pixel values, grid and coordinates. A 2,000 × 1,000 image still has two million pixels after compression.",
    },
    {
      question: "Which images compress best?",
      answer:
        "A land use map often has thousands of neighboring pixels with the same value. Those runs of identical values compress well. In an aerial photo, even a clear sky can vary from pixel to pixel.",
    },
    {
      question: "Why did the file grow?",
      answer:
        "Your file may already use a more efficient compression method. If you have a strict upload limit and can accept a lower resolution, try the GeoTIFF optimizer.",
    },
  ],
  "geotiff-to-png": [
    {
      question: "How do I convert a GeoTIFF to PNG or JPEG?",
      answer:
        "Choose a format and click “Create image”. If you plan to open the image in a GIS, include the world and projection files. Unzip the download and keep all three files together.",
    },
    {
      question: "What are the .pgw, .jgw and .prj files for?",
      answer:
        "A .pgw file goes with a PNG and a .jgw file goes with a JPEG. They describe pixel size, rotation and position. The .prj file identifies the coordinate system. Keep the files together with matching names.",
    },
    {
      question: "Should I choose PNG or JPEG for my map?",
      answer:
        "Choose PNG if you want the map underneath to show through gaps in the image. JPEG fills those gaps with a solid color. Pick the background color of the page where you’ll use it.",
    },
    {
      question: "Can I recover the original data from a PNG or JPEG?",
      answer:
        "Keep the GeoTIFF if you need the original measurements. For example, an elevation map may show heights as shades of gray. A gray pixel in the PNG won’t tell you the exact height.",
    },
  ],
  "geotiff-cropper": [
    {
      question: "How do I crop a GeoTIFF to a smaller area?",
      answer:
        "Drag across the map to draw a rectangle. To move the map first, choose “Pan map”, then “Draw crop” when you’re ready to select the area.",
    },
    {
      question: "Does a cropped GeoTIFF keep its coordinates?",
      answer:
        "Yes. The top left corner gets new coordinates so the pixels you keep stay in the same place. The coordinate system and pixel size stay the same.",
    },
    {
      question: "Does zooming in change the resolution of the crop?",
      answer:
        "Zoom in as far as you like to get the edges right. The crop uses pixels from your original GeoTIFF, so the zoom level has no effect on the detail in the download.",
    },
    {
      question: "Why is the crop slightly larger?",
      answer:
        "A selection can cut through pixels. The output includes whole pixels and may extend past the rectangle, particularly on a rotated grid.",
    },
  ],
  "geotiff-to-geojson": [
    {
      question: "How do I get a GeoJSON boundary from a GeoTIFF?",
      answer:
        "Open the GeoTIFF and choose “Create GeoJSON”. The tool follows the edges of the image, including any rotation, and converts them to longitude and latitude.",
    },
    {
      question: "Why does the polygon have more than four points?",
      answer:
        "A straight edge in the image’s original projection can curve when you convert it to longitude and latitude. Extra points along each edge help the polygon follow that curve.",
    },
    {
      question: "How can I map the coverage of several GeoTIFFs?",
      answer:
        "Create a footprint for each GeoTIFF, then combine them with Merge GeoJSON. Open the result in the GeoJSON viewer to spot gaps and overlaps without loading the images.",
    },
    {
      question: "Will this trace buildings or roads?",
      answer:
        "No. The polygon follows the outside of the image. It includes transparent margins and pixels marked as NoData.",
    },
  ],
  "geotiff-to-kmz": [
    {
      question: "How can I open a GeoTIFF in Google Earth?",
      answer:
        "Choose “Create KMZ”, download the file and open it in Google Earth. Adjust the overlay’s opacity there to compare the two images.",
    },
    {
      question: "What’s the difference between KML and KMZ?",
      answer:
        "KML tells Google Earth what to draw and where. KMZ is a ZIP archive that can hold the KML and supporting files, including your image.",
    },
    {
      question: "How do I check whether the overlay is in the right place?",
      answer:
        "Compare a landmark in the image with its location in Google Earth. To try it here, convert the example, then open the KMZ and zoom to the center of the rings. The cross should fall near the Ferry Building on San Francisco’s waterfront.",
    },
    {
      question: "Can I send someone just the KMZ file?",
      answer:
        "Yes. The image is inside the KMZ, so you can share the file without uploading the image to a website.",
    },
  ],
  "geotiff-merger": [
    {
      question: "How do I merge several GeoTIFFs into one file?",
      answer:
        "Select all the files at once. Choose whether the first or last file takes priority where the images overlap, then check the preview before merging.",
    },
    {
      question: "What happens if there’s a gap between the images?",
      answer:
        "The gap stays transparent. The output covers the full rectangle around all the images, so two small images far apart can still produce a very large file.",
    },
    {
      question: "Which image wins where two GeoTIFFs overlap?",
      answer:
        "Try the example and switch the overlap priority. Watch the strip where the two colors meet. That’s the only part of the image that changes.",
    },
    {
      question: "Why won’t images with the same EPSG code merge?",
      answer:
        "The pixel grids also need to line up. Check the pixel sizes and origins in your GIS, then align the images to the same grid. The bands and data types need to match too.",
    },
  ],
  "csv-to-geojson": [
    {
      question: "How do I convert a spreadsheet to GeoJSON?",
      answer:
        "Save the spreadsheet as a UTF-8 CSV, then open it here. Check which columns the tool picked for latitude and longitude. If you already have shapes in a GeoJSON column, select that column instead.",
    },
    {
      question: "Which columns does my CSV need?",
      answer:
        "For points, give each row a latitude and a longitude in decimal degrees. A row with latitude 37.77 and longitude −122.48 puts a point in San Francisco. Other columns become properties of that point.",
    },
    {
      question: "How can I turn a CSV into a Shapefile for QGIS?",
      answer:
        "If you need a Shapefile, choose “Convert to Shapefile” in the result and click “Open”. Download the ZIP and keep its files together so QGIS can read both the points and their attributes.",
    },
    {
      question: "Can I convert a Mapperoni export?",
      answer:
        "Yes. Unzip the export and choose a map_layer CSV. Its geometry_geojson column holds the complete shape for each row. You can also convert ordinary spreadsheets with separate longitude and latitude columns.",
    },
  ],
  "geojson-to-csv": [
    {
      question: "How do I open GeoJSON in Excel or Google Sheets?",
      answer:
        "Open a GeoJSON file or paste its contents. Each feature becomes a row and each property gets a column. If a property contains a list or another object, you’ll see JSON in that cell.",
    },
    {
      question: "Can I turn the CSV back into GeoJSON?",
      answer:
        "Yes. In CSV to GeoJSON, select geometry_geojson as the geometry column. That keeps lines and polygons as well as points. Check any dates or IDs that your spreadsheet may have reformatted.",
    },
    {
      question: "How do I keep the right shape with each row when sorting?",
      answer:
        "Sort the entire table, including geometry_geojson. Sorting just the names or coordinates can pair a location with the wrong record.",
    },
    {
      question: "What happens to lines and polygons?",
      answer:
        "Each shape stays in one geometry_geojson cell. Its longitude and latitude cells stay empty because a single position cannot represent the whole shape. Choose that geometry column when converting back to GeoJSON.",
    },
  ],
  "csv-to-kml": [
    {
      question: "How do I import spreadsheet locations into Google Earth?",
      answer:
        "Save your spreadsheet as a UTF-8 CSV. Select the latitude and longitude columns, then choose the column you want to use for placemark names.",
    },
    {
      question: "Why are my pins in the wrong country?",
      answer:
        "Check that latitude and longitude are in the right columns. Use negative numbers for locations south of the equator or west of Greenwich. Losing a minus sign can move a pin across an ocean.",
    },
    {
      question: "How do I choose the names that appear on the pins?",
      answer:
        "In the example, select place to see names like “Fountain” in Google Earth. Select submission_id if you’d rather look up each pin by its survey ID.",
    },
    {
      question: "What if I only have street addresses?",
      answer:
        "This converter uses coordinates. It doesn’t send addresses to a geocoding service. Add a latitude and longitude for each row, or choose a column containing complete GeoJSON geometries.",
    },
  ],
  "kml-to-csv": [
    {
      question: "How do I open a KML or KMZ file in Excel?",
      answer:
        "Open the KML or KMZ here and download the CSV. Import the CSV into Excel. Set ID columns to text if they contain leading zeros.",
    },
    {
      question: "Can I convert a KMZ file without unzipping it?",
      answer:
        "Yes. Choose the KMZ directly. If the archive contains several KML files and you need a specific one, unzip it and select that file.",
    },
    {
      question: "Does each coordinate get its own row in the CSV?",
      answer:
        "Each feature gets one row. For example, a pin and a meadow boundary take up two rows, even if the boundary has hundreds of coordinates.",
    },
    {
      question: "Where are the coordinates of a line or polygon?",
      answer:
        "The latitude and longitude columns are for single points. The geometry_geojson column stores the full shape for each feature, including every vertex in a line or polygon.",
    },
  ],
  "bulk-coordinate-converter": [
    {
      question: "How do I convert a whole column of GPS coordinates?",
      answer:
        "Open a CSV with up to 50,000 rows. Choose the format your coordinates are in and match the columns. For UTM, use a zone like 10N or separate columns for the zone number and hemisphere.",
    },
    {
      question: "Will the conversion overwrite my original coordinates?",
      answer:
        "Your original columns stay in the download. The tool adds columns for the converted values. Use latitude_dd and longitude_dd if your mapping software asks for decimal degrees.",
    },
    {
      question: "Why do I need the UTM zone and hemisphere?",
      answer:
        "The example includes sites in zones 10N and 56S. An easting and northing alone could describe a location in either zone. Keep utm_zone and utm_hemisphere when you copy the results.",
    },
    {
      question: "Why are some UTM or Web Mercator columns blank?",
      answer:
        "UTM covers 80° S to 84° N. Standard Web Mercator tiles reach about 85.05° north and south. If a point falls outside a grid, it keeps its decimal and DMS values in the output.",
    },
  ],
  "kml-to-geojson": [
    {
      question: "How do I convert KML or KMZ to GeoJSON?",
      answer:
        "Open the KML or KMZ and compare the feature count with the number of placemarks you expected. You can open the result in the GeoJSON viewer before downloading it.",
    },
    {
      question: "Will the GeoJSON look the same as Google Earth?",
      answer:
        "You’ll get the locations and shapes of placemarks. Your map app decides how to draw them. Keep the KML if you need Google Earth icons, tours or 3D views.",
    },
    {
      question: "Can I convert a KMZ without unzipping it?",
      answer:
        "Yes. If the archive contains several KML files, this tool looks for doc.kml at the top level. To convert another file, unzip the KMZ and select that KML separately.",
    },
    {
      question: "Will the converter fetch linked files?",
      answer:
        "No. Conversion uses only the document you provide. Network links and external images stay unloaded. A GeoJSON layer describes features and cannot reproduce a Google Earth tour or a 3D scene.",
    },
  ],
  "geojson-to-kml": [
    {
      question: "How do I open GeoJSON in Google Earth?",
      answer:
        "Open the GeoJSON here, convert it to KML and download the result. Open that KML file in Google Earth to see your placemarks, paths and areas.",
    },
    {
      question: "Why do my features appear in the wrong place?",
      answer:
        "GeoJSON lists longitude first. For San Francisco, a point might read [-122.48, 37.77]. If your numbers look like distances in meters, reproject the layer to WGS 84 in your GIS first.",
    },
    {
      question: "How do I give my placemarks names?",
      answer:
        "The example uses the name property for Picnic table, Footpath and Meadow. If your labels are in a column called title, rename it to name before converting.",
    },
    {
      question: "How are feature attributes saved?",
      answer:
        "KML uses text for extended data. Numbers and structured values may come back as strings if you convert the KML again. Keep the original GeoJSON when the exact data types matter.",
    },
  ],
  "shapefile-to-geojson": [
    {
      question: "Which files should I zip to convert a Shapefile to GeoJSON?",
      answer:
        "Zip the .shp file with its companion files. Keep the original names together in one folder, for example roads.shp, roads.dbf and roads.prj. Include the .shx and .cpg files if you have them.",
    },
    {
      question: "Why does my converted layer appear in the wrong place?",
      answer:
        "Check the .prj file. It describes the coordinate system of the original layer. If it’s missing and your coordinates are in meters or feet, export a new copy with the projection included.",
    },
    {
      question: "Can I open a Shapefile in Excel?",
      answer:
        "Choose “Convert to CSV” in the result and click “Open”. In the sample spreadsheet, the first row gives the name and coordinates of the Ferry Building.",
    },
    {
      question: "Why does my Shapefile need companion files?",
      answer:
        "The .shp holds shapes, the .dbf contains attributes, the .prj describes coordinates and the .cpg identifies the text encoding. Without a .prj, only supply data you know is already in WGS 84 degrees.",
    },
  ],
  "geojson-to-shapefile": [
    {
      question: "How do I convert GeoJSON to a Shapefile?",
      answer:
        "Use a layer with just points, just lines or just polygons. If yours contains several types, export each type separately. Keep all the files in the ZIP together when you unzip it.",
    },
    {
      question: "Which file do I open in QGIS or ArcGIS?",
      answer:
        "Unzip the download and open the .shp file. Leave the matching files in the same folder so the GIS can find the attributes, index, projection and text encoding.",
    },
    {
      question: "Why can’t I put points and polygons in the same Shapefile?",
      answer:
        "A Shapefile stores a single type of geometry. Split a mixed layer into separate files for points, lines and polygons before converting.",
    },
    {
      question: "What happens to long property names?",
      answer:
        "Shapefile field names can have up to ten characters. In the example, inspection_year becomes inspection. Open fields.txt in the ZIP to match the shortened names to the originals.",
    },
  ],
  "gpx-to-geojson": [
    {
      question: "How do I convert a GPX track to GeoJSON?",
      answer:
        "Open the GPX file from your GPS device or activity app. The converter joins recorded track points into lines and keeps individual waypoints as separate points.",
    },
    {
      question: "What’s the difference between a waypoint and a track?",
      answer:
        "A waypoint marks one location, like a trailhead. A track records a sequence of locations along a route. On the map you’ll see a point for the waypoint and a line for the track.",
    },
    {
      question: "How can I view a GPX track in Google Earth?",
      answer:
        "Choose “Convert to KML” in the result and click “Open”. In the example, Google Earth shows Water stop as a pin and Park trail as a line.",
    },
    {
      question: "Does a track reveal where I live?",
      answer:
        "A route may contain your first and last positions, times, and other identifying details. Removing properties alone leaves the shape intact. Review the coordinates before sharing a file.",
    },
  ],
  "geojson-to-gpx": [
    {
      question: "How do I make a GPX file from GeoJSON?",
      answer:
        "Use points for waypoints and lines for tracks. Put labels in the name property. If you include elevation, it goes after longitude and latitude, in meters.",
    },
    {
      question: "Will a GPX track give me turn-by-turn directions?",
      answer:
        "A track gives your device a line to follow. Whether you get directions depends on the navigation app and the maps it uses.",
    },
    {
      question: "What will my GPS show for points and lines?",
      answer:
        "In the example, Picnic table is a waypoint you can navigate to. Footpath is a track made up of eight positions that trace the route.",
    },
    {
      question: "Can GPX store a polygon?",
      answer:
        "GPX has no area feature. This tool reports polygons so you can remove them or explicitly turn the outlines into line features before converting. Keep a copy of the GeoJSON for the original attributes.",
    },
  ],
  "tcx-to-geojson": [
    {
      question: "How do I extract GPS coordinates from a TCX file?",
      answer:
        "Open a TCX file from an activity recorded with GPS. The converter uses the recorded positions to draw the route.",
    },
    {
      question: "What’s the difference between TCX and GeoJSON?",
      answer:
        "TCX can store workout details such as lap times and heart rate. GeoJSON describes map features. Use the GeoJSON to map your route and keep the TCX for your training records.",
    },
    {
      question: "Can I convert TCX to GPX?",
      answer:
        "Choose “Convert to GPX” in the result and click “Open”. Keep the original TCX if you also need the workout times or sensor readings.",
    },
    {
      question: "Why is there no route for my treadmill workout?",
      answer:
        "Exercise time and distance alone do not locate a track. If a file has no GPS positions, export an activity recorded with location enabled.",
    },
  ],
  "wkt-to-geojson": [
    {
      question: "How do I plot WKT on a map?",
      answer:
        "Paste one complete WKT shape per line. After converting, choose “Open in GeoJSON viewer” to see where the shapes land.",
    },
    {
      question: "What does WKT mean?",
      answer:
        "WKT stands for Well-Known Text. It describes a shape using a name and coordinates. POINT describes a single location, LINESTRING a path and POLYGON an area.",
    },
    {
      question: "Does longitude or latitude come first in WKT?",
      answer:
        "For WGS 84 coordinates in this tool, enter longitude first. POINT (-73.9857 40.7484) is in New York. Swapping those two numbers puts the point in Antarctica.",
    },
    {
      question: "Which coordinate system should I use?",
      answer:
        "Supply WGS 84 coordinates in degrees. An SRID of 4326 is accepted. If your coordinates are in a projected grid, transform them to EPSG:4326 in your source database first.",
    },
  ],
  "geojson-to-wkt": [
    {
      question: "How do I convert GeoJSON to WKT for a database?",
      answer:
        "Open or paste GeoJSON. The result gives you one line of WKT per geometry in the same order as the original features. Copy the text straight into your query or download it.",
    },
    {
      question: "What does WKT stand for?",
      answer:
        "Well-Known Text is a way to write a shape as plain text. A point starts with POINT, a path with LINESTRING and an area with POLYGON.",
    },
    {
      question: "How do I read the coordinates in a WKT point?",
      answer:
        "The first line in the example is POINT (-122.48327 37.77084). The negative longitude puts it west of Greenwich. The positive latitude puts it north of the equator.",
    },
    {
      question: "Does WKT include my attribute table?",
      answer:
        "WKT describes geometry only. Use the CSV converter to keep IDs and attributes alongside geometry, or retain the original GeoJSON for editing.",
    },
  ],
  "topojson-to-geojson": [
    {
      question: "How do I convert TopoJSON to GeoJSON?",
      answer:
        "Open a TopoJSON file that uses longitude and latitude. The converter applies the file’s scale and offset and puts all the named objects into one GeoJSON collection.",
    },
    {
      question: "What is an arc in TopoJSON?",
      answer:
        "An arc is a sequence of coordinates that shapes can share. Two districts on opposite sides of a river can use the same arc for their common border.",
    },
    {
      question: "Can I view a TopoJSON file in Google Earth?",
      answer:
        "Choose “Convert to KML” in the result and click “Open”. The eight coordinates in the sample Trail become a single path in Google Earth.",
    },
    {
      question: "Why is the new file larger?",
      answer:
        "TopoJSON can store a shared boundary once. GeoJSON writes the coordinates of that edge into each neighboring polygon, which makes the independent features easier to exchange.",
    },
  ],
  "geojson-to-topojson": [
    {
      question: "How do I create TopoJSON for a web map?",
      answer:
        "Put neighboring polygons in the same GeoJSON collection so the converter can find shared edges. In the TopoJSON file, look for an object called layer.",
    },
    {
      question: "When should I use TopoJSON instead of GeoJSON?",
      answer:
        "TopoJSON can save space when many polygons share borders. GeoJSON is often easier to edit because each feature contains its own coordinates. Check which format your map library accepts.",
    },
    {
      question: "Does every feature need an arc in TopoJSON?",
      answer:
        "No. The example stores the path as one arc and the polygon boundary as another. A point only needs a pair of coordinates, so it doesn’t need an arc.",
    },
    {
      question: "Does this simplify the boundaries?",
      answer:
        "The conversion shares matching arcs without removing detail. For smaller files, try reducing the number of vertices first. Independent simplification can create small gaps between neighboring polygons.",
    },
  ],
  "polyline-encoder-decoder": [
    {
      question: "How do I decode a Google Maps polyline?",
      answer:
        "Paste a raw encoded string to decode it, or paste a GeoJSON LineString to encode it. Match the route provider’s precision. Use the literal text without JSON wrapping or extra escaping.",
    },
    {
      question: "Can I turn a GeoJSON route into an encoded polyline?",
      answer:
        "Paste a GeoJSON LineString and choose the precision your app expects. The string stores the path in two dimensions. Keep the GeoJSON if you need names, timestamps or elevations.",
    },
    {
      question: "Should I use five or six decimal places?",
      answer:
        "Use five for polyline and six for polyline6. Check the format your route provider uses. If you decode a five-decimal route with six, each coordinate will be ten times too small.",
    },
    {
      question: "Does an encoded polyline keep elevation and timestamps?",
      answer:
        "No. An encoded polyline stores the path in two dimensions. Keep the source file if you need elevations, names or recorded times.",
    },
  ],
  "kml-viewer": [
    {
      question: "How do I open a KML file without Google Earth?",
      answer:
        "Drop a KML or KMZ file here or paste KML text. Choose “View on map”, then select a shape to see its details. To find a placemark by name, search the table.",
    },
    {
      question: "Why does my KML look different from Google Earth?",
      answer:
        "The viewer draws points, paths and areas in 2D. If the map is empty, check whether the KML only links to another file. Download the linked data and open it directly. Use Google Earth for tours, terrain and 3D models.",
    },
    {
      question: "How do I find a placemark by name?",
      answer:
        "Choose “Use example” and search for Picnic table. Select the row to zoom to the pin, then zoom out to see how it sits inside the Meadow boundary.",
    },
    {
      question: "Can I open a KMZ without unzipping it?",
      answer:
        "Yes. A KMZ is a ZIP archive containing KML and sometimes images or other files. The viewer opens the KML in your browser. If there are several KML files, it uses doc.kml at the top level. To view another layer, extract that file and open it separately.",
    },
  ],
  "geojson-viewer": [
    {
      question: "How do I view GeoJSON on a map?",
      answer:
        "Open a file or paste GeoJSON. Click a shape to see its properties, or select a row in the table to zoom to that feature. Choose “Save PNG” to download the current view.",
    },
    {
      question: "What does a GeoJSON feature contain?",
      answer:
        "A feature pairs a shape with details about it. For example, a path can have a line for its geometry and properties for its name, condition and inspection year.",
    },
    {
      question: "Can I search a map by a property value?",
      answer:
        "Try searching the example for “Repair”. That’s the condition of the Footpath. Select the matching row to zoom to the path and see when it was last inspected.",
    },
    {
      question: "Does the GeoJSON viewer upload my file?",
      answer:
        "No. Your file stays in your browser. The default map uses local country outlines. If you switch to Streets or Satellite, Mapbox receives your IP address and requests for the area in view. Switch back to Default to save a PNG.",
    },
  ],
  "geojson-validator": [
    {
      question: "How do I check a GeoJSON file for errors?",
      answer:
        "Paste your GeoJSON and run the check. If there’s an error, edit the part it points to and try again. Choose indented output to read the file or compact output to save space.",
    },
    {
      question: "Why does valid JSON fail a GeoJSON check?",
      answer:
        "JSON checks the punctuation and structure of the text. GeoJSON also has rules for map data. For example, a LineString with just one position is valid JSON but needs a second position to form a line.",
    },
    {
      question: "How do I fix a polygon ring that isn’t closed?",
      answer:
        "A polygon boundary needs to end exactly where it started. If the first position is [2, 48], copy that same pair to the end of the ring, including any extra decimal places.",
    },
    {
      question: "Will the validator catch a polygon that crosses itself?",
      answer:
        "A polygon can pass this check even if two edges cross. The validator checks the coordinate ranges, number of points and whether the ring closes. Use a GIS geometry checker to find self-intersections.",
    },
  ],
  "geojson-simplifier": [
    {
      question: "How do I make a GeoJSON file smaller?",
      answer:
        "Start with a small tolerance in degrees. Compare the new point count and inspect the edges on the map. Raise the tolerance for a smaller file, or lower it to preserve more detail.",
    },
    {
      question: "What does tolerance mean?",
      answer:
        "Tolerance controls how far a bend can stray from a straight line before the tool keeps it. The units are degrees. The ground distance for a degree of longitude changes with latitude.",
    },
    {
      question: "How can I tell if I’ve simplified a line too much?",
      answer:
        "Compare the original and simplified lines at a sharp bend. If the new line cuts across a building or skips a turn you need, reduce the tolerance.",
    },
    {
      question: "Will adjacent areas still fit exactly?",
      answer:
        "Each feature is simplified independently with the Douglas–Peucker algorithm. Adjacent polygons may develop gaps or overlaps. Keep the original layer for measurements or shared administrative borders.",
    },
  ],
  "geojson-precision": [
    {
      question: "How many decimal places should I keep in GeoJSON?",
      answer:
        "For latitude, five decimal places give steps of about 1.1 meters and six give about 11 centimeters. Keep enough detail for your map. Extra digits can’t improve the accuracy of the original GPS reading.",
    },
    {
      question: "What’s the difference between rounding and simplifying?",
      answer:
        "Rounding shortens the numbers in each coordinate. Simplifying removes points along a line or boundary. If you want to keep the same number of positions, try rounding first.",
    },
    {
      question: "What does rounding to five decimal places look like?",
      answer:
        "At five decimal places, the first point on the example footpath changes from [-122.489234, 37.769212] to [-122.48923, 37.76921]. All eight points stay in the path.",
    },
    {
      question: "Is rounding enough to anonymize location data?",
      answer:
        "No. Nearby features, property values and the shape of a route may still identify a person. Inspect the result and remove sensitive attributes separately before publishing.",
    },
  ],
  "merge-geojson": [
    {
      question: "How do I combine multiple GeoJSON files?",
      answer:
        "Choose two or more files together or paste one GeoJSON object in each box. Features are appended in the order shown, with the properties and IDs from each source.",
    },
    {
      question: "Can I merge points, lines and polygons together?",
      answer:
        "Yes. A GeoJSON FeatureCollection can hold different types of shapes. If you plan to export a Shapefile later, keep a separate collection for each type.",
    },
    {
      question: "Does the order of the files matter?",
      answer:
        "The output follows the file order you see here. All features from the first file come before those from the second. Within each file, the original order stays the same.",
    },
    {
      question:
        "Does merging remove duplicate shapes or combine overlapping polygons?",
      answer:
        "No. Merging appends features. Overlaps, repeated shapes and duplicate IDs stay in the output so you can decide how to treat them.",
    },
  ],
  "geojson-property-editor": [
    {
      question: "How do I remove properties from GeoJSON?",
      answer:
        "Select the fields you want to share. To keep just the shapes, clear all the fields and leave out feature IDs too.",
    },
    {
      question: "Are feature IDs removed when I clear the fields?",
      answer:
        "Feature IDs are separate from properties. Leave out IDs as well if you don’t want someone to match the shapes back to the original records.",
    },
    {
      question: "How can I check which fields are still visible?",
      answer:
        "In the example, keep only condition. Open the result in the viewer and select the path. You’ll still see “Repair” and the shape of the path, even though you removed its name and year.",
    },
    {
      question: "Is it safe to share a map after I remove the names?",
      answer:
        "Removing names alone can still leave someone identifiable from their route or home address. Selected fields also keep their nested values. Inspect the new file carefully before sharing it.",
    },
  ],
  "join-csv-files": [
    {
      question: "How do I join two CSV files by ID?",
      answer:
        "Start with the table whose rows you want to keep. In the second table, each ID should appear only once. For a Mapperoni export, load the map layer first and form_responses.csv second. Select submission_id in both.",
    },
    {
      question: "Why didn’t two IDs that look alike match?",
      answer:
        "Check for lost leading zeros. A spreadsheet may change 0012 to 12. Import the ID columns as text and make sure both files use the same format before joining them.",
    },
    {
      question: "How do I check that the rows matched correctly?",
      answer:
        "The example tables list submissions in different orders. Match them by submission_id. Bus stop (003) has no match, so its priority and comment cells should be blank.",
    },
    {
      question: "What happens to unmatched rows?",
      answer:
        "Every row in the first table stays in the result. If an ID has no match, the new columns are blank. If the same ID appears twice in the lookup table, fix the duplicate before joining.",
    },
  ],
  "geojson-measurements": [
    {
      question: "How do I calculate polygon area and perimeter from GeoJSON?",
      answer:
        "Add a collection of routes or boundaries. Split polygons that cross the date line at 180° first. Choose units and check the totals before downloading the per-feature CSV. Polygon holes subtract from area and their edges contribute to perimeter.",
    },
    {
      question: "Do overlapping polygons count twice?",
      answer:
        "Yes. The total adds up the areas of the individual polygons. To measure the ground covered just once, dissolve overlapping boundaries in your GIS before calculating the area.",
    },
    {
      question: "What measurements do I get for points, lines and polygons?",
      answer:
        "The example footpath is about 862 m long. The meadow covers 29.3 hectares and has a perimeter of about 2,194 m. The picnic table is a point, so all three measurements are zero.",
    },
    {
      question: "How are distances measured?",
      answer:
        "Distances follow the curve of a spherical Earth and ignore changes in elevation. A trail up a steep hill can be longer than its length on the map.",
    },
  ],
  "geojson-bounding-box": [
    {
      question: "How do I get the bounding box of a GeoJSON file?",
      answer:
        "Paste or choose GeoJSON to see the bounding box over the original features. Switch the source layer off to inspect the extent alone. Copy the coordinates in west, south, east, north order or download the box as GeoJSON.",
    },
    {
      question: "Why is the bounding box bigger than my polygon?",
      answer:
        "The box extends to the farthest point in each direction. For a triangular or curved shape, it also includes the empty space between the boundary and the corners of the rectangle.",
    },
    {
      question: "What order are the four bounding box coordinates in?",
      answer:
        "West, south, east, north. In the example, [-122.489234, 37.769] is the southwest corner and [-122.48, 37.774] is the northeast corner.",
    },
    {
      question: "Why does my bounding box stretch across the world?",
      answer:
        "The calculation uses minimum and maximum longitude. A layer on both sides of the date line may have a nearly global box. Single points and perfectly horizontal or vertical extents have no area.",
    },
  ],
  "count-points-in-polygons": [
    {
      question: "How do I count points inside each polygon?",
      answer:
        "Supply two GeoJSON layers, points first and polygons second. Split polygons at 180° if they cross the date line. The new count field lets you color the resulting polygons by the number of observations.",
    },
    {
      question: "Why do the counts add up to more points than I started with?",
      answer:
        "A point can belong to more than one polygon. Check for overlapping areas and points on shared edges. If you exclude boundary points, a point exactly on an edge may count in neither polygon.",
    },
    {
      question: "Where do I find the count in the result?",
      answer:
        "Each polygon gets a new property called point_count. In the example, the meadow has a count of 1 because it contains the picnic table but excludes the bus stop.",
    },
    {
      question: "How are points on the boundary treated?",
      answer:
        "Choose “Include points on boundaries” to count points on the edges. Leave it unchecked to count only points strictly inside each area. Points inside holes are excluded either way.",
    },
  ],
  "coordinate-converter": [
    {
      question: "How do I convert GPS coordinates to decimal degrees?",
      answer:
        "Choose the format your coordinates are in and enter the location. For UTM, include the zone and hemisphere. Look for the decimal degrees result and copy the latitude and longitude.",
    },
    {
      question: "How do I enter west or south coordinates?",
      answer:
        "Use a minus sign for west or south in decimal degrees. In degrees, minutes and seconds, you can use W or S. For example, 73° 30′ W is −73.5°.",
    },
    {
      question: "Does latitude or longitude come first in GeoJSON?",
      answer:
        "52° 12′ 18″ N and 0° 7′ 8.4″ W convert to 52.205, -0.119 in latitude, longitude order. GeoJSON expects longitude first, so the same point is [-0.119, 52.205].",
    },
    {
      question: "Why is a coordinate format unavailable near the poles?",
      answer:
        "UTM covers 80° south to 84° north. Web Mercator web tiles reach roughly 85.0511° in either direction. Outside those limits use geographic coordinates.",
    },
  ],
  "distance-calculator": [
    {
      question:
        "How do I find the distance and bearing between two coordinates?",
      answer:
        "Enter each location as latitude and longitude in decimal degrees. Use a minus sign for west and south. The initial bearing is the direction you’d face at the start, measured clockwise from true north.",
    },
    {
      question: "What’s the midpoint between two GPS locations?",
      answer:
        "It’s the point halfway along the shortest path over the globe. Averaging the two longitudes can give the wrong answer, especially when the route crosses the date line.",
    },
    {
      question: "How far is Cambridge from Paris in a straight line?",
      answer:
        "Enter 52.205, 0.119 for Cambridge and 48.857, 2.351 for Paris. The cities are about 404 km apart as the crow flies. The initial bearing is about 156°, roughly south-southeast.",
    },
    {
      question: "Why is the driving distance longer?",
      answer:
        "This measures the shortest path over a spherical Earth. A driving route follows roads and has to go around obstacles. Use a route planner for driving directions or travel times.",
    },
  ],
  "radius-map-generator": [
    {
      question: "How do I draw a circle of a given radius on a map?",
      answer:
        "Enter the center, choose a radius and unit, and set the number of segments. More segments make a smoother boundary and increase the file size. Save the polygon for use as a reference layer.",
    },
    {
      question: "Does a 10 km radius mean a 10 km drive?",
      answer:
        "The radius measures distance directly from the center. A place inside the circle can be more than 10 km away by road, especially if you need to cross a river or go around a hill.",
    },
    {
      question: "How can I count locations within 5 km of a point?",
      answer:
        "Download the circle as GeoJSON. In Count points in polygons, use your locations as the first layer and the circle as the second. The count tells you how many locations fall within 5 km of the center.",
    },
    {
      question: "What happens at the international date line?",
      answer:
        "A circle crossing 180° longitude is split into a MultiPolygon. Circles that reach a pole are outside the supported range. The boundary represents equal spherical distance from the center.",
    },
  ],
  "geohash-converter": [
    {
      question: "How do I convert a geohash to latitude and longitude?",
      answer:
        "Enter the geohash to see the latitude and longitude of the cell center. You can also download the cell boundary as GeoJSON. To go the other way, enter coordinates and choose the length of the geohash.",
    },
    {
      question:
        "Can I tell whether two places are close by comparing geohashes?",
      answer:
        "A long shared prefix puts both places in the same small cell. But two neighbors on opposite sides of a cell boundary can have very different hashes. Use their coordinates to measure the distance.",
    },
    {
      question: "How precise is a four-character geohash?",
      answer:
        "Decode 9qqj to get a cell centered near 36.12305, -115.13672. Look at the bounds to see how far the original location could be from that center.",
    },
    {
      question: "Why does decoding change the coordinates?",
      answer:
        "A geohash identifies a rectangular cell. Decoding returns its center. Longer hashes narrow the range of locations inside the cell, and the width in meters depends on latitude.",
    },
  ],
  "map-tile-calculator": [
    {
      question: "How do I find the map tile for a location?",
      answer:
        "Choose a zoom level and provide either a location or a tile address. Copy the tile coordinates or download the footprint to check which area is covered.",
    },
    {
      question: "What happens to a tile when I zoom in one level?",
      answer:
        "Each tile splits into four smaller tiles. The same location gets a new tile address, so keep the zoom level with the X and Y numbers.",
    },
    {
      question: "How do I convert an XYZ row to a TMS row?",
      answer:
        "Subtract the XYZ row from the highest row number at that zoom level (2ᶻ − 1). At zoom 18, XYZ row 103246 becomes TMS row 262143 − 103246 = 158897.",
    },
    {
      question: "How do XYZ and TMS differ?",
      answer:
        "XYZ counts rows from the north and TMS counts from the south. Row zero is at the top in XYZ and at the bottom in TMS. The column number stays the same.",
    },
  ],
  "map-scale-calculator": [
    {
      question: "How do I calculate the scale of a map?",
      answer:
        "Measure a distance on the printed map and enter the real distance it represents. For example, if 4 centimeters on paper cover 1 kilometer on the ground, the scale is 1:25,000.",
    },
    {
      question: "Does a larger scale show more detail?",
      answer:
        "Yes, for the same paper size. At 1:10,000 a centimeter covers 100 meters. At 1:50,000 it covers 500 meters. The first map gives you more room to show detail.",
    },
    {
      question: "What does a map scale of 1:24,000 mean?",
      answer:
        "One inch on this map represents 24,000 inches on the ground. That’s 2,000 feet. If you measure 2.5 inches along a route, the route is 5,000 feet long.",
    },
    {
      question: "Why does my printed scale differ?",
      answer:
        "Printing with fit to page can resize a map. Measure a known scale bar on the actual paper, then use the ground distance it represents to calculate the effective ratio.",
    },
  ],
  "sample-size-calculator": [
    {
      question: "How do I work out how many survey responses I need?",
      answer:
        "Choose a confidence level and the largest margin of error you can accept. Enter the share of people you expect to choose an answer, or use 50% if you’re unsure. If you know the size of the population, include it too.",
    },
    {
      question: "Why use 50% if I don’t know how people will answer?",
      answer:
        "An even split gives the most uncertainty for a yes or no question. Using 50% gives the largest sample size for your chosen margin of error and confidence level.",
    },
    {
      question: "How many people should I survey in a population of 1,000?",
      answer:
        "For 95% confidence and a margin of ±5 percentage points, use 50% as your estimate if you’re unsure. You’ll need 278 responses from a group of 1,000. Leave the population blank and the target rises to 385.",
    },
    {
      question: "Does this work for an open community survey?",
      answer:
        "The formula assumes simple random sampling. A link that anyone can answer attracts a self-selected group. Use this result as a planning benchmark and describe how you recruited participants.",
    },
  ],
  "margin-of-error-calculator": [
    {
      question: "How do I calculate the margin of error for a survey?",
      answer:
        "Enter the number of respondents who answered the question and their observed percentage. Select a confidence level. If the sample was drawn without replacement from a known population, include that size.",
    },
    {
      question: "What does a margin of error of 3 percentage points mean?",
      answer:
        "If 60% chose an answer, a margin of ±3 percentage points gives a range from 57% to 63% at the selected confidence level. It describes sampling uncertainty. It can’t correct for a group missing from the sample.",
    },
    {
      question: "What can I learn from a survey of 20 people?",
      answer:
        "If 2 of 20 people chose an answer, enter 10% and 20 responses. With 95% confidence and no population correction, the interval runs from about 2.8% to 30.1%. That wide range reflects how little data you have.",
    },
    {
      question: "Should I count each map pin as a response?",
      answer:
        "Use the number of independently sampled people for an estimate about people. One person can place several pins. A margin of error does not account for nonresponse, selection bias or clustered observations.",
    },
  ],
  "survey-response-rate-calculator": [
    {
      question: "How do I calculate my survey response rate?",
      answer:
        "Divide completed surveys by the number of eligible people you invited, then multiply by 100. Count each person once and leave out partial responses.",
    },
    {
      question: "Should I count reminder emails as new invitations?",
      answer:
        "Count each eligible person once. If you invited 100 people and sent 40 reminders to the same group, you still have 100 invitees. With 25 completed surveys, your response rate is 25%.",
    },
    {
      question: "How many invitations do I need for 300 responses?",
      answer:
        "If 180 of 800 people completed your last survey, your response rate was 22.5%. To get 300 responses at the same rate, plan to invite 1,334 people.",
    },
    {
      question: "Can I use page views as invitations?",
      answer:
        "One person can visit the page several times. Count each person you invited once. If anyone could take the survey, you can report the percentage of people who started it and went on to finish.",
    },
  ],
} satisfies Record<Slug, { question: string; answer: string }[]>;
