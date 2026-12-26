import { VIEW } from "../config";
import type { LapBoard } from "../game/lapBoard";
import type { Track } from "../simulation/track";
import type { CarState, Point } from "../simulation/types";
import { drawCar } from "./car";
import { drawCheckpoints } from "./checkpoints";
import { drawGrid } from "./grid";
import { drawDebugPanel, drawLapTimes, drawSpeed } from "./hud";
import { buildMinimapRoad, drawMinimap } from "./minimap";
import { buildRoadPieces, drawRoad, type RoadPiece } from "./road";
import type { SkidMarks } from "./skidMarks";

const GRASS_COLOUR = "#35512f";

/** Everything the renderer needs for one frame. */
export interface Scene {
  car: CarState;
  /** The point shown in the middle of the screen. */
  centre: Point;
  /** Which checkpoint must be passed next, counted from 0. */
  nextCheckpoint: number;
  skidMarks: SkidMarks;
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
  private readonly roadPieces: RoadPiece[];
  private readonly minimapRoad: Path2D;

  constructor(canvas: HTMLCanvasElement, track: Track) {
    const ctx = canvas.getContext("2d");
    if (ctx === null) {
      throw new Error("This browser does not support the 2D canvas");
    }
    this.canvas = canvas;
    this.ctx = ctx;
    this.track = track;
    this.roadPieces = buildRoadPieces(track);
    this.minimapRoad = buildMinimapRoad(track);
    this.resize();
  }

  /** Gives the canvas one pixel per real screen pixel, so it stays sharp. */
  resize(): void {
    const pixelRatio = window.devicePixelRatio;
    this.canvas.width = Math.round(window.innerWidth * pixelRatio);
    this.canvas.height = Math.round(window.innerHeight * pixelRatio);
  }

  /** Draws one frame, from the ground up: later things cover earlier ones. */
  draw(scene: Scene): void {
    const { ctx, canvas, track } = this;
    const { car, centre } = scene;

    ctx.fillStyle = GRASS_COLOUR;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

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
    drawGrid(ctx, view);
    drawRoad(ctx, track, this.roadPieces, view);
    drawCheckpoints(ctx, track.checkpoints, scene.nextCheckpoint);
    scene.skidMarks.draw(ctx, view);
    drawCar(ctx, car);
    ctx.restore();

    // Text is placed in ordinary screen pixels, not metres.
    ctx.save();
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    drawSpeed(ctx, car, window.innerWidth, window.innerHeight);
    drawLapTimes(ctx, scene.board, scene.currentTime, window.innerWidth);
    drawMinimap(ctx, track, this.minimapRoad, car, scene.nextCheckpoint, window.innerWidth);
    if (scene.fps !== null) {
      drawDebugPanel(ctx, car, scene.fps);
    }
    ctx.restore();
  }
}
