// MapLibre registers Set on the global constructor. Mapbox sees that marker
// and skips its own Set serializer, breaking vector tile requests. Namespace
// MapLibre's private marker in the page bundle. Workers have separate globals.
module.exports = function isolateMapLibre(source) {
  return source.replaceAll("_classRegistryKey", "_maplibreClassRegistryKey");
};
