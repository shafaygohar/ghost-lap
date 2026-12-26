const ASPHALT_COLOUR = "#23262b";

/** Owns the canvas: keeps its size correct and draws each frame. */
export class Renderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d");
    if (ctx === null) {
      throw new Error("This browser does not support the 2D canvas");
    }
    this.canvas = canvas;
    this.ctx = ctx;
    this.resize();
  }

  /** Gives the canvas one pixel per real screen pixel, so it stays sharp. */
  resize(): void {
    const pixelRatio = window.devicePixelRatio;
    this.canvas.width = Math.round(window.innerWidth * pixelRatio);
    this.canvas.height = Math.round(window.innerHeight * pixelRatio);
  }

  draw(): void {
    this.ctx.fillStyle = ASPHALT_COLOUR;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }
}
