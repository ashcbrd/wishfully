import { expect, it } from "vitest";
import {
  followScroll,
  heroTimeline,
} from "../src/components/home/motion-timeline";

it("keeps every stage bounded and finishes straightening before the full expansion", () => {
  expect(heroTimeline(-1)).toEqual({
    straighten: 0,
    expand: 0,
    copyExit: 0,
    scene: 0,
    caption: 0,
  });
  expect(heroTimeline(2)).toEqual({
    straighten: 1,
    expand: 1,
    copyExit: 1,
    scene: 1,
    caption: 1,
  });
  const middle = heroTimeline(0.4);
  expect(middle.straighten).toBe(1);
  expect(middle.copyExit).toBe(1);
  expect(middle.expand).toBeLessThan(1);
  expect(middle.caption).toBe(0);
  for (let index = 1; index <= 100; index++) {
    const before = Object.values(heroTimeline((index - 1) / 100));
    Object.values(heroTimeline(index / 100)).forEach((value, key) => {
      expect(value).toBeGreaterThanOrEqual(before[key]);
      expect(value).toBeLessThanOrEqual(1);
    });
  }
});

it("follows scroll consistently across refresh rates without overshoot", () => {
  function follow(hz: number) {
    let position = 0;
    for (let frame = 0; frame < hz / 2; frame++)
      position = followScroll(position, 1, 1000 / hz);
    return position;
  }
  expect(follow(60)).toBeCloseTo(follow(120), 8);
  expect(follow(144)).toBeCloseTo(follow(60), 8);
  expect(followScroll(0.8, 0.2, 16)).toBeGreaterThan(0.2);
  expect(followScroll(0.8, 0.2, 16)).toBeLessThan(0.8);
  expect(followScroll(0, 1, 0)).toBe(0);
  expect(followScroll(0.99999, 1, 16)).toBe(1);
});
