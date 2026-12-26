import { VIEW, WORLD } from "../config";
import type { LapBoard } from "../game/lapBoard";
import type { Track } from "../simulation/track";
import type { CarState, Point } from "../simulation/types";
import { CarPicture, type CarLook } from "./car";
import { drawCheckpoints } from "./checkpoints";
import { drawGround, makeGrass } from "./ground";
import { drawDebugPanel, drawLapTimes, drawSpeed } from "./hud";
import { buildMinimapRoad, drawMinimap } from "./minimap";
import { PALETTE } from "./palette";
import { RoadTiles } from "./roadTiles";
import { Scenery } from "./scenery";
import type { SkidMarks } from "./skidMarks";
import type { Smoke } from "./smoke";

/** Everything the renderer needs for one frame. */
export interface Scene {
  car: CarState;
  look: CarLook;
  /** The point shown in the middle of the screen. */
  centre: Point;
  /** Which checkpoint must be passed next, counted from 0. */
  nextCheckpoint: number;
  skidMarks: SkidMarks;
  smoke: Smoke;
  board: LapBoard;
  /** Time of the lap being driven, in milliseconds. */
  currentTime: number;
  /** Frames per second, or null to hide the debug panel. */
  fps: number | null;
}

/** Owns the canvas: keeps its size correct and draws each frame. */
export class Renderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly track: Track;
  private readonly grass: CanvasPattern;
  private readonly scenery: Scenery;
  private readonly carPicture = new CarPicture();
  private roadTiles: RoadTiles;
  private tileScale: number;
  private readonly minimapRoad: Path2D;

  constructor(canvas: HTMLCanvasElement, track: Track) {
    const ctx = canvas.getContext("2d");
    if (ctx === null) {
      throw new Error("This browser does not support the 2D canvas");
    }
    this.canvas = canvas;
    this.ctx = ctx;
    this.track = track;
    this.grass = makeGrass(ctx);
    this.scenery = new Scenery(track);
    this.tileScale = chooseTileScale();
    this.roadTiles = new RoadTiles(track, this.tileScale);
    this.minimapRoad = buildMinimapRoad(track);
    this.resize();
  }

  /** Gives the canvas one pixel per real screen pixel, so it stays sharp. */
  resize(): void {
    const pixelRatio = window.devicePixelRatio;
    this.canvas.width = Math.round(window.innerWidth * pixelRatio);
    this.canvas.height = Math.round(window.innerHeight * pixelRatio);

    // Zooming the browser needs sharper or smaller road pictures.
    if (this.tileScale !== chooseTileScale()) {
      this.tileScale = chooseTileScale();
      this.roadTiles = new RoadTiles(this.track, this.tileScale);
    }
  }

  /** Draws one frame, from the ground up: later things cover earlier ones. */
  draw(scene: Scene): void {
    const { ctx, canvas, track } = this;
    const { car, centre } = scene;

    // From here until restore, we draw in metres instead of pixels,
    // with the camera's centre in the middle of the screen.
    const scale = VIEW.pixelsPerMetre * window.devicePixelRatio;
    const halfWidth = canvas.width / 2 / scale;
    const halfHeight = canvas.height / 2 / scale;

    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(scale, scale);
    ctx.translate(-centre.x, -centre.y);
    const view = {
      left: centre.x - halfWidth,
      top: centre.y - halfHeight,
      right: centre.x + halfWidth,
      bottom: centre.y + halfHeight,
    };
    drawGround(ctx, view, this.grass);
    this.roadTiles.draw(ctx, view);
    scene.skidMarks.draw(ctx, view);
    drawCheckpoints(ctx, track.checkpoints, scene.nextCheckpoint);
    this.scenery.drawBelowCar(ctx, view);
    this.carPicture.draw(ctx, car, scene.look);
    scene.smoke.draw(ctx);
    this.scenery.drawAboveCar(ctx, view, centre);
    ctx.restore();
    this.drawEveningLight();

    // Text is placed in ordinary screen pixels, not metres.
    ctx.save();
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    drawSpeed(ctx, car, window.innerWidth, window.innerHeight);
    drawLapTimes(ctx, scene.board, scene.currentTime, window.innerWidth);
    drawMinimap(ctx, track, this.minimapRoad, car, scene.nextCheckpoint, window.innerWidth);
    if (scene.fps !== null) {
      drawDebugPanel(ctx, car, scene.fps, window.innerHeight);
    }
    ctx.restore();
  }

  /** Warm light from the sun at the top left, and darker corners far away from it. */
  private drawEveningLight(): void {
    const { width, height } = this.canvas;
    const light = this.ctx.createLinearGradient(0, 0, width, height);
    light.addColorStop(0, "rgba(255, 196, 92, 0.20)");
    light.addColorStop(0.5, "rgba(255, 196, 92, 0)");
    light.addColorStop(1, PALETTE.shadow);
    this.ctx.fillStyle = light;
    this.ctx.fillRect(0, 0, width, height);
  }
}

/** Picture pixels per metre for the road: as sharp as the screen, but limited to save memory. */
function chooseTileScale(): number {
  return VIEW.pixelsPerMetre * Math.min(window.devicePixelRatio, WORLD.maxTileSharpness);
}
