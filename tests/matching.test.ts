import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeCompatibility } from "../src/lib/matching";

const baseProfile = {
  userId: "u1",
  age: 22,
  gender: "WOMAN",
  university: "Horizon State University",
  department: "Computer Science",
  yearOfStudy: "Junior (3rd Year)",
  city: "Austin",
  latitude: 30.2849,
  longitude: -97.7341,
  hobbies: ["Travelling", "Coffee", "Photography"],
  favouriteMusic: ["Indie Music", "R&B"],
  favouriteMovies: ["Past Lives", "Interstellar"],
  favouriteSports: ["Badminton"],
  personalityTraits: ["Ambivert", "Night Owl", "Curious"],
  lifestyle: { sleepSchedule: "Night Owl", studyStyle: "Coffee Shop" },
  relationshipIntention: "SERIOUS_RELATIONSHIP",
  friendshipPreference: "STUDY_AND_SOCIAL",
  interests: ["AI & Machine Learning", "Indie Music", "Travelling", "Coffee Culture"],
};

describe("Campus Cupid Matching Engine", () => {
  it("scores high overlap profiles significantly higher than unrelated profiles", () => {
    const strongMatch = {
      ...baseProfile,
      userId: "u2",
      gender: "MAN",
      interests: ["AI & Machine Learning", "Indie Music", "Travelling", "Coffee Culture", "Photography"],
    };
    const weakMatch = {
      ...baseProfile,
      userId: "u3",
      age: 35,
      gender: "MAN",
      university: "Different College",
      department: "Law",
      city: "Seattle",
      latitude: 47.6062,
      longitude: -122.3321,
      hobbies: ["Golf"],
      favouriteMusic: ["Opera"],
      favouriteMovies: ["Westerns"],
      favouriteSports: ["Polo"],
      personalityTraits: ["Early Bird"],
      lifestyle: { sleepSchedule: "Early Bird", studyStyle: "Quiet Library" },
      relationshipIntention: "FRIENDSHIP_ONLY",
      friendshipPreference: "GYM_BUDDY",
      interests: ["Debate & MUN"],
    };

    const rHigh = computeCompatibility(baseProfile, strongMatch, null, null, "DATING");
    const rLow = computeCompatibility(baseProfile, weakMatch, null, null, "DATING");

    assert.ok(rHigh.score > rLow.score, `Expected ${rHigh.score} > ${rLow.score}`);
    assert.ok(rHigh.score <= 97, "Score should remain calibrated below 100");
    assert.ok(rHigh.mutualInterests.includes("Travelling"));
    assert.ok(rHigh.explanations.length > 0);
    assert.match(rHigh.disclaimer, /not scientifically proven/i);
  });

  it("supports separate Friendship Mode scoring and explanations", () => {
    const friend = {
      ...baseProfile,
      userId: "u4",
      friendshipPreference: "STUDY_AND_SOCIAL",
      interests: ["AI & Machine Learning", "Coffee Culture"],
    };
    const res = computeCompatibility(baseProfile, friend, null, null, "FRIENDSHIP");
    assert.ok(res.score >= 50);
    assert.ok(res.explanations.some((e) => e.category === "friendship" || e.category === "interests"));
  });
});
