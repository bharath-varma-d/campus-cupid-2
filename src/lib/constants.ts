export const APP_NAME = "Campus Cupid";
export const APP_TAGLINE = "Find Your Connection.";

export const GENDERS = [
  { value: "WOMAN", label: "Woman" },
  { value: "MAN", label: "Man" },
  { value: "NON_BINARY", label: "Non-binary" },
  { value: "OTHER", label: "Other" },
  { value: "PREFER_NOT_TO_SAY", label: "Prefer not to say" },
] as const;

export const RELATIONSHIP_INTENTIONS = [
  { value: "SERIOUS_RELATIONSHIP", label: "Serious Relationship" },
  { value: "LONG_TERM_OPEN", label: "Long-term, open to short" },
  { value: "CASUAL_DATING", label: "Casual Dating" },
  { value: "FIGURING_IT_OUT", label: "Still Figuring It Out" },
  { value: "OPEN_TO_BOTH", label: "Open to Dating & Friendship" },
  { value: "FRIENDSHIP_ONLY", label: "Strictly Friendship" },
] as const;

export const FRIENDSHIP_PREFERENCES = [
  { value: "STUDY_PARTNER", label: "Study Partner" },
  { value: "GYM_BUDDY", label: "Gym & Fitness Buddy" },
  { value: "CLUB_AND_EVENTS", label: "Clubs & Campus Events" },
  { value: "GAMING_CREW", label: "Gaming & Late-Night Hangouts" },
  { value: "TRAVEL_EXPLORER", label: "Weekend Trips & Coffee" },
  { value: "STUDY_AND_SOCIAL", label: "Study & Social All-Rounder" },
  { value: "CREATIVE_COLLAB", label: "Creative & Project Collaborator" },
] as const;

export const YEAR_OF_STUDY = [
  "Freshman (1st Year)",
  "Sophomore (2nd Year)",
  "Junior (3rd Year)",
  "Senior (4th Year)",
  "Postgraduate / Masters",
  "PhD / Research Scholar",
] as const;

export const PERSONALITY_TRAITS = [
  "Introvert",
  "Extrovert",
  "Ambivert",
  "Spontaneous",
  "Planner",
  "Night Owl",
  "Early Bird",
  "Deep Thinker",
  "Hopeless Romantic",
  "Meme Enthusiast",
  "Adventurous",
  "Homebody",
  "Creative Soul",
  "Ambitious",
  "Empathetic",
  "Curious",
  "Calm & Grounded",
  "Playful",
] as const;

export const LIFESTYLE_OPTIONS = {
  sleepSchedule: ["Early Bird", "Balanced", "Night Owl"],
  studyStyle: ["Quiet Library", "Coffee Shop", "Group Sessions", "Late-Night Solo"],
  socialEnergy: ["Small Circles", "Balanced", "Life of the Party"],
  fitness: ["Daily Gym", "Active Outdoors", "Casual Walks", "Couch & Recharge"],
  weekendVibe: ["Road Trips", "Concerts & Nightlife", "Movie Marathons", "Cafés & Bookstores", "Sports & Games"],
} as const;

export const REPORT_REASONS = [
  { value: "HARASSMENT", label: "Harassment or bullying" },
  { value: "FAKE_PROFILE", label: "Fake profile or impersonation" },
  { value: "SPAM", label: "Spam or scam attempt" },
  { value: "INAPPROPRIATE_CONTENT", label: "Inappropriate photos or bio" },
  { value: "UNDERAGE", label: "Suspected underage user (<18)" },
  { value: "SAFETY_CONCERN", label: "Real-world safety concern" },
  { value: "OTHER", label: "Other guideline violation" },
] as const;

export const PROFILE_PROMPTS = [
  "My ideal Friday night on campus looks like…",
  "Two truths and a lie about me…",
  "We'll instantly get along if you…",
  "The hill I will gladly die on is…",
  "My soundtrack for late-night library sessions…",
  "A spontaneous plan I'll always say yes to…",
  "The best spot for food near campus is…",
  "My most underrated hobby is…",
] as const;

export const EMOJI_QUICK_LIST = [
  "😊", "❤️", "🔥", "😂", "🥰", "✨", "💜", "🎉", "☕", "🎵",
  "📚", "🍕", "🌙", "🙌", "😍", "😎", "🤩", "💯", "🌸", "🦋",
  "🎮", "✈️", "📸", "🍿", "🫶", "💫", "🤍", "😌", "🙈", "⚡",
];

export const DEFAULT_VISIBILITY = {
  showAge: true,
  showUniversity: true,
  showDepartment: true,
  showLocation: true,
  showMusic: true,
  showMovies: true,
  showSports: true,
  showOnlineStatus: true,
  showLastActive: true,
  showCompatibility: true,
};

export type VisibilitySettings = typeof DEFAULT_VISIBILITY;

export const SEED_INTERESTS = [
  // Tech & Academics
  { name: "AI & Machine Learning", slug: "ai-ml", category: "Tech", icon: "Cpu" },
  { name: "Web Development", slug: "web-dev", category: "Tech", icon: "Code" },
  { name: "Robotics", slug: "robotics", category: "Tech", icon: "Bot" },
  { name: "Startup Culture", slug: "startups", category: "Academics", icon: "Rocket" },
  { name: "Psychology", slug: "psychology", category: "Academics", icon: "Brain" },
  { name: "Astronomy", slug: "astronomy", category: "Academics", icon: "Star" },
  { name: "Debate & MUN", slug: "debate", category: "Academics", icon: "Mic" },
  { name: "Design & UX", slug: "design-ux", category: "Arts", icon: "Palette" },
  // Music & Arts
  { name: "Indie Music", slug: "indie-music", category: "Music", icon: "Music" },
  { name: "Live Concerts", slug: "concerts", category: "Music", icon: "Radio" },
  { name: "Hip-Hop & R&B", slug: "hip-hop", category: "Music", icon: "Headphones" },
  { name: "Guitar & Jamming", slug: "guitar", category: "Music", icon: "Guitar" },
  { name: "Photography", slug: "photography", category: "Arts", icon: "Camera" },
  { name: "Film & Cinema", slug: "cinema", category: "Arts", icon: "Film" },
  { name: "Digital Art", slug: "digital-art", category: "Arts", icon: "PenTool" },
  { name: "Writing & Poetry", slug: "writing", category: "Arts", icon: "Feather" },
  // Sports & Outdoors
  { name: "Hiking", slug: "hiking", category: "Sports", icon: "Mountain" },
  { name: "Basketball", slug: "basketball", category: "Sports", icon: "Trophy" },
  { name: "Football", slug: "football", category: "Sports", icon: "Shield" },
  { name: "Gym & Fitness", slug: "fitness", category: "Sports", icon: "Dumbbell" },
  { name: "Badminton", slug: "badminton", category: "Sports", icon: "Wind" },
  { name: "Running", slug: "running", category: "Sports", icon: "Activity" },
  { name: "Yoga & Mindfulness", slug: "yoga", category: "Lifestyle", icon: "Sun" },
  // Lifestyle, Food & Travel
  { name: "Travelling", slug: "travelling", category: "Travel", icon: "Compass" },
  { name: "Road Trips", slug: "road-trips", category: "Travel", icon: "Map" },
  { name: "Coffee Culture", slug: "coffee", category: "Food", icon: "Coffee" },
  { name: "Street Food", slug: "street-food", category: "Food", icon: "Utensils" },
  { name: "Baking & Cooking", slug: "cooking", category: "Food", icon: "ChefHat" },
  { name: "Gaming", slug: "gaming", category: "Lifestyle", icon: "Gamepad2" },
  { name: "Anime & Manga", slug: "anime", category: "Lifestyle", icon: "Sparkles" },
  { name: "Reading", slug: "reading", category: "Lifestyle", icon: "BookOpen" },
  { name: "Volunteering", slug: "volunteering", category: "Lifestyle", icon: "HeartHandshake" },
  { name: "Board Games", slug: "board-games", category: "Lifestyle", icon: "Dice5" },
  { name: "Thrifting & Fashion", slug: "fashion", category: "Arts", icon: "Shirt" },
  { name: "Sustainability", slug: "sustainability", category: "Lifestyle", icon: "Leaf" },
  { name: "Stand-up Comedy", slug: "comedy", category: "Arts", icon: "Laugh" },
] as const;
