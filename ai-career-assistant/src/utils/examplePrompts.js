/**
 * A few starter prompts per feature, shown in the empty state before the
 * user's first message (see SuggestionChips). Kept short — these are
 * meant to be tappable on mobile, not paragraphs. Features without an
 * entry here (e.g. "resume", which is an upload flow, not a prompt) show
 * no suggestions.
 */
export const EXAMPLE_PROMPTS = {
  askAnything: [
    "Explain how async/await works in JavaScript",
    "What's the difference between SQL and NoSQL databases?",
    "मुझे सरल भाषा में समझाओ: HTTP कैसे काम करता है?",
  ],
  roadmap: [
    "Roadmap to senior Spring Boot engineer",
    "Path from junior to full-stack developer in 6 months",
    "What should I learn after mastering Java basics?",
  ],
  interview: [
    "Prepare me for a Java backend interview",
    "Mock questions for a React frontend interview",
    "System design prep for a mid-level SDE role",
  ],
  projects: [
    "Suggest projects to improve my Spring Boot skills",
    "Beginner-friendly React project ideas",
    "Projects that showcase REST API design skills",
  ],
  codingReview: [
    "Review this Spring Boot controller for best practices",
    "Check this code for security and performance issues",
  ],
  apiReview: [
    "Review this REST API design against best practices",
    "Is this endpoint structure RESTful?",
  ],
  linkedin: [
    "Generate a LinkedIn summary for a Java developer",
    "Write a recruiter-friendly summary for a full-stack role",
  ],
};
