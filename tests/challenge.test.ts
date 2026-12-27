import { expect, it } from "vitest";
import { CARS } from "../src/cars";
import { COURSES } from "../src/courses";
import { makeChallengeLink, readChallenge } from "../src/online/challenge";

const PAGE = "https://example.com/ghost-lap/";

it("every link opens the track, car and player it was made for", () => {
  COURSES.forEach(({ data }, track) => {
    CARS.forEach(({ id }, car) => {
      const link = new URL(makeChallengeLink(PAGE, data.id, id, "id-1"));
      expect(link.origin + link.pathname).toBe(PAGE);
      expect(readChallenge(link.search)).toEqual({ track, car, player: "id-1" });
    });
  });
});

it.each([
  "",
  "?track=first-track&car=ember",
  "?track=moon&car=ember&player=id-1",
  "?track=first-track&car=rocket&player=id-1",
  "?utm_source=chat",
])("opens the normal game for %j", (search) => {
  expect(readChallenge(search)).toBeNull();
});
