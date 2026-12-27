import type { Track } from "@ghost-lap/simulation/track";
import type { CarState, Point } from "@ghost-lap/simulation/types";
import { SCREEN, VIEW, WORLD } from "../config";
import type { LapBoard } from "../game/lapBoard";
import { drawBoostPads } from "./boostPads";
import { CarPicture, type CarLook } from "./car";
import type { CarStyle } from "./carStyles";
import { drawCheckpoints } from "./checkpoints";
import { GhostCar, type GhostView } from "./ghostCar";
import { drawGround, makeGroundTexture } from "./ground";
import { drawDebugPanel, drawGap, drawLapTimes, drawNotice, drawSpeed } from "./hud";
import { buildMinimapRoad, drawMinimap } from "./minimap";
import { NightLights } from "./nightLights";
import { RoadTiles } from "./roadTiles";
import { Scenery } from "./scenery";
import type { SkidMarks } from "./skidMarks";
import type { Smoke } from "./smoke";
import type { Theme } from "./themes";

/** Everything the renderer needs for one frame. */
export interface Scene {
  car: CarState;
  look: CarLook;
  /** null while there is no ghost to see. */
  ghost: GhostView | null;
  /** Milliseconds behind the ghost. Negative means ahead, null means nothing to compare. */
  gap: number | null;
  /** Speed at which the bar on the display is full, in m/s. */
  topSpeed: number;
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
  /** True while the menu covers the left side. Hides the display. */
  menuOpen: boolean;
}

/** Owns the canvas: keeps its size correct and draws each frame. */
export class Renderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly track: Track;
  private readonly theme: Theme;
  private readonly groundTexture: CanvasPattern;
  /** Only exists on night tracks. */
  private readonly night: NightLights | null;
  private readonly scenery: Scenery;
  private carPicture: CarPicture;
  private ghostCar: GhostCar;
  private roadTiles: RoadTiles;
  private tileScale: number;
  private readonly minimapRoad: Path2D;

  constructor(canvas: HTMLCanvasElement, track: Track, theme: Theme, carStyle: CarStyle) {
    const ctx = canvas.getContext("2d");
    if (ctx === null) {
      throw new Error("This browser does not support the 2D canvas");
    }
    this.canvas = canvas;
    this.ctx = ctx;
    this.track = track;
    this.theme = theme;
    this.groundTexture = makeGroundTexture(ctx, theme);
    this.scenery = new Scenery(track, theme);
    this.night = theme.night === null ? null : new NightLights(track, theme.night);
    this.tileScale = chooseTileScale();
    this.roadTiles = new RoadTiles(track, theme, this.tileScale);
    this.minimapRoad = buildMinimapRoad(track);
    this.carPicture = new CarPicture(carStyle);
    this.ghostCar = new GhostCar(carStyle);
    this.resize();
  }

  /** Shows another car on the same track. */
  setCar(carStyle: CarStyle): void {
    this.carPicture = new CarPicture(carStyle);
  }

  /** Chooses which car the ghost looks like. */
  setGhostCar(carStyle: CarStyle): void {
    this.ghostCar = new GhostCar(carStyle);
  }

  /** Gives the canvas one pixel per real screen pixel, so it stays sharp. */
  resize(): void {
    const pixelRatio = window.devicePixelRatio;
    this.canvas.width = Math.round(window.innerWidth * pixelRatio);
    this.canvas.height = Math.round(window.innerHeight * pixelRatio);

    // Zooming the browser needs sharper or smaller road pictures.
    if (this.tileScale !== chooseTileScale()) {
      this.tileScale = chooseTileScale();
      this.roadTiles.release();
      this.roadTiles = new RoadTiles(this.track, this.theme, this.tileScale);
    }
  }

  /** Gives the memory of the big pictures back. Call it before leaving a track. */
  release(): void {
    this.roadTiles.release();
  }

  /** Draws one frame, from the ground up: later things cover earlier ones. */
  draw(scene: Scene): void {
    const { ctx, canvas, track } = this;
    const { car, ghost } = scene;
    // Beside the open menu, the car has to stand further to the right.
    const centre = scene.menuOpen ? { x: scene.centre.x - SCREEN.menuShift, y: scene.centre.y } : scene.centre;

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
    drawGround(ctx, view, this.theme, this.groundTexture);
    this.roadTiles.draw(ctx, view);
    drawBoostPads(ctx, track.boostPads);
    scene.skidMarks.draw(ctx, view);
    drawCheckpoints(ctx, track.checkpoints, scene.nextCheckpoint);
    this.scenery.drawBelowCar(ctx, view);
    if (ghost !== null) {
      this.ghostCar.draw(ctx, ghost);
    }
    this.carPicture.draw(ctx, car, scene.look);
    scene.smoke.draw(ctx);
    this.scenery.drawAboveCar(ctx, view, centre);
    this.night?.draw(ctx, view, car, scene.look, ghost?.car ?? null, track.checkpoints[scene.nextCheckpoint]);
    ctx.restore();
    this.drawSkyLight();

    if (scene.menuOpen) {
      return;
    }

    // Text is placed in ordinary screen pixels, not metres.
    ctx.save();
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    drawSpeed(ctx, car, scene.topSpeed, window.innerWidth, window.innerHeight);
    drawLapTimes(ctx, scene.board, scene.currentTime, window.innerWidth);
    if (scene.gap !== null) {
      drawGap(ctx, scene.gap, window.innerWidth);
    }
    if (scene.board.notice !== null) {
      drawNotice(ctx, scene.board.notice, window.innerWidth, scene.gap === null ? 84 : 134);
    }
    drawMinimap(ctx, track, this.minimapRoad, car, ghost?.car ?? null, scene.nextCheckpoint, window.innerWidth);
    if (scene.fps !== null) {
      drawDebugPanel(ctx, car, scene.fps, window.innerHeight);
    }
    ctx.restore();
  }

  /** Light from the sun or moon at the top left, and a darker corner far away from it. */
  private drawSkyLight(): void {
    const { width, height } = this.canvas;
    const light = this.ctx.createLinearGradient(0, 0, width, height);
    const { sunny, middle, shady } = this.theme.skyLight;
    light.addColorStop(0, sunny);
    light.addColorStop(0.5, middle);
    light.addColorStop(1, shady);
    this.ctx.fillStyle = light;
    this.ctx.fillRect(0, 0, width, height);
  }
}

/** Picture pixels per metre for the road: as sharp as the screen, but limited to save memory. */
function chooseTileScale(): number {
  return VIEW.pixelsPerMetre * Math.min(window.devicePixelRatio, WORLD.maxTileSharpness);
}
