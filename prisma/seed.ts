import "dotenv/config";
import bcrypt from "bcryptjs";
import prisma from "../src/lib/db";
import { SEED_INTERESTS } from "../src/lib/constants";
import { computeCompatibility } from "../src/lib/matching";
import { sortPairIds } from "../src/lib/utils";
import { generateDemoAvatars } from "../scripts/generate-demo-avatars";

const DEMO_USERS = [
  {
    email: "maya@campuscupid.edu",
    fullName: "Maya Lin",
    dob: "2004-04-12",
    age: 22,
    gender: "WOMAN",
    pronouns: "she/her",
    avatar: "/demo-avatars/maya.svg",
    altAvatar: "/demo-avatars/maya-2.svg",
    university: "Horizon State University",
    course: "B.Des Product Design",
    department: "Design & Media",
    yearOfStudy: "Junior (3rd Year)",
    location: "West Campus Studio District",
    city: "Austin",
    lat: 30.2849,
    lon: -97.7341,
    bio: "Late-night Figma tinkerer, iced oat latte optimist, and always hunting for live indie gigs around campus. Looking for someone who laughs at bad puns and appreciates sunset walks.",
    hobbies: ["Travelling", "Cafe Hopping", "Sketching", "Vinyl Collecting"],
    music: ["Indie Music", "Dream Pop", "R&B", "Tame Impala"],
    movies: ["Past Lives", "Spider-Verse", "La La Land"],
    sports: ["Yoga", "Badminton"],
    traits: ["Creative Soul", "Ambivert", "Night Owl", "Empathetic", "Adventurous"],
    lifestyle: { sleepSchedule: "Night Owl", studyStyle: "Coffee Shop", socialEnergy: "Balanced", fitness: "Active Outdoors", weekendVibe: "Cafés & Bookstores" },
    intention: "SERIOUS_RELATIONSHIP",
    friendship: "CREATIVE_COLLAB",
    datingEnabled: true,
    friendshipEnabled: true,
    campusVerified: true,
    promptQ: "My ideal Friday night on campus looks like…",
    promptA: "Grabbing dumplings near North Gate, catching an outdoor indie show, and debating movie endings until 1am.",
    interests: ["design-ux", "indie-music", "concerts", "coffee", "travelling", "photography", "cinema", "fashion"],
  },
  {
    email: "arjun@campuscupid.edu",
    fullName: "Arjun Kapoor",
    dob: "2003-09-23",
    age: 23,
    gender: "MAN",
    pronouns: "he/him",
    avatar: "/demo-avatars/arjun.svg",
    altAvatar: "/demo-avatars/arjun-2.svg",
    university: "Horizon State University",
    course: "B.Tech Computer Science",
    department: "Computer Science",
    yearOfStudy: "Senior (4th Year)",
    location: "North Engineering Quad",
    city: "Austin",
    lat: 30.2896,
    lon: -97.7365,
    bio: "Building AI side projects by day, attempting halfway decent guitar riffs by night. Huge fan of rooftop coffee, road trips, and deep conversations past midnight.",
    hobbies: ["Travelling", "Guitar", "Hackathons", "Cafe Hopping"],
    music: ["Indie Music", "Hip-Hop & R&B", "Lo-fi", "Arctic Monkeys"],
    movies: ["Interstellar", "Spider-Verse", "Dune"],
    sports: ["Badminton", "Basketball", "Running"],
    traits: ["Ambivert", "Night Owl", "Curious", "Ambitious", "Playful"],
    lifestyle: { sleepSchedule: "Night Owl", studyStyle: "Coffee Shop", socialEnergy: "Balanced", fitness: "Active Outdoors", weekendVibe: "Road Trips" },
    intention: "LONG_TERM_OPEN",
    friendship: "STUDY_AND_SOCIAL",
    datingEnabled: true,
    friendshipEnabled: true,
    campusVerified: true,
    promptQ: "We'll instantly get along if you…",
    promptA: "Have a controversial coffee order, love spontaneous road trips, or can recommend a sci-fi film I haven't watched.",
    interests: ["ai-ml", "web-dev", "indie-music", "guitar", "coffee", "travelling", "road-trips", "badminton", "startups"],
  },
  {
    email: "sofia@campuscupid.edu",
    fullName: "Sofia Reyes",
    dob: "2005-01-19",
    age: 21,
    gender: "WOMAN",
    pronouns: "she/her",
    avatar: "/demo-avatars/sofia.svg",
    altAvatar: "/demo-avatars/sofia-2.svg",
    university: "Horizon State University",
    course: "B.A. Cognitive Psychology",
    department: "Psychology",
    yearOfStudy: "Sophomore (2nd Year)",
    location: "Oakridge Residence Hall",
    city: "Austin",
    lat: 30.2812,
    lon: -97.7399,
    bio: "Obsessed with understanding why people do what they do. You'll find me in the sunny corner of the library, baking banana bread, or planning my next weekend hike.",
    hobbies: ["Baking", "Hiking", "Journaling", "Travelling"],
    music: ["Indie Music", "Pop", "R&B", "SZA"],
    movies: ["Pride & Prejudice", "Everything Everywhere", "La La Land"],
    sports: ["Hiking", "Running", "Yoga"],
    traits: ["Empathetic", "Deep Thinker", "Hopeless Romantic", "Planner", "Calm & Grounded"],
    lifestyle: { sleepSchedule: "Early Bird", studyStyle: "Quiet Library", socialEnergy: "Small Circles", fitness: "Active Outdoors", weekendVibe: "Cafés & Bookstores" },
    intention: "SERIOUS_RELATIONSHIP",
    friendship: "STUDY_PARTNER",
    datingEnabled: true,
    friendshipEnabled: true,
    campusVerified: true,
    promptQ: "The hill I will gladly die on is…",
    promptA: "A bookstore date beats a loud nightclub every single time.",
    interests: ["psychology", "reading", "hiking", "cooking", "coffee", "travelling", "yoga", "writing"],
  },
  {
    email: "liam@campuscupid.edu",
    fullName: "Liam Chen",
    dob: "2004-07-04",
    age: 22,
    gender: "MAN",
    pronouns: "he/him",
    avatar: "/demo-avatars/liam.svg",
    altAvatar: "/demo-avatars/liam-2.svg",
    university: "Metro Tech Institute",
    course: "M.S. Robotics & Autonomy",
    department: "Mechanical Engineering",
    yearOfStudy: "Postgraduate / Masters",
    location: "Innovation Commons",
    city: "Austin",
    lat: 30.2755,
    lon: -97.7422,
    bio: "Robotics grad student trying to balance lab sprints with bouldering, street tacos, and weekend board game nights. Always down to meet new campus friends or see where sparks go.",
    hobbies: ["Board Games", "Climbing", "Photography", "Cooking"],
    music: ["Electronic", "Hip-Hop & R&B", "Lo-fi"],
    movies: ["Ex Machina", "Dune", "Parasite"],
    sports: ["Basketball", "Running", "Gym"],
    traits: ["Calm & Grounded", "Planner", "Curious", "Introvert", "Playful"],
    lifestyle: { sleepSchedule: "Balanced", studyStyle: "Group Sessions", socialEnergy: "Small Circles", fitness: "Daily Gym", weekendVibe: "Sports & Games" },
    intention: "OPEN_TO_BOTH",
    friendship: "GAMING_CREW",
    datingEnabled: true,
    friendshipEnabled: true,
    campusVerified: true,
    promptQ: "Two truths and a lie about me…",
    promptA: "I've built a tiny coffee-delivery rover, I once slept through a fire drill, and I hate ramen.",
    interests: ["robotics", "ai-ml", "board-games", "street-food", "photography", "fitness", "gaming", "astronomy"],
  },
  {
    email: "ananya@campuscupid.edu",
    fullName: "Ananya Patel",
    dob: "2004-11-08",
    age: 22,
    gender: "WOMAN",
    pronouns: "she/her",
    avatar: "/demo-avatars/ananya.svg",
    altAvatar: "/demo-avatars/ananya-2.svg",
    university: "Horizon State University",
    course: "B.S. Data Science",
    department: "Computer Science",
    yearOfStudy: "Senior (4th Year)",
    location: "South Terrace Apartments",
    city: "Austin",
    lat: 30.2798,
    lon: -97.7285,
    bio: "Data nerd with a soft spot for indie cinema, sunset runs, and overly ambitious weekend cooking experiments. Looking for great banter and genuine campus connections.",
    hobbies: ["Cooking", "Running", "Travelling", "Film Reviews"],
    music: ["Indie Music", "Pop", "Bollywood Fusion", "R&B"],
    movies: ["Past Lives", "Parasite", "Interstellar"],
    sports: ["Running", "Badminton", "Yoga"],
    traits: ["Ambitious", "Ambivert", "Spontaneous", "Meme Enthusiast", "Curious"],
    lifestyle: { sleepSchedule: "Balanced", studyStyle: "Coffee Shop", socialEnergy: "Balanced", fitness: "Active Outdoors", weekendVibe: "Road Trips" },
    intention: "OPEN_TO_BOTH",
    friendship: "STUDY_AND_SOCIAL",
    datingEnabled: true,
    friendshipEnabled: true,
    campusVerified: true,
    promptQ: "The best spot for food near campus is…",
    promptA: "The night taco truck behind the arts building—order the mango agua fresca too!",
    interests: ["ai-ml", "cinema", "street-food", "cooking", "running", "travelling", "badminton", "comedy"],
  },
  {
    email: "noah@campuscupid.edu",
    fullName: "Noah Jackson",
    dob: "2003-02-14",
    age: 23,
    gender: "MAN",
    pronouns: "he/him",
    avatar: "/demo-avatars/noah.svg",
    altAvatar: "/demo-avatars/noah-2.svg",
    university: "Crescent Arts College",
    course: "B.F.A. Film & Cinematography",
    department: "Film & Arts",
    yearOfStudy: "Senior (4th Year)",
    location: "East Arts Quarter",
    city: "Austin",
    lat: 30.2672,
    lon: -97.7191,
    bio: "Forever carrying a 35mm camera and chasing golden hour. I love thrift stores, vinyl nights, late-night diner pancakes, and people with passionate hobbies.",
    hobbies: ["Photography", "Thrifting", "Vinyl Collecting", "Skateboarding"],
    music: ["Hip-Hop & R&B", "Jazz", "Indie Music"],
    movies: ["Moonlight", "In the Mood for Love", "Spider-Verse"],
    sports: ["Basketball", "Football"],
    traits: ["Creative Soul", "Spontaneous", "Night Owl", "Deep Thinker", "Hopeless Romantic"],
    lifestyle: { sleepSchedule: "Night Owl", studyStyle: "Coffee Shop", socialEnergy: "Balanced", fitness: "Casual Walks", weekendVibe: "Concerts & Nightlife" },
    intention: "CASUAL_DATING",
    friendship: "CREATIVE_COLLAB",
    datingEnabled: true,
    friendshipEnabled: true,
    campusVerified: true,
    promptQ: "My soundtrack for late-night library sessions…",
    promptA: "Nujabes, Frank Ocean, and gentle rain noises on loop.",
    interests: ["cinema", "photography", "hip-hop", "concerts", "fashion", "digital-art", "coffee", "indie-music"],
  },
  {
    email: "chloe@campuscupid.edu",
    fullName: "Chloe Kim",
    dob: "2005-06-29",
    age: 21,
    gender: "WOMAN",
    pronouns: "she/her",
    avatar: "/demo-avatars/chloe.svg",
    altAvatar: "/demo-avatars/chloe-2.svg",
    university: "Horizon State University",
    course: "B.S. Biotechnology",
    department: "Life Sciences",
    yearOfStudy: "Junior (3rd Year)",
    location: "Maple Court Dorms",
    city: "Austin",
    lat: 30.2877,
    lon: -97.7418,
    bio: "Lab coat by morning, cozy gamer and matcha enthusiast by night. Mostly here to meet wholesome campus friends for study dates, anime marathons, and food adventures!",
    hobbies: ["Gaming", "Anime", "Baking", "Cafe Hopping"],
    music: ["K-Pop", "Lo-fi", "Indie Music"],
    movies: ["Your Name", "Spirited Away", "Everything Everywhere"],
    sports: ["Badminton", "Yoga"],
    traits: ["Introvert", "Playful", "Empathetic", "Homebody", "Meme Enthusiast"],
    lifestyle: { sleepSchedule: "Night Owl", studyStyle: "Quiet Library", socialEnergy: "Small Circles", fitness: "Casual Walks", weekendVibe: "Movie Marathons" },
    intention: "FRIENDSHIP_ONLY",
    friendship: "STUDY_PARTNER",
    datingEnabled: false,
    friendshipEnabled: true,
    campusVerified: true,
    promptQ: "A spontaneous plan I'll always say yes to…",
    promptA: "Midnight ramen run or trying a brand-new bubble tea shop after exams.",
    interests: ["gaming", "anime", "coffee", "cooking", "reading", "board-games", "sustainability"],
  },
  {
    email: "ethan@campuscupid.edu",
    fullName: "Ethan Brooks",
    dob: "2002-12-03",
    age: 24,
    gender: "MAN",
    pronouns: "he/him",
    avatar: "/demo-avatars/ethan.svg",
    altAvatar: "/demo-avatars/ethan-2.svg",
    university: "Metro Tech Institute",
    course: "MBA & Tech Entrepreneurship",
    department: "Business",
    yearOfStudy: "Postgraduate / Masters",
    location: "Downtown Lofts",
    city: "Austin",
    lat: 30.2675,
    lon: -97.7431,
    bio: "Former software engineer turned startup-obsessed grad student. Huge on fitness, stand-up comedy, weekend road trips, and cooking pasta from scratch.",
    hobbies: ["Fitness", "Cooking", "Road Trips", "Podcasts"],
    music: ["Rock", "Hip-Hop & R&B", "House"],
    movies: ["The Social Network", "Whiplash", "Dune"],
    sports: ["Gym", "Running", "Football"],
    traits: ["Extrovert", "Ambitious", "Spontaneous", "Early Bird", "Playful"],
    lifestyle: { sleepSchedule: "Early Bird", studyStyle: "Group Sessions", socialEnergy: "Life of the Party", fitness: "Daily Gym", weekendVibe: "Sports & Games" },
    intention: "SERIOUS_RELATIONSHIP",
    friendship: "GYM_BUDDY",
    datingEnabled: true,
    friendshipEnabled: true,
    campusVerified: true,
    promptQ: "My most underrated hobby is…",
    promptA: "Hosting blind pasta-sauce taste tests for my roommates.",
    interests: ["startups", "fitness", "comedy", "road-trips", "football", "cooking", "web-dev", "travelling"],
  },
  {
    email: "zara@campuscupid.edu",
    fullName: "Zara Ahmed",
    dob: "2004-08-17",
    age: 22,
    gender: "NON_BINARY",
    pronouns: "they/them",
    avatar: "/demo-avatars/zara.svg",
    altAvatar: "/demo-avatars/zara-2.svg",
    university: "Crescent Arts College",
    course: "B.A. Literature & Creative Writing",
    department: "Humanities",
    yearOfStudy: "Junior (3rd Year)",
    location: "Riverside Studios",
    city: "Austin",
    lat: 30.2612,
    lon: -97.7358,
    bio: "Poet, debate captain, and relentless stargazer. Always carrying a half-annotated novel and looking for kind minds to share campus concerts, debates, and quiet cafes with.",
    hobbies: ["Writing", "Stargazing", "Debating", "Thrifting"],
    music: ["Indie Music", "Alternative", "Dream Pop"],
    movies: ["Dead Poets Society", "Past Lives", "Portrait of a Lady on Fire"],
    sports: ["Hiking", "Yoga"],
    traits: ["Deep Thinker", "Creative Soul", "Empathetic", "Night Owl", "Curious"],
    lifestyle: { sleepSchedule: "Night Owl", studyStyle: "Coffee Shop", socialEnergy: "Small Circles", fitness: "Casual Walks", weekendVibe: "Cafés & Bookstores" },
    intention: "OPEN_TO_BOTH",
    friendship: "CLUB_AND_EVENTS",
    datingEnabled: true,
    friendshipEnabled: true,
    campusVerified: true,
    promptQ: "My ideal Friday night on campus looks like…",
    promptA: "Open-mic poetry in the courtyard followed by hot chocolate and stargazing on the quad.",
    interests: ["writing", "debate", "astronomy", "reading", "indie-music", "concerts", "fashion", "volunteering"],
  },
  {
    email: "dev@campuscupid.edu",
    fullName: "Dev Patel",
    dob: "2005-03-11",
    age: 21,
    gender: "MAN",
    pronouns: "he/him",
    avatar: "/demo-avatars/dev.svg",
    altAvatar: "/demo-avatars/dev-2.svg",
    university: "Horizon State University",
    course: "B.S. Computer Engineering",
    department: "Computer Science",
    yearOfStudy: "Sophomore (2nd Year)",
    location: "Cedar Hall",
    city: "Austin",
    lat: 30.2912,
    lon: -97.7318,
    bio: "Looking for a solid study crew, hackathon teammates, and weekend basketball runs. Equal parts meme dealer and late-night espresso enthusiast.",
    hobbies: ["Gaming", "Basketball", "Coding", "Memes"],
    music: ["Hip-Hop & R&B", "Electronic", "Lo-fi"],
    movies: ["Inception", "Spider-Verse", "Whiplash"],
    sports: ["Basketball", "Football", "Gym"],
    traits: ["Extrovert", "Meme Enthusiast", "Night Owl", "Playful", "Ambitious"],
    lifestyle: { sleepSchedule: "Night Owl", studyStyle: "Late-Night Solo", socialEnergy: "Life of the Party", fitness: "Daily Gym", weekendVibe: "Sports & Games" },
    intention: "FRIENDSHIP_ONLY",
    friendship: "STUDY_AND_SOCIAL",
    datingEnabled: false,
    friendshipEnabled: true,
    campusVerified: false,
    promptQ: "We'll instantly get along if you…",
    promptA: "Want to grind leetcode for an hour and then immediately play pickup basketball.",
    interests: ["web-dev", "ai-ml", "gaming", "basketball", "fitness", "comedy", "street-food"],
  },
  {
    email: "elena@campuscupid.edu",
    fullName: "Elena Vance",
    dob: "2003-10-25",
    age: 23,
    gender: "WOMAN",
    pronouns: "she/her",
    avatar: "/demo-avatars/elena.svg",
    altAvatar: "/demo-avatars/elena-2.svg",
    university: "Metro Tech Institute",
    course: "B.Arch Sustainable Architecture",
    department: "Architecture",
    yearOfStudy: "Senior (4th Year)",
    location: "Botanical Park Row",
    city: "Austin",
    lat: 30.2731,
    lon: -97.7512,
    bio: "Designing greener spaces and falling in love with every golden sunset. Big into urban sketching, trail running, farmers markets, and live acoustic shows.",
    hobbies: ["Travelling", "Sketching", "Gardening", "Hiking"],
    music: ["Indie Music", "Acoustic", "Folk"],
    movies: ["Before Sunrise", "La La Land", "Dune"],
    sports: ["Running", "Hiking", "Yoga"],
    traits: ["Adventurous", "Creative Soul", "Early Bird", "Calm & Grounded", "Hopeless Romantic"],
    lifestyle: { sleepSchedule: "Early Bird", studyStyle: "Coffee Shop", socialEnergy: "Balanced", fitness: "Active Outdoors", weekendVibe: "Road Trips" },
    intention: "SERIOUS_RELATIONSHIP",
    friendship: "TRAVEL_EXPLORER",
    datingEnabled: true,
    friendshipEnabled: true,
    campusVerified: true,
    promptQ: "A spontaneous plan I'll always say yes to…",
    promptA: "Packing cameras at 6am for a sunrise hike and finding a tiny town bakery afterward.",
    interests: ["sustainability", "hiking", "travelling", "photography", "coffee", "digital-art", "running", "volunteering"],
  },
  {
    email: "marcus@campuscupid.edu",
    fullName: "Marcus Bennett",
    dob: "2004-05-30",
    age: 22,
    gender: "MAN",
    pronouns: "he/him",
    avatar: "/demo-avatars/marcus.svg",
    altAvatar: "/demo-avatars/marcus-2.svg",
    university: "Horizon State University",
    course: "B.S. Environmental Science",
    department: "Earth Sciences",
    yearOfStudy: "Junior (3rd Year)",
    location: "Pinewood Commons",
    city: "Austin",
    lat: 30.2833,
    lon: -97.7454,
    bio: "Outdoors club organizer, trail runner, and amateur bread baker. Always happy to welcome new people into our campus hiking group or meet someone sweet for coffee.",
    hobbies: ["Hiking", "Baking", "Volunteering", "Guitar"],
    music: ["Acoustic", "Indie Music", "Classic Rock"],
    movies: ["Into the Wild", "Interstellar", "Good Will Hunting"],
    sports: ["Hiking", "Running", "Football"],
    traits: ["Adventurous", "Early Bird", "Empathetic", "Calm & Grounded", "Ambivert"],
    lifestyle: { sleepSchedule: "Early Bird", studyStyle: "Group Sessions", socialEnergy: "Balanced", fitness: "Active Outdoors", weekendVibe: "Road Trips" },
    intention: "LONG_TERM_OPEN",
    friendship: "CLUB_AND_EVENTS",
    datingEnabled: true,
    friendshipEnabled: true,
    campusVerified: true,
    promptQ: "Two truths and a lie about me…",
    promptA: "I've hiked 14 national parks, my sourdough starter has a name, and I'm terrified of dogs.",
    interests: ["hiking", "sustainability", "volunteering", "guitar", "cooking", "travelling", "running", "board-games"],
  },
];

async function seed() {
  console.log("Generating local demo avatar artwork...");
  await generateDemoAvatars();

  console.log("Seeding interests catalog...");
  const interestBySlug = new Map<string, { id: string; name: string }>();
  for (const item of SEED_INTERESTS) {
    const rec = await prisma.interest.upsert({
      where: { slug: item.slug },
      update: { name: item.name, category: item.category, icon: item.icon },
      create: item,
    });
    interestBySlug.set(rec.slug, { id: rec.id, name: rec.name });
  }

  const demoPassHash = await bcrypt.hash("CupidDemo!2026", 12);
  const adminPassHash = await bcrypt.hash("AdminCupid!2026", 12);

  console.log("Seeding admin account...");
  await prisma.user.upsert({
    where: { email: "admin@campuscupid.edu" },
    update: {},
    create: {
      email: "admin@campuscupid.edu",
      passwordHash: adminPassHash,
      role: "ADMIN",
      status: "ACTIVE",
      emailVerified: true,
      emailVerifiedAt: new Date(),
      campusVerified: true,
      dateOfBirth: new Date("1997-01-15"),
      isOnline: true,
      isDemo: true,
      profile: {
        create: {
          fullName: "Cupid Trust & Safety Admin",
          age: 29,
          avatarUrl: "/demo-avatars/admin.svg",
          gender: "PREFER_NOT_TO_SAY",
          university: "Campus Cupid HQ",
          course: "Safety Operations",
          department: "Trust & Safety",
          yearOfStudy: "PhD / Research Scholar",
          location: "Central Platform Ops",
          city: "Austin",
          bio: "Platform administrator responsible for moderation, verification, and campus community safety.",
          isOnboarded: true,
          discoverable: false,
          datingEnabled: false,
          friendshipEnabled: false,
        },
      },
      preferences: {
        create: {
          minAge: 18,
          maxAge: 35,
          emailNotifications: true,
        },
      },
    },
  });

  console.log("Seeding demo student accounts...");
  const createdUsers = new Map<string, { id: string; data: (typeof DEMO_USERS)[number] }>();

  for (let idx = 0; idx < DEMO_USERS.length; idx++) {
    const u = DEMO_USERS[idx];
    const existing = await prisma.user.findUnique({ where: { email: u.email } });
    if (existing) {
      createdUsers.set(u.email, { id: existing.id, data: u });
      continue;
    }

    const user = await prisma.user.create({
      data: {
        email: u.email,
        passwordHash: demoPassHash,
        role: "USER",
        status: "ACTIVE",
        emailVerified: true,
        emailVerifiedAt: new Date(),
        campusVerified: u.campusVerified,
        dateOfBirth: new Date(u.dob),
        isOnline: idx % 3 === 0,
        lastActiveAt: new Date(Date.now() - idx * 35 * 60 * 1000),
        isDemo: true,
        profile: {
          create: {
            fullName: u.fullName,
            age: u.age,
            avatarUrl: u.avatar,
            gender: u.gender,
            pronouns: u.pronouns,
            university: u.university,
            course: u.course,
            department: u.department,
            yearOfStudy: u.yearOfStudy,
            location: u.location,
            city: u.city,
            latitude: u.lat,
            longitude: u.lon,
            bio: u.bio,
            hobbies: JSON.stringify(u.hobbies),
            favouriteMusic: JSON.stringify(u.music),
            favouriteMovies: JSON.stringify(u.movies),
            favouriteSports: JSON.stringify(u.sports),
            personalityTraits: JSON.stringify(u.traits),
            lifestyle: JSON.stringify(u.lifestyle),
            relationshipIntention: u.intention,
            friendshipPreference: u.friendship,
            datingEnabled: u.datingEnabled,
            friendshipEnabled: u.friendshipEnabled,
            activeMode: u.datingEnabled ? "DATING" : "FRIENDSHIP",
            isOnboarded: true,
            discoverable: true,
            promptQuestion: u.promptQ,
            promptAnswer: u.promptA,
          },
        },
        preferences: {
          create: {
            minAge: 18,
            maxAge: 28,
            maxDistanceKm: 40,
            preferredGenders: JSON.stringify(["ALL"]),
            sameUniversityOnly: false,
            personalityFocus: idx % 2 === 0 ? "BALANCED" : "SIMILAR",
            emailNotifications: true,
          },
        },
        photos: {
          create: [
            {
              url: u.avatar,
              caption: "Campus golden hour",
              sortOrder: 0,
              isPrimary: true,
              moderationStatus: idx === 9 ? "PENDING" : "APPROVED",
            },
            {
              url: u.altAvatar,
              caption: "Weekend vibes",
              sortOrder: 1,
              isPrimary: false,
              moderationStatus: "APPROVED",
            },
          ],
        },
      },
    });

    for (const slug of u.interests) {
      const interest = interestBySlug.get(slug);
      if (!interest) continue;
      await prisma.userInterest.create({
        data: { userId: user.id, interestId: interest.id },
      });
    }

    createdUsers.set(u.email, { id: user.id, data: u });
  }

  // Create rich sample interactions for demo account maya@campuscupid.edu
  const maya = createdUsers.get("maya@campuscupid.edu");
  const arjun = createdUsers.get("arjun@campuscupid.edu");
  const sofia = createdUsers.get("sofia@campuscupid.edu");
  const noah = createdUsers.get("noah@campuscupid.edu");
  const elena = createdUsers.get("elena@campuscupid.edu");
  const chloe = createdUsers.get("chloe@campuscupid.edu");
  const dev = createdUsers.get("dev@campuscupid.edu");

  if (maya && arjun) {
    // Mutual DATING match + active conversation
    const [aId, bId] = sortPairIds(maya.id, arjun.id);
    const existingMatch = await prisma.match.findUnique({
      where: { userAId_userBId_mode: { userAId: aId, userBId: bId, mode: "DATING" } },
    });
    if (!existingMatch) {
      await prisma.like.createMany({
        data: [
          { senderId: maya.id, receiverId: arjun.id, mode: "DATING", action: "LIKE" },
          { senderId: arjun.id, receiverId: maya.id, mode: "DATING", action: "SUPER_LIKE" },
        ],
      });
      const compat = computeCompatibility(
        {
          userId: maya.id,
          age: maya.data.age,
          gender: maya.data.gender,
          university: maya.data.university,
          department: maya.data.department,
          yearOfStudy: maya.data.yearOfStudy,
          city: maya.data.city,
          latitude: maya.data.lat,
          longitude: maya.data.lon,
          hobbies: maya.data.hobbies,
          favouriteMusic: maya.data.music,
          favouriteMovies: maya.data.movies,
          favouriteSports: maya.data.sports,
          personalityTraits: maya.data.traits,
          lifestyle: maya.data.lifestyle,
          relationshipIntention: maya.data.intention,
          friendshipPreference: maya.data.friendship,
          interests: maya.data.interests.map((s) => interestBySlug.get(s)?.name ?? s),
        },
        {
          userId: arjun.id,
          age: arjun.data.age,
          gender: arjun.data.gender,
          university: arjun.data.university,
          department: arjun.data.department,
          yearOfStudy: arjun.data.yearOfStudy,
          city: arjun.data.city,
          latitude: arjun.data.lat,
          longitude: arjun.data.lon,
          hobbies: arjun.data.hobbies,
          favouriteMusic: arjun.data.music,
          favouriteMovies: arjun.data.movies,
          favouriteSports: arjun.data.sports,
          personalityTraits: arjun.data.traits,
          lifestyle: arjun.data.lifestyle,
          relationshipIntention: arjun.data.intention,
          friendshipPreference: arjun.data.friendship,
          interests: arjun.data.interests.map((s) => interestBySlug.get(s)?.name ?? s),
        },
        null,
        null,
        "DATING"
      );

      const match = await prisma.match.create({
        data: {
          userAId: aId,
          userBId: bId,
          mode: "DATING",
          compatibilityScore: compat.score,
          explanations: JSON.stringify(compat.explanations),
          status: "ACTIVE",
        },
      });

      const conv = await prisma.conversation.create({
        data: {
          matchId: match.id,
          userAId: aId,
          userBId: bId,
          lastMessageAt: new Date(Date.now() - 8 * 60 * 1000),
          lastMessagePreview: "North Gate coffee at 4pm sounds perfect ✨",
        },
      });

      await prisma.message.createMany({
        data: [
          {
            conversationId: conv.id,
            senderId: arjun.id,
            content: "Hey Maya! Saw we both have Tame Impala and late-night coffee shops on repeat ☕",
            createdAt: new Date(Date.now() - 48 * 60 * 1000),
            readAt: new Date(Date.now() - 45 * 60 * 1000),
          },
          {
            conversationId: conv.id,
            senderId: maya.id,
            content: "Haha guilty! Also your prompt about sci-fi films caught my eye—have you seen Arrival?",
            createdAt: new Date(Date.now() - 32 * 60 * 1000),
            readAt: new Date(Date.now() - 28 * 60 * 1000),
          },
          {
            conversationId: conv.id,
            senderId: arjun.id,
            content: "Top 3 film of all time honestly! Want to grab iced oat lattes after studio today?",
            createdAt: new Date(Date.now() - 18 * 60 * 1000),
            readAt: new Date(Date.now() - 14 * 60 * 1000),
          },
          {
            conversationId: conv.id,
            senderId: maya.id,
            content: "North Gate coffee at 4pm sounds perfect ✨",
            createdAt: new Date(Date.now() - 8 * 60 * 1000),
          },
        ],
      });

      await prisma.notification.createMany({
        data: [
          {
            userId: maya.id,
            actorId: arjun.id,
            type: "MATCH",
            title: "It's a Match with Arjun!",
            body: `You and Arjun share ${compat.score}% compatibility in Dating Mode.`,
            link: `/chat/${conv.id}`,
          },
          {
            userId: arjun.id,
            actorId: maya.id,
            type: "MESSAGE",
            title: "New message from Maya Lin",
            body: "North Gate coffee at 4pm sounds perfect ✨",
            link: `/chat/${conv.id}`,
          },
        ],
      });
    }
  }

  // Mutual FRIENDSHIP match between Maya and Chloe
  if (maya && chloe) {
    const [aId, bId] = sortPairIds(maya.id, chloe.id);
    const exists = await prisma.match.findUnique({
      where: { userAId_userBId_mode: { userAId: aId, userBId: bId, mode: "FRIENDSHIP" } },
    });
    if (!exists) {
      await prisma.like.createMany({
        data: [
          { senderId: maya.id, receiverId: chloe.id, mode: "FRIENDSHIP", action: "LIKE" },
          { senderId: chloe.id, receiverId: maya.id, mode: "FRIENDSHIP", action: "LIKE" },
        ],
      });
      const match = await prisma.match.create({
        data: {
          userAId: aId,
          userBId: bId,
          mode: "FRIENDSHIP",
          compatibilityScore: 84,
          explanations: JSON.stringify([
            { category: "interests", label: "Shared love for coffee culture & creative nights" },
            { category: "campus", label: "Both studying at Horizon State University" },
          ]),
          status: "ACTIVE",
        },
      });
      await prisma.conversation.create({
        data: {
          matchId: match.id,
          userAId: aId,
          userBId: bId,
        },
      });
    }
  }

  // Incoming likes for Maya (so Likes page feels alive right away!)
  if (maya && noah && elena && sofia) {
    await prisma.like.upsert({
      where: { senderId_receiverId_mode: { senderId: noah.id, receiverId: maya.id, mode: "DATING" } },
      update: {},
      create: { senderId: noah.id, receiverId: maya.id, mode: "DATING", action: "LIKE" },
    });
    await prisma.like.upsert({
      where: { senderId_receiverId_mode: { senderId: elena.id, receiverId: maya.id, mode: "FRIENDSHIP" } },
      update: {},
      create: { senderId: elena.id, receiverId: maya.id, mode: "FRIENDSHIP", action: "SUPER_LIKE" },
    });
    const existingLikeNotif = await prisma.notification.findFirst({
      where: { userId: maya.id, actorId: noah.id, type: "LIKE" },
    });
    if (!existingLikeNotif) {
      await prisma.notification.create({
        data: {
          userId: maya.id,
          actorId: noah.id,
          type: "LIKE",
          title: "Someone liked your profile!",
          body: "Noah Jackson sent you a like in Dating Mode.",
          link: "/likes",
        },
      });
    }
    const existingFriendNotif = await prisma.notification.findFirst({
      where: { userId: maya.id, actorId: elena.id, type: "SUPER_LIKE" },
    });
    if (!existingFriendNotif) {
      await prisma.notification.create({
        data: {
          userId: maya.id,
          actorId: elena.id,
          type: "SUPER_LIKE",
          title: "You got a Friendship Spark!",
          body: "Elena Vance wants to connect in Friendship Mode.",
          link: "/likes",
        },
      });
    }
  }

  // Seed one sample open report for admin moderation queue demonstration
  if (sofia && dev) {
    const existingReport = await prisma.report.findFirst({
      where: { reporterId: sofia.id, reportedUserId: dev.id },
    });
    if (!existingReport) {
      await prisma.report.create({
        data: {
          reporterId: sofia.id,
          reportedUserId: dev.id,
          reason: "SPAM",
          details: "[DEMO SAMPLE REPORT] Repeated promotional club links posted in bio — queued for admin verification.",
          status: "OPEN",
        },
      });
    }
  }

  console.log("Campus Cupid 2.0 seed complete!");
  console.log("  Demo Student: maya@campuscupid.edu / CupidDemo!2026");
  console.log("  Demo Student: arjun@campuscupid.edu / CupidDemo!2026");
  console.log("  Demo Admin:   admin@campuscupid.edu / AdminCupid!2026");
}

seed()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
