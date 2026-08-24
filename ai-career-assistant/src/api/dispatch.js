import { fetchRoadmap } from "./roadmapApi";
import { fetchInterviewPrep } from "./interviewApi";
import { fetchProjectSuggestions } from "./projectApi";
import { submitCodingReview } from "./codingReviewApi";
import { submitApiReview } from "./apiReviewApi";
import { fetchProfileSummary } from "./linkedinApi";
import { askAnything } from "./askAnythingApi";

/**
 * Maps a feature key to the function that performs its AI request.
 * Keeps FeaturePage generic instead of branching per-feature.
 */
export const FEATURE_API = {
  roadmap: fetchRoadmap,
  interview: fetchInterviewPrep,
  projects: fetchProjectSuggestions,
  codingReview: submitCodingReview,
  apiReview: submitApiReview,
  linkedin: fetchProfileSummary,
  askAnything: askAnything,
};
