import { describe, expect, it } from "vitest";
import { buildTrack } from "@ghost-lap/simulation/track";
import { FIRST_TRACK } from "@ghost-lap/simulation/tracks/firstTrack";
import { PLANTING, WORLD } from "../src/config";
import { distanceToRoad, placeProps } from "../src/render/scenery";

const track = buildTrack(FIRST_TRACK);

describe("placeProps", () => {
  const trees = placeProps(track, PLANTING.autumn, 4);

  it("never lets leaves hang over the road", () => {
    expect(trees.length).toBeGreaterThan(100);
    for (const tree of trees) {
      const gap = distanceToRoad(track, tree) - track.roadWidth / 2 - tree.radius;
      expect(gap).toBeGreaterThan(WORLD.treeGap);
    }
  });

  it("puts the trees in the same places every time", () => {
    expect(placeProps(track, PLANTING.autumn, 4)).toEqual(trees);
  });
});
