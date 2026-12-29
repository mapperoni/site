export const targets = [
  { value: 4326, label: "WGS 84" },
  { value: 3857, label: "Web Mercator" },
  { value: 27700, label: "British National Grid" },
  { value: 2157, label: "Irish Transverse Mercator" },
  ...[32600, 32700].flatMap((base) =>
    Array.from({ length: 60 }, (_, i) => ({
      value: base + i + 1,
      label: `WGS 84 / UTM zone ${i + 1}${base === 32600 ? "N" : "S"}`,
    })),
  ),
];
