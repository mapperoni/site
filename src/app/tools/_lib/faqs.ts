import type { Slug } from "./catalog.ts";

type ToolLink = { slug: Slug; label: string };
type FAQ = { question: string; answer: string | (string | ToolLink)[] };

// Both the question and the answer should make sense when quoted on their own.
export const faqs: Record<Slug, FAQ[]> = {
  "geotiff-viewer": [
    {
      question: "How do I open a GeoTIFF on a map?",
      answer:
        "Open a .tif or .tiff file in Mapperoni’s GeoTIFF viewer. The map zooms to the area covered by the image. Choose “Fit all” to return to that view after zooming in.",
    },
    {
      question: "What’s the difference between a TIFF and a GeoTIFF?",
      answer:
        "A TIFF stores an image. A GeoTIFF also carries geographic information that tells mapping software where the image belongs and how much ground each pixel covers.",
    },
    {
      question:
        "How can I check whether a GeoTIFF lines up with satellite imagery?",
      answer:
        "Open the GeoTIFF in Mapperoni’s viewer, choose Satellite and lower the image opacity. Compare landmarks near opposite edges of the image. A small error in rotation or scale is easier to spot over a long distance.",
    },
    {
      question: "Why does my GeoTIFF appear as an image without a map?",
      answer: [
        "A GeoTIFF viewer needs both a supported coordinate reference system and a way to locate the pixels on the ground. Check the file in the ",
        {
          slug: "geotiff-metadata-viewer",
          label: "GeoTIFF metadata viewer",
        },
        " for missing or conflicting information.",
      ],
    },
  ],
  "geotiff-optimizer": [
    {
      question: "How do I prepare a GeoTIFF for Mapperoni?",
      answer:
        "Open your file in the GeoTIFF optimizer and review the proposed changes. Choose “Optimize GeoTIFF” to create a north-up Web Mercator image. Check the final dimensions and file size before downloading.",
    },
    {
      question: "Should I compress or optimize my GeoTIFF?",
      answer: [
        "Use the ",
        {
          slug: "geotiff-compressor",
          label: "GeoTIFF compressor",
        },
        " to reduce file size while preserving pixel values. Use the optimizer to make a display layer for Mapperoni. It can change the projection, color depth and resolution to meet upload limits.",
      ],
    },
    {
      question: "Why won’t Mapperoni accept a GeoTIFF under 10 MB?",
      answer:
        "Mapperoni also limits GeoTIFF uploads to 4,096 pixels per side and 4,194,304 pixels in total. A 6,000 × 3,000 image exceeds both limits even if it takes up only 8 MB on disk.",
    },
    {
      question: "Can I use an optimized GeoTIFF for elevation analysis?",
      answer:
        "Keep the original GeoTIFF for elevation analysis. Mapperoni’s optimizer converts measurements to 8-bit display colors. A shade of gray in the optimized image won’t tell you the original elevation.",
    },
  ],
  "image-georeferencer": [
    {
      question: "How do I turn a PNG or JPEG into a GeoTIFF?",
      answer:
        "Open your PNG or JPEG in the image georeferencer. Find the area on the map, zoom in and choose “Place image here”. Drag, resize and rotate the image to match the map, then choose “Download GeoTIFF”.",
    },
    {
      question:
        "Does the image georeferencer include the basemap in my GeoTIFF?",
      answer:
        "The image georeferencer exports only your image and its geographic placement. The opacity slider affects the preview, so you can turn it down without making the downloaded image faint.",
    },
    {
      question: "How do I line up a scanned map with a basemap?",
      answer:
        "To align a scanned map, lower its opacity and pick two landmarks far apart that you can see on both maps. Match the first landmark, then adjust the rotation and size until both line up.",
    },
    {
      question: "Why does my scanned map line up in one place but not another?",
      answer:
        "A paper map can stretch or warp during scanning. If resizing and rotating the scan still leave parts out of place, use a GIS that can correct distortion using several known locations, called control points.",
    },
  ],
  "geotiff-metadata-viewer": [
    {
      question: "How do I find the coordinates of a GeoTIFF?",
      answer:
        "Open the GeoTIFF in the metadata viewer and look for WGS 84 bounds. The four values give the west, south, east and north edges in degrees. Source bounds use the file’s own units, which may be meters or feet.",
    },
    {
      question: "What does the EPSG code in a GeoTIFF mean?",
      answer:
        "An EPSG code identifies the coordinate reference system used to locate a GeoTIFF. For example, EPSG:4326 uses geographic coordinates in degrees. EPSG:3857 uses Web Mercator coordinates in meters.",
    },
    {
      question: "How do I tell how much ground a GeoTIFF pixel covers?",
      answer:
        "Check Pixel size and the units in the GeoTIFF metadata. A pixel size of 5 × 5 meters means each pixel covers 25 square meters on the grid. For grids in degrees, the ground distance across a pixel varies with latitude.",
    },
    {
      question: "What does NoData mean in a GeoTIFF?",
      answer:
        "NoData marks pixels where a GeoTIFF has no valid measurement. Check which value the file uses before interpreting the data. In an elevation map, zero may mean sea level rather than a missing reading.",
    },
  ],
  "geotiff-reprojector": [
    {
      question: "How do I change the projection of a GeoTIFF?",
      answer:
        "Open the GeoTIFF in the reprojector, choose a target coordinate reference system (CRS) and select a sampling method. To match another layer, look up its EPSG code and choose the same code as the target.",
    },
    {
      question: "Can I reproject a GeoTIFF by changing its EPSG code?",
      answer:
        "Changing a GeoTIFF’s EPSG code only changes how software interprets the coordinates. Reprojection calculates a new pixel grid. Edit the label alone only if the coordinates are already in the right system.",
    },
    {
      question: "Which UTM zone should I use for a GeoTIFF?",
      answer: [
        "Choose the UTM zone and hemisphere that cover your site. Enter a location near the center of the image in the ",
        {
          slug: "coordinate-converter",
          label: "coordinate converter",
        },
        " to find its zone. San Francisco, for example, is in zone 10N.",
      ],
    },
    {
      question:
        "Should I use nearest neighbor or bilinear sampling to reproject a GeoTIFF?",
      answer:
        "Use nearest neighbor for a GeoTIFF with categories such as land use. Averaging codes for forest and water could produce a third category. Bilinear sampling blends neighboring values and works well for photos.",
    },
  ],
  "geotiff-compressor": [
    {
      question:
        "How can I reduce the size of a GeoTIFF without losing quality?",
      answer:
        "Use lossless Deflate compression to shrink a GeoTIFF while preserving its pixel values. Choose “Compress GeoTIFF” in Mapperoni’s compressor and compare the two sizes before downloading.",
    },
    {
      question: "Does lossless GeoTIFF compression change the resolution?",
      answer:
        "Lossless GeoTIFF compression preserves the original pixel grid and coordinates. A 2,000 × 1,000 image still has two million pixels after compression.",
    },
    {
      question: "What kinds of GeoTIFFs compress well with Deflate?",
      answer:
        "Deflate works well on GeoTIFFs with many repeated values. A land use map might have thousands of neighboring pixels with the same code. In an aerial photo, even a clear sky can vary from pixel to pixel.",
    },
    {
      question: "Why is my GeoTIFF larger after compression?",
      answer: [
        "A GeoTIFF may already use a compression method that works better for its pixels than Deflate. Keep the smaller original or try the ",
        {
          slug: "geotiff-optimizer",
          label: "GeoTIFF optimizer",
        },
        " if you can accept a lower resolution.",
      ],
    },
  ],
  "geotiff-to-png": [
    {
      question: "How do I convert a GeoTIFF to PNG or JPEG?",
      answer:
        "Open the GeoTIFF in Mapperoni’s image converter, choose PNG or JPEG and select “Create image”. To use the image in a GIS, include the world and projection files and unzip the download.",
    },
    {
      question:
        "What do the .pgw, .jgw and .prj files in a GeoTIFF conversion do?",
      answer:
        "A world file (.pgw for PNG or .jgw for JPEG) records pixel size, rotation and position. The .prj file identifies the coordinate system. Keep the three files together so a GIS can place the image.",
    },
    {
      question: "Should I convert my GeoTIFF to PNG or JPEG?",
      answer:
        "Choose PNG to keep the transparent areas of a GeoTIFF. JPEG fills those areas with a solid color. If you’re using JPEG for a report, choose a background that matches the page.",
    },
    {
      question:
        "Can I recover GeoTIFF measurements from a converted PNG or JPEG?",
      answer:
        "A PNG or JPEG exported from a GeoTIFF stores display colors. A gray pixel in an elevation image won’t tell you its exact height. Keep the original GeoTIFF for analysis.",
    },
  ],
  "geotiff-cropper": [
    {
      question: "How do I crop a GeoTIFF to a smaller area?",
      answer:
        "Open the GeoTIFF in the cropper and drag a rectangle over the area to keep. To move the map first, choose “Pan map”, then “Draw crop”. Select “Crop GeoTIFF” to prepare the download.",
    },
    {
      question: "Does a cropped GeoTIFF keep its coordinates?",
      answer:
        "Cropping a GeoTIFF updates the coordinates of the top left corner so the pixels you keep stay in the same place. The coordinate system and pixel size stay the same.",
    },
    {
      question: "Does map zoom affect the resolution of a cropped GeoTIFF?",
      answer:
        "The GeoTIFF cropper copies pixels from the original file. Zoom in to position the edges more precisely without changing the resolution of the download.",
    },
    {
      question: "Why is my cropped GeoTIFF larger than the rectangle I drew?",
      answer:
        "The GeoTIFF cropper includes whole pixels along the edges of your selection. If the original image is rotated, the smallest rectangle on its pixel grid that covers your selection may also include areas outside it.",
    },
  ],
  "geotiff-to-geojson": [
    {
      question: "How do I get a GeoJSON boundary from a GeoTIFF?",
      answer:
        "Open the GeoTIFF in Mapperoni’s GeoTIFF to GeoJSON converter and choose “Create GeoJSON”. The result is a polygon that follows the image edges in WGS 84 longitude and latitude.",
    },
    {
      question:
        "Why does a GeoTIFF footprint have more than four coordinates in GeoJSON?",
      answer:
        "A straight GeoTIFF edge can curve when converted to longitude and latitude. The GeoJSON boundary includes extra points along each edge to follow that curve.",
    },
    {
      question: "How can I map the coverage of several GeoTIFFs?",
      answer: [
        "Convert each GeoTIFF to a GeoJSON footprint, then ",
        {
          slug: "merge-geojson",
          label: "merge the GeoJSON files",
        },
        " into a single layer. Open the layer in the ",
        {
          slug: "geojson-viewer",
          label: "GeoJSON viewer",
        },
        " to find gaps and overlaps without loading the images.",
      ],
    },
    {
      question: "Does converting GeoTIFF to GeoJSON trace buildings or roads?",
      answer:
        "Mapperoni’s GeoTIFF to GeoJSON converter outlines the entire image, including transparent margins and NoData areas. To turn roads or buildings into individual features, trace them in a GIS.",
    },
  ],
  "geotiff-to-kmz": [
    {
      question: "How can I open a GeoTIFF in Google Earth?",
      answer:
        "Convert the GeoTIFF to KMZ and open the downloaded file in Google Earth. The KMZ includes the image and the coordinates Google Earth needs to place it as a ground overlay.",
    },
    {
      question: "What’s the difference between KML and KMZ?",
      answer:
        "KML tells Google Earth what to draw and where. KMZ is a ZIP archive that can hold a KML document and supporting files such as a map image.",
    },
    {
      question: "How can I check a GeoTIFF overlay’s position in Google Earth?",
      answer:
        "Lower the GeoTIFF overlay’s opacity in Google Earth and compare landmarks near the edges with the imagery underneath. For a quick test, convert Mapperoni’s sample GeoTIFF to KMZ. The center of the rings should fall near San Francisco’s Ferry Building.",
    },
    {
      question: "Do I need to share the original GeoTIFF with a KMZ overlay?",
      answer:
        "Mapperoni’s KMZ export contains its own copy of the map image. Send the KMZ alone for viewing in Google Earth. Share the GeoTIFF separately if someone needs the original raster data.",
    },
  ],
  "geotiff-merger": [
    {
      question: "How do I merge several GeoTIFFs into one file?",
      answer:
        "Select the GeoTIFFs together in the merger. Choose whether the first or last file takes priority where images overlap, check the preview and select “Merge GeoTIFFs”.",
    },
    {
      question: "What happens to gaps between merged GeoTIFFs?",
      answer:
        "Gaps in a GeoTIFF mosaic stay transparent. The output covers the full rectangle around all the images, so two small images far apart can produce a very large file.",
    },
    {
      question: "How do I control which GeoTIFF appears on top in a mosaic?",
      answer:
        "Use Overlap priority in the GeoTIFF merger. For example, if the last file contains a newer survey, choose “Last file on top”. Transparent pixels still let the image below show through.",
    },
    {
      question: "Why won’t GeoTIFFs with the same EPSG code merge?",
      answer: [
        "Matching EPSG codes tell you that two GeoTIFFs use the same coordinate system. Their pixel grids, bands and data types also need to match. Compare pixel sizes and origins in the ",
        {
          slug: "geotiff-metadata-viewer",
          label: "GeoTIFF metadata viewer",
        },
        " before aligning the grids in a GIS.",
      ],
    },
  ],
  "csv-to-geojson": [
    {
      question: "How do I convert a spreadsheet to GeoJSON?",
      answer:
        "Save your spreadsheet as a UTF-8 CSV and open it in the CSV to GeoJSON converter. Select the latitude and longitude columns, or choose an existing GeoJSON geometry column if your rows describe shapes.",
    },
    {
      question: "Which CSV columns do I need to create GeoJSON points?",
      answer:
        "To create GeoJSON points from a CSV, give each row a latitude and longitude in decimal degrees. A latitude of 37.77 and longitude of −122.48 put a point in San Francisco. Other columns become properties of the point.",
    },
    {
      question: "How can I turn a CSV into a Shapefile for QGIS?",
      answer: [
        "Convert the CSV to GeoJSON first, then use the ",
        {
          slug: "geojson-to-shapefile",
          label: "GeoJSON to Shapefile converter",
        },
        " to create a ZIP for QGIS. Keep the files together after unzipping so QGIS can read the points and their attributes.",
      ],
    },
    {
      question: "How do I convert a Mapperoni survey export to GeoJSON?",
      answer:
        "Unzip the Mapperoni survey export and open a map_layer CSV in the CSV to GeoJSON converter. Select geometry_geojson as the geometry column to keep the full shape associated with each survey record.",
    },
  ],
  "geojson-to-csv": [
    {
      question: "How do I open GeoJSON in Excel or Google Sheets?",
      answer:
        "Convert the GeoJSON file to CSV and import the CSV into Excel or Google Sheets. Each feature becomes a row and its properties become columns. Import IDs as text to keep leading zeros.",
    },
    {
      question: "How do I convert a CSV back to GeoJSON?",
      answer: [
        "You can convert CSV back to GeoJSON with our ",
        {
          slug: "csv-to-geojson",
          label: "CSV to GeoJSON converter",
        },
        ". Select geometry_geojson as the geometry column to preserve points, lines and polygons. If you only have point coordinates, select the latitude and longitude columns instead.",
      ],
    },
    {
      question:
        "How do I sort a CSV exported from GeoJSON without mixing up the shapes?",
      answer:
        "When sorting a GeoJSON export in a spreadsheet, select the whole table, including geometry_geojson. Sorting only the names or coordinates can pair a location with the wrong record.",
    },
    {
      question: "How are GeoJSON lines and polygons stored in a CSV file?",
      answer:
        "Mapperoni’s GeoJSON to CSV converter stores each line or polygon in a single geometry_geojson cell. The latitude and longitude columns stay blank for these shapes because one coordinate pair can only describe a point.",
    },
  ],
  "csv-to-kml": [
    {
      question: "How do I import spreadsheet locations into Google Earth?",
      answer:
        "Save your spreadsheet as a CSV and use Mapperoni’s CSV to KML converter to turn each location into a Google Earth placemark. Choose the coordinate and label columns, download the KML and open it in Google Earth.",
    },
    {
      question:
        "Why are my CSV locations in the wrong country in Google Earth?",
      answer: [
        "If Google Earth shows a CSV import in the wrong country, check for swapped latitude and longitude columns. West and south coordinates need negative signs. Use the ",
        {
          slug: "bulk-coordinate-converter",
          label: "bulk coordinate converter",
        },
        " if your spreadsheet uses degrees, minutes and seconds.",
      ],
    },
    {
      question: "How do I name Google Earth pins from a CSV column?",
      answer:
        "Choose the column containing the names as the label column in the CSV to KML converter. For example, select place to label a pin “Fountain” or submission_id to show its survey ID.",
    },
    {
      question: "Can I create a KML file from a CSV of street addresses?",
      answer:
        "Mapperoni’s CSV to KML converter needs coordinates or GeoJSON shapes. If your CSV only contains street addresses, use a geocoding service to add latitude and longitude before converting.",
    },
  ],
  "kml-to-csv": [
    {
      question: "How do I open a KML or KMZ file in Excel?",
      answer:
        "Convert the KML or KMZ file to CSV, then import the CSV into Excel. Set ID columns to text to keep leading zeros. Each map feature gets its own spreadsheet row.",
    },
    {
      question: "Can I convert KMZ to CSV without unzipping the file?",
      answer:
        "Mapperoni’s KML to CSV converter opens KMZ archives directly. If an archive contains several KML documents and you want a specific one, unzip it and select that KML file.",
    },
    {
      question: "Does KML to CSV conversion create a row for every coordinate?",
      answer:
        "The KML to CSV converter creates one row per feature. A pin and a meadow boundary take up two rows, even if the boundary has hundreds of coordinates.",
    },
    {
      question:
        "Where are KML line and polygon coordinates stored in a CSV export?",
      answer: [
        "The CSV export stores each KML path or polygon in the geometry_geojson column. The latitude and longitude columns are for single points. To map the full shapes again, use the ",
        {
          slug: "csv-to-geojson",
          label: "CSV to GeoJSON converter",
        },
        ".",
      ],
    },
  ],
  "bulk-coordinate-converter": [
    {
      question:
        "How do I convert GPS coordinates in a spreadsheet to decimal degrees?",
      answer:
        "Save your spreadsheet as a CSV and open it in the bulk coordinate converter. Select the original coordinate format and match the columns. The download includes latitude_dd and longitude_dd in decimal degrees.",
    },
    {
      question:
        "Does the bulk coordinate converter replace my original CSV columns?",
      answer:
        "The bulk coordinate converter keeps the original CSV columns and adds the converted coordinates alongside them. Compare a few rows before using the new columns in a map.",
    },
    {
      question:
        "Why do I need a zone and hemisphere to convert UTM coordinates?",
      answer:
        "UTM eastings and northings repeat across different zones. To locate each point, include the zone and hemisphere in one column, such as 10N, or use separate columns for the zone number and N or S.",
    },
    {
      question:
        "Why are some UTM or Web Mercator values blank after converting a CSV?",
      answer: [
        "The bulk coordinate converter leaves UTM values blank outside 80° S to 84° N and Web Mercator values blank beyond about 85.05° north or south. You can still map those rows using the decimal degree columns in the ",
        {
          slug: "csv-to-geojson",
          label: "CSV to GeoJSON converter",
        },
        ".",
      ],
    },
  ],
  "kml-to-geojson": [
    {
      question: "How do I convert KML or KMZ to GeoJSON?",
      answer: [
        "Open a KML or KMZ file in Mapperoni’s KML to GeoJSON converter. Download the GeoJSON or open it in the ",
        {
          slug: "geojson-viewer",
          label: "GeoJSON viewer",
        },
        " to check the placemarks, paths and boundaries.",
      ],
    },
    {
      question: "Will converting KML to GeoJSON preserve Google Earth styling?",
      answer:
        "KML to GeoJSON conversion preserves the locations and shapes of placemarks. Your map app decides how to draw them. Keep the KML if you need Google Earth icons, tours or 3D views.",
    },
    {
      question: "Can I convert a KMZ archive to GeoJSON without extracting it?",
      answer:
        "The KML to GeoJSON converter reads KMZ archives directly. If the archive contains several KML files, it looks for doc.kml at the top level. Unzip the archive to select another KML document.",
    },
    {
      question:
        "Why are linked layers missing after converting KML to GeoJSON?",
      answer:
        "Mapperoni’s KML to GeoJSON converter reads only the data inside your file. A KML network link points to another document. Download that document separately and convert it to include its features.",
    },
  ],
  "geojson-to-kml": [
    {
      question: "How do I open GeoJSON in Google Earth?",
      answer: [
        "Convert GeoJSON to KML and open the downloaded KML file in Google Earth. To check the placemarks in a browser first, use the ",
        {
          slug: "kml-viewer",
          label: "KML viewer",
        },
        ".",
      ],
    },
    {
      question:
        "Why are my GeoJSON features misplaced in Google Earth after KML conversion?",
      answer:
        "Check the GeoJSON coordinates before converting to KML. GeoJSON expects WGS 84 longitude first, then latitude. A point in San Francisco might read [-122.48, 37.77]. If your layer uses meters, reproject it to WGS 84 first.",
    },
    {
      question:
        "How do I name Google Earth placemarks when converting GeoJSON to KML?",
      answer:
        "The GeoJSON to KML converter uses the name property for Google Earth placemark labels. If your labels are in a property called title, rename it to name before converting.",
    },
    {
      question: "What happens to GeoJSON properties when I convert to KML?",
      answer: [
        "KML stores extra feature details as text. If you ",
        {
          slug: "kml-to-geojson",
          label: "convert KML back to GeoJSON",
        },
        ", numbers and nested properties may come back as strings. Keep the original GeoJSON when the data types matter.",
      ],
    },
  ],
  "shapefile-to-geojson": [
    {
      question: "Which files should I zip to convert a Shapefile to GeoJSON?",
      answer:
        "Zip one .shp file with the matching .dbf, .prj, .shx and .cpg files you have. Keep them in one folder with the same base name, such as roads.shp and roads.dbf. Open the ZIP in the Shapefile to GeoJSON converter.",
    },
    {
      question:
        "Why is my Shapefile in the wrong place after conversion to GeoJSON?",
      answer:
        "Check the Shapefile’s .prj file. It identifies the original coordinate system. Without it, the converter assumes WGS 84 longitude and latitude. If your coordinates use meters or feet, export a new copy with the correct projection included.",
    },
    {
      question: "How can I open a Shapefile in Excel?",
      answer: [
        "Convert the zipped Shapefile to GeoJSON, then use the ",
        {
          slug: "geojson-to-csv",
          label: "GeoJSON to CSV converter",
        },
        " to get a spreadsheet. Excel will show the feature attributes in columns and the geometry in a separate cell.",
      ],
    },
    {
      question:
        "What are the .shp, .dbf, .shx, .prj and .cpg files in a Shapefile?",
      answer:
        "The .shp file stores shapes, the .dbf stores attributes and the .shx indexes the shapes. The .prj describes the coordinate system and the .cpg tells software how to read text, including accented characters.",
    },
  ],
  "geojson-to-shapefile": [
    {
      question: "How do I convert GeoJSON to a Shapefile?",
      answer:
        "Open a 2D GeoJSON layer in the GeoJSON to Shapefile converter. Check the field names and download the ZIP. If your layer mixes points, lines and polygons, export each type separately.",
    },
    {
      question:
        "Which Shapefile do I open in QGIS or ArcGIS after converting GeoJSON?",
      answer:
        "Unzip the Shapefile download and open the .shp file in QGIS or ArcGIS. Keep the matching files in the same folder so the GIS can read the attributes, index, projection and text encoding.",
    },
    {
      question: "Why can’t I put points and polygons in the same Shapefile?",
      answer:
        "A Shapefile holds one geometry type. If a GeoJSON collection contains both survey pins and district boundaries, separate the points and polygons into two collections and convert each one to its own Shapefile.",
    },
    {
      question: "Why are GeoJSON property names shorter in a Shapefile?",
      answer:
        "Shapefile attribute names have a ten-character limit. For example, inspection_year can become inspection. When the converter shortens names, it includes the original and new names in fields.txt inside the ZIP.",
    },
  ],
  "gpx-to-geojson": [
    {
      question: "How do I convert a GPX track to GeoJSON?",
      answer:
        "Open a GPX file from your GPS device or activity app in the GPX to GeoJSON converter. The converter joins recorded track points into lines and keeps individual waypoints as separate points.",
    },
    {
      question: "What’s the difference between a GPX waypoint and a track?",
      answer:
        "A GPX waypoint marks one location, like a trailhead. A track records a sequence of locations along a route. On a map, a waypoint appears as a pin and a track appears as a line.",
    },
    {
      question: "How can I view a GPX track in Google Earth?",
      answer: [
        "Convert the GPX track to GeoJSON, then use the ",
        {
          slug: "geojson-to-kml",
          label: "GeoJSON to KML converter",
        },
        " to make a Google Earth file. Open the KML in Google Earth to see tracks as paths and waypoints as pins.",
      ],
    },
    {
      question: "Can sharing a GPX track reveal my home address?",
      answer: [
        "A GPX track can reveal where you live if the route starts or ends at home. Check the endpoints in the ",
        {
          slug: "geojson-viewer",
          label: "GeoJSON viewer",
        },
        " after conversion. Removing names and timestamps alone leaves the route visible.",
      ],
    },
  ],
  "geojson-to-gpx": [
    {
      question: "How do I make a GPX file from GeoJSON?",
      answer:
        "Open a GeoJSON layer of points or lines in the GeoJSON to GPX converter. Use the name property for labels. If you include elevation, put it after longitude and latitude in meters.",
    },
    {
      question: "Will a GPX track give me turn-by-turn directions?",
      answer:
        "A GPX track gives your device a line to follow. Turn-by-turn directions depend on the navigation app and the maps it uses.",
    },
    {
      question:
        "How do GeoJSON points and lines appear on a GPS device after GPX conversion?",
      answer:
        "The GeoJSON to GPX converter turns points into waypoints and lines into tracks. For example, a trailhead becomes a waypoint you can navigate to, while the trail becomes a track you can follow.",
    },
    {
      question: "Can I convert a GeoJSON polygon to a GPX track?",
      answer:
        "GPX has no area feature. To follow a GeoJSON polygon boundary on a GPS device, turn the outline into a line in your GIS before converting to GPX.",
    },
  ],
  "tcx-to-geojson": [
    {
      question: "How do I extract GPS coordinates from a TCX file?",
      answer: [
        "Open the TCX activity file in the TCX to GeoJSON converter. It joins recorded GPS positions into a line. Open the result in the ",
        {
          slug: "geojson-viewer",
          label: "GeoJSON viewer",
        },
        " to check the route.",
      ],
    },
    {
      question: "What’s the difference between TCX and GeoJSON?",
      answer:
        "TCX can store workout details such as lap times and heart rate. GeoJSON describes map features. Use the converted GeoJSON to map your route and keep the TCX for your training records.",
    },
    {
      question: "How do I convert a TCX activity to a GPX track?",
      answer: [
        "Convert the TCX file to GeoJSON first. Then use the ",
        {
          slug: "geojson-to-gpx",
          label: "GeoJSON to GPX converter",
        },
        " to save the route as a GPX track. The activity needs at least two recorded GPS positions.",
      ],
    },
    {
      question:
        "Why does my treadmill workout have no GPS route in the TCX file?",
      answer:
        "A treadmill workout can record time and distance in a TCX file without recording geographic positions. A map needs coordinates to draw the route. Try a TCX export from an outdoor activity recorded with GPS.",
    },
  ],
  "wkt-to-geojson": [
    {
      question: "How do I plot WKT on a map?",
      answer: [
        "Paste one complete WKT geometry per line into the WKT to GeoJSON converter. Choose “Open in GeoJSON viewer” to plot the shapes in the ",
        {
          slug: "geojson-viewer",
          label: "GeoJSON viewer",
        },
        ".",
      ],
    },
    {
      question: "What does WKT mean in GIS?",
      answer:
        "WKT stands for Well-Known Text. It describes a shape using a name and coordinates. POINT describes a single location, LINESTRING a path and POLYGON an area.",
    },
    {
      question:
        "Does longitude or latitude come first when converting WKT to GeoJSON?",
      answer:
        "For WKT in Mapperoni’s converter, enter WGS 84 longitude first. POINT (-73.9857 40.7484) is in New York. Swapping the two numbers puts the point in Antarctica.",
    },
    {
      question:
        "Which coordinate system does the WKT to GeoJSON converter accept?",
      answer:
        "Mapperoni’s WKT to GeoJSON converter expects WGS 84 coordinates in degrees and accepts SRID 4326. If your coordinates use a projected grid, transform them to EPSG:4326 in your database or GIS first.",
    },
  ],
  "geojson-to-wkt": [
    {
      question: "How do I convert GeoJSON to WKT for a database?",
      answer:
        "Open or paste GeoJSON in the GeoJSON to WKT converter. Copy the Well-Known Text or download it as a text file. Each line describes one geometry in the original feature order.",
    },
    {
      question: "What does a GeoJSON LineString look like in WKT?",
      answer:
        "A GeoJSON LineString with coordinates [[1, 2], [3, 4]] becomes LINESTRING (1 2, 3 4) in WKT. Spaces separate the two numbers in a position and commas separate positions.",
    },
    {
      question:
        "How do I read longitude and latitude in a WKT point exported from GeoJSON?",
      answer:
        "A WKT point exported from GeoJSON lists longitude first. In POINT (-122.48327 37.77084), the negative longitude means west of Greenwich and the positive latitude means north of the equator.",
    },
    {
      question:
        "Does converting GeoJSON to WKT keep feature IDs and attributes?",
      answer: [
        "WKT describes geometry only. Keep the original GeoJSON for editing or use the ",
        {
          slug: "geojson-to-csv",
          label: "GeoJSON to CSV converter",
        },
        " to keep attributes and geometry together in a table.",
      ],
    },
  ],
  "topojson-to-geojson": [
    {
      question: "How do I convert TopoJSON to GeoJSON?",
      answer:
        "Open a TopoJSON file with geographic coordinates in Mapperoni’s TopoJSON to GeoJSON converter. The converter applies the file’s scale and offset and collects the features from all named objects in one GeoJSON file.",
    },
    {
      question: "What is an arc in TopoJSON?",
      answer:
        "A TopoJSON arc is a sequence of coordinates that shapes can share. Two districts on opposite sides of a river can use the same arc for their common border.",
    },
    {
      question: "Can I view a TopoJSON file in Google Earth?",
      answer: [
        "Convert TopoJSON to GeoJSON first, then use the ",
        {
          slug: "geojson-to-kml",
          label: "GeoJSON to KML converter",
        },
        " to create a file you can open in Google Earth.",
      ],
    },
    {
      question: "Why is my GeoJSON file larger than the original TopoJSON?",
      answer:
        "TopoJSON can store a shared boundary once. GeoJSON repeats the boundary coordinates for each neighboring polygon. That repetition can increase the file size, especially for maps with many adjoining districts.",
    },
  ],
  "geojson-to-topojson": [
    {
      question: "How do I create TopoJSON for a web map?",
      answer:
        "Open a GeoJSON collection in Mapperoni’s GeoJSON to TopoJSON converter. Include neighboring polygons in the same collection so the converter can find shared edges. The output stores the shapes in an object called layer.",
    },
    {
      question: "When should I use TopoJSON instead of GeoJSON?",
      answer:
        "TopoJSON can save space when many polygons share borders. GeoJSON is often easier to edit because each feature contains its own coordinates. Check which format your map library accepts.",
    },
    {
      question: "Does every feature need an arc in TopoJSON?",
      answer:
        "TopoJSON points store their positions directly. Lines and polygon boundaries use arcs. A map with a single point, a path and a simple polygon can therefore have three features but just two arcs.",
    },
    {
      question:
        "Does converting GeoJSON to TopoJSON simplify polygon boundaries?",
      answer: [
        "Converting GeoJSON to TopoJSON shares matching edges without removing detail. The ",
        {
          slug: "geojson-simplifier",
          label: "GeoJSON simplifier",
        },
        " can reduce the number of points, but simplifying adjacent polygons independently can leave gaps between them.",
      ],
    },
  ],
  "polyline-encoder-decoder": [
    {
      question: "How do I decode a Google Maps polyline?",
      answer: [
        "Paste the encoded Google Maps polyline into the polyline decoder without surrounding quotes. Choose the correct precision, then decode it to GeoJSON. Check the route on a map with the ",
        {
          slug: "geojson-viewer",
          label: "GeoJSON viewer",
        },
        ".",
      ],
    },
    {
      question: "Can I turn a GeoJSON route into an encoded polyline?",
      answer:
        "To encode a GeoJSON route, paste a LineString into the polyline encoder and choose the precision your app expects. Copy the resulting string into the app.",
    },
    {
      question: "Should I decode a polyline with five or six decimal places?",
      answer:
        "Use five decimal places for polyline and six for polyline6. Check which format the route provider uses. Decoding a five-decimal route with six makes each coordinate ten times too small.",
    },
    {
      question: "Does an encoded polyline keep elevation and timestamps?",
      answer:
        "Mapperoni’s polyline encoder stores the path as pairs of latitude and longitude values. Keep the original route file if you need elevation, names or timestamps.",
    },
  ],
  "kml-viewer": [
    {
      question: "How do I open a KML file without Google Earth?",
      answer:
        "Open a KML or KMZ file in Mapperoni’s browser-based KML viewer, or paste KML text and choose “View on map”. Select a placemark to see its details.",
    },
    {
      question:
        "Why does a KML file look different in a browser than in Google Earth?",
      answer:
        "Mapperoni’s KML viewer draws points, paths and areas in 2D. Use Google Earth for tours, terrain and 3D models. If the map is empty, the KML may link to a separate file. Download the linked data and open it directly.",
    },
    {
      question: "How do I find a placemark by name in a KML file?",
      answer:
        "Open the KML file in Mapperoni’s viewer and type the placemark name into the table search. Select a matching row to zoom to its location and see its details.",
    },
    {
      question: "Can I view a KMZ file on a map without unzipping it?",
      answer:
        "Mapperoni’s KML viewer opens KMZ archives directly in your browser. If an archive contains several KML files, the viewer uses doc.kml at the top level. Extract another KML file to view it separately.",
    },
  ],
  "geojson-viewer": [
    {
      question: "How do I view GeoJSON on a map?",
      answer:
        "Open a file or paste GeoJSON into Mapperoni’s GeoJSON viewer. Click a shape to see its properties, or select a table row to zoom to that feature. Choose “Save PNG” on the default map to download the current view.",
    },
    {
      question: "What does a GeoJSON feature contain?",
      answer:
        "A GeoJSON feature pairs a shape with details about it. For example, a path can have a line for its geometry and properties for its name, condition and inspection year.",
    },
    {
      question: "How do I find GeoJSON features by a property value?",
      answer:
        "Use the table search in the GeoJSON viewer to find a value across properties. For example, search for “Repair” to find paths with that condition. Select a matching row to see the path on the map.",
    },
    {
      question:
        "Does Mapperoni upload my GeoJSON file when I view it on a map?",
      answer:
        "Mapperoni’s GeoJSON viewer reads your file in your browser. The default map uses local outlines. If you switch to Streets or Satellite, Mapbox receives your IP address and requests for the area in view. Your file stays on your device.",
    },
  ],
  "geojson-validator": [
    {
      question: "How do I check a GeoJSON file for errors?",
      answer:
        "Paste your GeoJSON into the validator and run the check. If an error points to a feature or coordinate, edit that part and try again. Choose indented output to make the structure easier to read.",
    },
    {
      question: "Why can a valid JSON file fail GeoJSON validation?",
      answer:
        "Valid JSON follows the syntax rules for text and numbers. GeoJSON adds rules for map features. For example, a LineString with just one position can be valid JSON, but GeoJSON requires at least two positions to form a line.",
    },
    {
      question: "How do I fix an unclosed polygon ring in GeoJSON?",
      answer:
        "A GeoJSON polygon ring must end with exactly the same position it starts with. Copy the first coordinate pair to the end of the ring, keeping every decimal place. Check any holes in the polygon too.",
    },
    {
      question: "Does the GeoJSON validator detect self-intersecting polygons?",
      answer:
        "A polygon with crossing edges can pass Mapperoni’s GeoJSON validator. The validator checks coordinate ranges, minimum point counts and whether rings close. Use a GIS geometry checker to find self-intersections.",
    },
  ],
  "geojson-simplifier": [
    {
      question: "How can I reduce the size of a GeoJSON file?",
      answer: [
        "Use the GeoJSON simplifier to remove points along paths and boundaries. Start with a small tolerance and compare the file sizes. To shorten coordinate values while keeping the same number of points, try ",
        {
          slug: "geojson-precision",
          label: "rounding GeoJSON coordinates",
        },
        ".",
      ],
    },
    {
      question: "What does tolerance mean when simplifying GeoJSON?",
      answer:
        "The GeoJSON simplifier uses tolerance to decide which bends to keep. A higher tolerance lets it remove more points. The units are degrees, so the ground distance for a degree of longitude varies with latitude.",
    },
    {
      question: "How can I tell if I’ve simplified a GeoJSON line too much?",
      answer:
        "Compare the original and simplified GeoJSON at a sharp bend. If the new line cuts across a building or skips a turn you need, lower the tolerance. Check the result at the zoom level people will use.",
    },
    {
      question:
        "Can simplifying GeoJSON create gaps between neighboring polygons?",
      answer:
        "Simplifying GeoJSON polygons separately can create gaps or overlaps along a shared border. If boundaries must match exactly, use a GIS tool that simplifies shared edges together.",
    },
  ],
  "geojson-precision": [
    {
      question: "How many decimal places should I keep in GeoJSON?",
      answer:
        "For GeoJSON latitude, five decimal places give steps of about 1.1 meters and six give about 11 centimeters. Choose the precision your map needs. Extra digits can’t improve the accuracy of the original GPS reading.",
    },
    {
      question:
        "What’s the difference between rounding and simplifying GeoJSON?",
      answer: [
        "Rounding GeoJSON shortens the numbers in each coordinate. The ",
        {
          slug: "geojson-simplifier",
          label: "GeoJSON simplifier",
        },
        " removes points along a line or boundary. Try rounding first if you need to keep every position.",
      ],
    },
    {
      question:
        "What happens when I round GeoJSON coordinates to five decimal places?",
      answer:
        "Rounding the GeoJSON position [-122.489234, 37.769212] to five decimal places gives [-122.48923, 37.76921]. The point shifts slightly, so check whether the change matters at your map scale.",
    },
    {
      question:
        "Does rounding GeoJSON coordinates make location data anonymous?",
      answer: [
        "Rounded GeoJSON coordinates can still identify a home or a familiar route. Check the shapes as well as the attributes. You can ",
        {
          slug: "geojson-property-editor",
          label: "remove sensitive GeoJSON properties",
        },
        " before sharing a copy.",
      ],
    },
  ],
  "merge-geojson": [
    {
      question: "How do I combine multiple GeoJSON files?",
      answer:
        "Choose multiple files in Mapperoni’s GeoJSON merger or paste one GeoJSON object in each box. The download combines the features in one FeatureCollection and keeps their properties and IDs.",
    },
    {
      question: "Can I merge GeoJSON points, lines and polygons into one file?",
      answer: [
        "A GeoJSON FeatureCollection can hold different types of shapes. If you plan to ",
        {
          slug: "geojson-to-shapefile",
          label: "convert GeoJSON to a Shapefile",
        },
        " later, keep separate collections for points, lines and polygons.",
      ],
    },
    {
      question: "Does merging GeoJSON files change the order of features?",
      answer:
        "The GeoJSON merger appends features in the file order shown on screen. All features from the first file come before the second file’s features. Within each file, the original order stays the same.",
    },
    {
      question:
        "Does merging GeoJSON remove duplicates or dissolve overlapping polygons?",
      answer:
        "The GeoJSON merger keeps repeated features, duplicate IDs and overlapping polygons. To create a single boundary around overlapping areas, use a dissolve operation in a GIS.",
    },
  ],
  "geojson-property-editor": [
    {
      question: "How do I remove properties from GeoJSON?",
      answer:
        "Open your GeoJSON in the property editor and select only the fields you want to keep. For a copy containing just the shapes, clear the property selection and leave out feature IDs too.",
    },
    {
      question: "Does removing GeoJSON properties also remove feature IDs?",
      answer:
        "GeoJSON stores the feature ID separately from the properties object. Clear “Keep feature IDs” in the property editor to remove those IDs. An ID stored as a property needs to be deselected separately.",
    },
    {
      question: "How do I check which properties remain in edited GeoJSON?",
      answer: [
        "Open the edited file in the ",
        {
          slug: "geojson-viewer",
          label: "GeoJSON viewer",
        },
        " and check the table. Select several features to inspect their properties, especially if some records have extra fields or nested values.",
      ],
    },
    {
      question: "Does removing names from GeoJSON make a map safe to share?",
      answer:
        "Removing names from GeoJSON can still leave someone identifiable by their home location or route. Review the coordinates, feature IDs and any details inside the fields you keep before sharing the file.",
    },
  ],
  "join-csv-files": [
    {
      question: "How do I join two CSV files by ID?",
      answer:
        "To join two CSV files, load the table whose rows you want to keep first. Choose an ID column in each file. The second table should have one row per ID. For Mapperoni survey exports, match the map layer to form_responses.csv using submission_id.",
    },
    {
      question: "Why don’t matching IDs join correctly in two CSV files?",
      answer:
        "A CSV join treats 0012 and 12 as different IDs. Check whether your spreadsheet dropped leading zeros. Import both ID columns as text and make sure the values use the same format before joining.",
    },
    {
      question: "How do I check whether a CSV join matched the right rows?",
      answer:
        "Check the joined CSV against a few IDs you know. Find each ID in the second file and compare its values with the new columns in the result. The original row numbers can differ because the join matches IDs.",
    },
    {
      question: "What happens to unmatched rows in a CSV left join?",
      answer:
        "A CSV left join keeps every row in the first table. If an ID has no match in the second table, the new cells stay blank. Rows found only in the second table don’t appear in the result.",
    },
  ],
  "geojson-measurements": [
    {
      question: "How do I calculate polygon area and perimeter from GeoJSON?",
      answer:
        "Open a GeoJSON layer in the measurement tool, choose units and download the CSV. Each polygon gets its own area and perimeter. Holes reduce the area, but their edges contribute to the perimeter.",
    },
    {
      question:
        "Do overlapping GeoJSON polygons count twice in the total area?",
      answer:
        "The GeoJSON measurement tool adds the areas of individual polygons. Ground shared by two polygons counts twice. To count it once, dissolve the overlapping boundaries in a GIS before measuring.",
    },
    {
      question:
        "Which measurements are available for GeoJSON points, lines and polygons?",
      answer:
        "GeoJSON lines have a length, while polygons have an area and a perimeter. A single point has none of those dimensions, so its row shows zero for all three measurements.",
    },
    {
      question: "How does Mapperoni measure distances along GeoJSON lines?",
      answer:
        "Mapperoni adds up the distances between consecutive GeoJSON positions along the curve of a spherical Earth. The calculation ignores elevation, so a steep trail can be longer than its length on the map.",
    },
  ],
  "geojson-bounding-box": [
    {
      question: "How do I get the bounding box of a GeoJSON file?",
      answer:
        "Open or paste GeoJSON in the bounding box tool. Copy the four coordinates or download the rectangle as GeoJSON. Hide the source layer to see just the box.",
    },
    {
      question:
        "Why does a GeoJSON bounding box cover more area than the polygon?",
      answer:
        "A GeoJSON bounding box extends to the farthest point in each direction. For a triangular or curved shape, the rectangle includes empty space between the boundary and the corners.",
    },
    {
      question: "What order are GeoJSON bounding box coordinates in?",
      answer:
        "A two-dimensional GeoJSON bounding box lists west, south, east and north. In [-122.49, 37.76, -122.47, 37.78], the first two numbers locate the southwest corner and the last two locate the northeast corner.",
    },
    {
      question:
        "Why does a GeoJSON bounding box span nearly the whole world at the date line?",
      answer:
        "Mapperoni’s GeoJSON bounding box uses the minimum and maximum longitude. Points at 179° east and 179° west are close together, but their numeric longitudes span 358°. Split the layer at the date line to calculate smaller boxes.",
    },
  ],
  "count-points-in-polygons": [
    {
      question: "How do I count GeoJSON points inside each polygon?",
      answer:
        "Load a GeoJSON point layer first and a polygon layer second. Choose whether to count points on the edges. The download contains the polygons with a count for each area.",
    },
    {
      question:
        "Why do polygon counts add up to more than the total number of points?",
      answer:
        "A single point can count in several overlapping polygons. Points on a shared edge can also count in both areas when “Include points on boundaries” is selected.",
    },
    {
      question: "Where are point counts stored in the output GeoJSON?",
      answer: [
        "Each output GeoJSON polygon gets a point_count property. To see the counts in a spreadsheet, use the ",
        {
          slug: "geojson-to-csv",
          label: "GeoJSON to CSV converter",
        },
        ". Each polygon becomes a row with its own count.",
      ],
    },
    {
      question: "Do points on a polygon boundary count as inside?",
      answer:
        "In Mapperoni’s point-in-polygon tool, select “Include points on boundaries” to count points on the edges. Leave it unchecked to count only points strictly inside an area. Points inside polygon holes are excluded either way.",
    },
  ],
  "coordinate-converter": [
    {
      question: "How do I convert GPS coordinates to decimal degrees?",
      answer: [
        "Choose your GPS coordinate format in Mapperoni’s coordinate converter and enter the location. For UTM, include the zone and hemisphere. Copy the decimal degrees result. For a spreadsheet of locations, use the ",
        {
          slug: "bulk-coordinate-converter",
          label: "bulk coordinate converter",
        },
        ".",
      ],
    },
    {
      question:
        "How do I enter GPS coordinates west of Greenwich or south of the equator?",
      answer:
        "In decimal degrees, use negative longitude for west and negative latitude for south. In degrees, minutes and seconds, use W or S. For example, 73° 30′ W equals −73.5° longitude.",
    },
    {
      question: "Does latitude or longitude come first in GeoJSON?",
      answer:
        "GeoJSON puts longitude before latitude. A GPS reading of 52.205° N, 0.119° W becomes [-0.119, 52.205] in a GeoJSON point.",
    },
    {
      question:
        "Why can’t I convert GPS coordinates near the poles to UTM or Web Mercator tiles?",
      answer:
        "UTM covers latitudes from 80° south to 84° north. Web Mercator map tiles reach about 85.05° in either direction. Use latitude and longitude for locations beyond those limits.",
    },
  ],
  "distance-calculator": [
    {
      question:
        "How do I find the distance and bearing between two coordinates?",
      answer:
        "Enter both locations in decimal degrees in the distance calculator, latitude first. The distance follows the shortest path over a spherical Earth. The initial bearing gives the direction to start, measured clockwise from true north.",
    },
    {
      question: "How do I find the midpoint between two GPS coordinates?",
      answer:
        "Enter both GPS positions in the distance calculator and read the midpoint coordinates. The midpoint lies halfway along the shortest path over the globe. Simply averaging longitudes can give the wrong result near the date line.",
    },
    {
      question: "How far is Cambridge, England, from Paris in a straight line?",
      answer:
        "Cambridge, England, and Paris, France, are about 404 km apart as the crow flies. Using 52.205, 0.119 for Cambridge and 48.857, 2.351 for Paris gives an initial bearing of about 156°, roughly south-southeast.",
    },
    {
      question:
        "Why is my driving distance longer than the distance between GPS coordinates?",
      answer:
        "The distance between two GPS coordinates follows the shortest path over the globe. A driving route follows roads and may detour around rivers or hills. Use a route planner to estimate driving distance and travel time.",
    },
  ],
  "radius-map-generator": [
    {
      question: "How do I draw a circle of a given radius on a map?",
      answer:
        "Enter a center latitude and longitude in the radius map generator, then choose the radius and units. More segments give the circle a smoother edge. Download the boundary as a GeoJSON polygon.",
    },
    {
      question: "Does a 10 km radius on a map mean a 10 km drive?",
      answer:
        "A 10 km map radius measures distance directly from the center. A place inside the circle can be more than 10 km away by road, especially if the route crosses a river or goes around a hill.",
    },
    {
      question: "How do I count locations within a 5 km radius?",
      answer: [
        "Draw a 5 km circle in the radius map generator and download it as GeoJSON. In ",
        {
          slug: "count-points-in-polygons",
          label: "Count points in polygons",
        },
        ", use your locations as the point layer and the circle as the polygon layer.",
      ],
    },
    {
      question:
        "What happens when a radius circle crosses the international date line?",
      answer:
        "The radius map generator splits a circle crossing 180° longitude into a GeoJSON MultiPolygon. The two parts meet at the date line so the map can draw the boundary without a line across the world.",
    },
  ],
  "geohash-converter": [
    {
      question: "How do I convert a geohash to latitude and longitude?",
      answer:
        "Enter a geohash in Mapperoni’s geohash converter to get the latitude and longitude of its center. The bounds show the full rectangle the code represents. You can also download that rectangle as GeoJSON.",
    },
    {
      question:
        "Can I tell whether two places are close by comparing geohashes?",
      answer: [
        "Geohashes with a long shared prefix describe places in the same small area. Two neighbors on opposite sides of a cell boundary can still have very different codes. Use their coordinates in the ",
        {
          slug: "distance-calculator",
          label: "distance calculator",
        },
        " to measure how far apart they are.",
      ],
    },
    {
      question: "How precise is a four-character geohash?",
      answer:
        "A four-character geohash covers about 0.18° of latitude and 0.35° of longitude. The width in kilometers depends on latitude. Decode 9qqj to see a cell centered near 36.12305, −115.13672.",
    },
    {
      question:
        "Why does decoding a geohash give different coordinates from the original GPS point?",
      answer:
        "A geohash represents a rectangular cell. Decoding returns the cell center, which can differ from your original GPS point. Choose a longer geohash to narrow the area or keep the original coordinates for an exact match.",
    },
  ],
  "map-tile-calculator": [
    {
      question: "How do I find the map tile for a latitude and longitude?",
      answer:
        "Enter the latitude, longitude and zoom level in the map tile calculator. The results show the column and row in both XYZ and TMS. Download the GeoJSON footprint to see the area the tile covers.",
    },
    {
      question: "How do web map tile numbers change when I zoom in?",
      answer:
        "Each web map tile splits into four smaller tiles at the next zoom level. A location’s tile address includes the zoom level as well as the X column and Y row. Keep all three numbers together.",
    },
    {
      question: "How do I convert an XYZ tile row to a TMS row?",
      answer:
        "To convert an XYZ map tile row to TMS, subtract it from the highest row number at that zoom level (2ᶻ − 1). At zoom 18, XYZ row 103246 becomes TMS row 262143 − 103246 = 158897.",
    },
    {
      question: "What’s the difference between XYZ and TMS map tiles?",
      answer:
        "On the same Web Mercator grid, XYZ counts tile rows from the north and TMS counts from the south. Row zero is at the top in XYZ and at the bottom in TMS. The column number stays the same.",
    },
  ],
  "map-scale-calculator": [
    {
      question: "How do I calculate the scale of a map?",
      answer:
        "To calculate a printed map’s scale, divide the distance on the ground by the distance on paper in the same units. If 4 centimeters represent 1 kilometer, divide 100,000 by 4. The map scale is 1:25,000.",
    },
    {
      question:
        "Which map shows a smaller area on the same page, 1:10,000 or 1:50,000?",
      answer:
        "A 1:10,000 map covers a smaller area and leaves more room for detail. One centimeter represents 100 meters on that map and 500 meters on a 1:50,000 map.",
    },
    {
      question: "What does a map scale of 1:24,000 mean?",
      answer:
        "On a 1:24,000 map, one inch represents 24,000 inches on the ground. That’s 2,000 feet. A route measuring 2.5 inches on the map covers 5,000 feet.",
    },
    {
      question: "Why is the scale wrong after I print a map?",
      answer:
        "Printing with “Fit to page” can resize a map without changing the printed scale label. Print at actual size, or measure the scale bar on paper and use the distance it represents to calculate the new scale.",
    },
  ],
  "sample-size-calculator": [
    {
      question: "How do I work out how many survey responses I need?",
      answer:
        "For a random survey sample, choose a confidence level and the largest margin of error you can accept. Enter the share of people you expect to choose an answer, or use 50% if you’re unsure. The sample size is the number of completed responses you need.",
    },
    {
      question:
        "Why use 50% as the expected proportion in a survey sample size calculator?",
      answer:
        "A 50% expected proportion gives the largest required sample size for a given confidence level, population and margin of error. Use it when you don’t have a prior estimate of how people will answer.",
    },
    {
      question:
        "How many survey responses do I need for a population of 1,000?",
      answer: [
        "For a simple random sample from 1,000 people, aim for 278 completed responses at 95% confidence, a margin of ±5 percentage points and an expected proportion of 50%. Use the ",
        {
          slug: "survey-response-rate-calculator",
          label: "survey response rate calculator",
        },
        " to estimate invitations.",
      ],
    },
    {
      question:
        "Can I use a random sample size calculator for an open community survey?",
      answer:
        "A random sample size can give you a planning target for an open community survey. People who choose to respond may differ from those who don’t, so reaching that target alone doesn’t justify a statistical margin of error.",
    },
  ],
  "margin-of-error-calculator": [
    {
      question: "How do I calculate the margin of error for a survey?",
      answer:
        "To estimate a survey margin of error, enter the number of people who answered the question, the percentage who chose the answer and your confidence level. Include the population size if you drew a random sample without replacement from a known group.",
    },
    {
      question:
        "What does a survey margin of error of 3 percentage points mean?",
      answer:
        "A survey estimate of 60% with a margin of ±3 percentage points gives a range from 57% to 63% at the selected confidence level. The margin describes sampling uncertainty. It can’t correct for a group missing from the sample.",
    },
    {
      question: "How precise is a survey percentage based on 20 responses?",
      answer:
        "If 2 of 20 randomly sampled people chose an answer, the survey estimate is 10%. With 95% confidence and no population correction, the Wilson interval runs from about 2.8% to 30.1%. The wide range reflects the small sample.",
    },
    {
      question:
        "Should I count map pins or people when calculating a survey margin of error?",
      answer:
        "For a survey percentage about people, count independently sampled respondents who answered the question. One person can place several pins. Counting every pin as a separate respondent can make the estimate look more precise than it is.",
    },
  ],
  "survey-response-rate-calculator": [
    {
      question: "How do I calculate my survey response rate?",
      answer:
        "For a survey with a known invitation list, divide completed surveys by the number of eligible people invited and multiply by 100. If 25 of 100 invitees finish, the response rate is 25%.",
    },
    {
      question:
        "Do reminder emails count as new invitations in a survey response rate?",
      answer:
        "Count each eligible survey invitee once. If you invited 100 people and sent reminders to 40 of them, the response rate is still based on 100 people.",
    },
    {
      question: "How many people should I invite to get 300 completed surveys?",
      answer: [
        "At a survey response rate of 22.5%, plan to invite 1,334 people for 300 completed surveys. Divide 300 by 0.225 and round up. Use the ",
        {
          slug: "sample-size-calculator",
          label: "sample size calculator",
        },
        " if you still need to set a response target.",
      ],
    },
    {
      question: "Can I use page views to calculate a survey response rate?",
      answer:
        "Page views can count the same survey visitor several times. Use unique eligible invitees for an invitation-based response rate. For an open survey, you can instead report the percentage of people who started the survey and finished it.",
    },
  ],
};
