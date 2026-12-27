import type { Track } from "@ghost-lap/simulation/track";
import { WORLD } from "../config";
import type { ViewArea } from "./grid";
import { makeCanvas } from "./paint";
import { buildRoadPieces, drawRoad, makeAsphalt } from "./road";
import type { Theme } from "./themes";

/** One square picture of the road. x and y are its top left corner, in metres. */
interface Tile {
  x: number;
  y: number;
  picture: HTMLCanvasElement;
}

/**
 * The road with all its details, painted once and cut into square pictures.
 * Copying a finished picture is much faster than drawing the road again every frame.
 */
export class RoadTiles {
  private readonly tiles: Tile[] = [];
  /** Width of one picture in metres. Slightly more than a tile, so neighbours overlap. */
  private readonly pictureSize: number;

  constructor(track: Track, theme: Theme, pixelsPerMetre: number) {
    const size = WORLD.tileSize;
    const pixels = Math.ceil(size * pixelsPerMetre) + 2;
    this.pictureSize = pixels / pixelsPerMetre;

    const pieces = buildRoadPieces(track);
    const asphalt = makeAsphalt(makeCanvas(1, 1));
    for (const { x, y } of findTiles(track)) {
      const ctx = makeCanvas(pixels, pixels);
      ctx.scale(pixelsPerMetre, pixelsPerMetre);
      ctx.translate(-x, -y);
      drawRoad(ctx, track, pieces, { left: x, top: y, right: x + size, bottom: y + size }, theme, asphalt);
      this.tiles.push({ x, y, picture: ctx.canvas });
    }
  }

  /** Gives the memory back at once. Call it before leaving a track. */
  release(): void {
    for (const { picture } of this.tiles) {
      picture.width = 0;
    }
  }

  draw(ctx: CanvasRenderingContext2D, view: ViewArea): void {
    const size = this.pictureSize;
    for (const { x, y, picture } of this.tiles) {
      if (x < view.right && x + size > view.left && y < view.bottom && y + size > view.top) {
        ctx.drawImage(picture, x, y, size, size);
      }
    }
  }
}

/** Finds the squares that contain a part of the road or its sandy edge. */
function findTiles(track: Track): { x: number; y: number }[] {
  const size = WORLD.tileSize;
  const reach = track.roadWidth / 2 + WORLD.sandWidth + 2;
  const found = new Map<string, { x: number; y: number }>();

  for (const point of track.centreLine) {
    for (const x of [point.x - reach, point.x + reach]) {
      for (const y of [point.y - reach, point.y + reach]) {
        const tile = { x: Math.floor(x / size) * size, y: Math.floor(y / size) * size };
        // A Map keeps one value per key, so each square is stored only once.
        found.set(`${tile.x},${tile.y}`, tile);
      }
    }
  }
  return [...found.values()];
}
