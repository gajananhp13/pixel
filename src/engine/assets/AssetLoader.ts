/** Loads every image the office needs before the first frame. */

export const ASSET_PATHS = {
  // floors
  "floor.wood-light": "/assets/floors/wood-light.png",
  "floor.wood-warm": "/assets/floors/wood-warm.png",
  "floor.wood-pale": "/assets/floors/wood-pale.png",
  "floor.wood-plank": "/assets/floors/wood-plank.png",
  "floor.tile-gray": "/assets/floors/tile-gray.png",
  "floor.tile-cream": "/assets/floors/tile-cream.png",
  "floor.tile-pattern": "/assets/floors/tile-pattern.png",
  "floor.server-grid": "/assets/floors/server-grid.png",
  "floor.carpet-gray": "/assets/floors/carpet-gray.png",
  "floor.herringbone": "/assets/floors/herringbone.png",
  // walls
  "wall.cream": "/assets/walls/cream.png",
  "wall.gray": "/assets/walls/gray.png",
  "wall.taupe": "/assets/walls/taupe.png",
  "wall.mint": "/assets/walls/mint.png",
  "wall.navy-brick": "/assets/walls/navy-brick.png",
  "wall.white-stripe": "/assets/walls/white-stripe.png",
  "wall.white": "/assets/walls/white.png",
  "wall.slate": "/assets/walls/slate.png",
  // objects
  "obj.computer": "/assets/objects/computer.png",
  "obj.computer-error": "/assets/objects/computer-error.png",
  "obj.desk": "/assets/objects/desk.png",
  "obj.chair-back": "/assets/objects/chair-back.png",
  "obj.chair-front": "/assets/objects/chair-front.png",
  "obj.chair-side": "/assets/objects/chair-side.png",
  "obj.server-rack": "/assets/objects/server-rack.png",
  "obj.snack-machine": "/assets/objects/snack-machine.png",
  "obj.drink-machine": "/assets/objects/drink-machine.png",
  "obj.table-wood": "/assets/objects/table-wood.png",
  "obj.sofa-blue": "/assets/objects/sofa-blue.png",
  "obj.water-cooler": "/assets/objects/water-cooler.png",
  "obj.shelf-books": "/assets/objects/shelf-books.png",
  "obj.foosball": "/assets/objects/foosball.png",
  "obj.copier-large": "/assets/objects/copier-large.png",
  "obj.air-purifier": "/assets/objects/air-purifier.png",
  "obj.ac-unit": "/assets/objects/ac-unit.png",
  "obj.fridge": "/assets/objects/fridge.png",
  "obj.plant-snake": "/assets/objects/plant-snake.png",
  "obj.bench": "/assets/objects/bench.png",
  "obj.frame-dark": "/assets/objects/frame-dark.png",
  "obj.frame-light": "/assets/objects/frame-light.png",
  "obj.frame-wide": "/assets/objects/frame-wide.png",
  "obj.printer": "/assets/objects/printer.png",
  "obj.trash": "/assets/objects/trash.png",
  "obj.box": "/assets/objects/box.png",
  "obj.trophy": "/assets/objects/trophy.png",
  "obj.extinguisher": "/assets/objects/extinguisher.png",
  // furniture
  "fur.bookshelf-wide": "/assets/furniture/bookshelf-wide.png",
  "fur.bookcase-tall": "/assets/furniture/bookcase-tall.png",
  "fur.bookcase-low": "/assets/furniture/bookcase-low.png",
  "fur.cabinet": "/assets/furniture/cabinet.png",
  "fur.sideboard": "/assets/furniture/sideboard.png",
  "fur.long-desk-oak": "/assets/furniture/long-desk-oak.png",
  "fur.long-desk-cream": "/assets/furniture/long-desk-cream.png",
  "fur.counter-marble": "/assets/furniture/counter-marble.png",
  "fur.lockers": "/assets/furniture/lockers.png",
  "fur.plant-shelf": "/assets/furniture/plant-shelf.png",
  "fur.display-shelf": "/assets/furniture/display-shelf.png",
  "fur.tv-stand": "/assets/furniture/tv-stand.png",
  "fur.round-table": "/assets/furniture/round-table.png",
  "fur.round-sofa": "/assets/furniture/round-sofa.png",
  "fur.glass-table": "/assets/furniture/glass-table.png",
  "fur.stool-cyan": "/assets/furniture/stool-cyan.png",
  "fur.stool-orange": "/assets/furniture/stool-orange.png",
  // windows
  "win.city-1": "/assets/windows/city-1.png",
  "win.city-2": "/assets/windows/city-2.png",
  "win.city-3": "/assets/windows/city-3.png",
  "win.park": "/assets/windows/park.png",
  "win.city-tall": "/assets/windows/city-tall.png",
  // plants
  "plant.01": "/assets/plants/plants01.webp",
  "plant.03": "/assets/plants/plants03.webp",
  "plant.05": "/assets/plants/plants05.webp",
  "plant.08": "/assets/plants/plants08.webp",
  "plant.12": "/assets/plants/plants12.webp",
  "plant.14": "/assets/plants/plants14.webp",
  "plant.17": "/assets/plants/plants17.webp",
  "plant.21": "/assets/plants/plants21.webp",
  "plant.26": "/assets/plants/plants26.webp",
  "plant.31": "/assets/plants/plants31.webp",
  "plant.38": "/assets/plants/plants38.webp",
  "plant.44": "/assets/plants/plants44.webp",
} as const;

export type AssetKey = keyof typeof ASSET_PATHS;

export class Assets {
  private images = new Map<string, HTMLImageElement>();

  async loadAll(onProgress?: (done: number, total: number) => void): Promise<void> {
    const entries = Object.entries(ASSET_PATHS);
    let done = 0;
    await Promise.all(
      entries.map(
        ([key, src]) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            img.decoding = "async";
            img.onload = () => {
              this.images.set(key, img);
              onProgress?.(++done, entries.length);
              resolve();
            };
            img.onerror = () => {
              console.warn(`[assets] failed to load ${src}`);
              onProgress?.(++done, entries.length);
              resolve();
            };
            img.src = src;
          }),
      ),
    );
  }

  get(key: AssetKey | string): HTMLImageElement | undefined {
    return this.images.get(key);
  }
}
