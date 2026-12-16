// Photo of each thing to name, keyed by item id (src/assets/items/<id>.jpg.asset.json).
const modules = import.meta.glob<{ url: string }>("../assets/items/*.asset.json", {
  eager: true,
  import: "default",
});

const urls: Record<string, string> = {};
for (const [path, asset] of Object.entries(modules)) {
  const id = path.split("/").pop()?.split(".")[0];
  if (id) urls[id] = asset.url;
}

export function itemImage(id: string | null | undefined): string | undefined {
  return id ? urls[id] : undefined;
}
