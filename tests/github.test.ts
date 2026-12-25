import { describe, it, expect } from "vitest";
import {
  buildGithubRepoApiUrl,
  buildGithubRepoUrl,
  formatStarCount,
} from "~/utils/github";

describe("github utils", () => {
  describe("buildGithubRepoUrl", () => {
    it("builds the web URL for a repo slug", () => {
      expect(buildGithubRepoUrl("marvelefe/machinelearning101")).toBe(
        "https://github.com/marvelefe/machinelearning101",
      );
    });
  });

  describe("buildGithubRepoApiUrl", () => {
    it("builds the REST API URL for a repo slug", () => {
      expect(buildGithubRepoApiUrl("marvelefe/machinelearning101")).toBe(
        "https://api.github.com/repos/marvelefe/machinelearning101",
      );
    });
  });

  describe("formatStarCount", () => {
    it("returns '0' for zero, negative and invalid values", () => {
      expect(formatStarCount(0)).toBe("0");
      expect(formatStarCount(-5)).toBe("0");
      expect(formatStarCount(Number.NaN)).toBe("0");
      expect(formatStarCount(Number.POSITIVE_INFINITY)).toBe("0");
    });

    it("returns plain numbers below one thousand", () => {
      expect(formatStarCount(1)).toBe("1");
      expect(formatStarCount(999)).toBe("999");
    });

    it("formats thousands with one decimal below ten thousand", () => {
      expect(formatStarCount(1000)).toBe("1k");
      expect(formatStarCount(1234)).toBe("1.2k");
      expect(formatStarCount(9999)).toBe("10k");
    });

    it("formats ten thousand and above as whole thousands", () => {
      expect(formatStarCount(12800)).toBe("13k");
      expect(formatStarCount(123456)).toBe("123k");
    });

    it("formats millions with one decimal", () => {
      expect(formatStarCount(1500000)).toBe("1.5m");
      expect(formatStarCount(2000000)).toBe("2m");
    });
  });
});
