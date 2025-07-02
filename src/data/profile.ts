import {
  FairAppCover,
  FairAppSellerFirst,
  FairAppOrderTicket,
  FairAppNotification,
  FairAppBuyerSearch,
} from "../images/projects/fair-app";
import { AIConversation, AIIntroPage } from "../images/projects/fair-ai";
import {
  MixWebDaw,
  MixWebHome,
  MixWebWorkspace,
  MixFeed,
  MixPlayer,
  MixWorkspace,
  MixChat,
  MixMixer,
} from "../images/projects/mixaudio";
import { NeuSynthWorkspace } from "../images/projects/neusynth";

export const profile = {
  name: "Abboskhon Sobirov",
  role: "Lead Mobile Developer & Software Engineer",
  focus: ["Mobile apps", "Complex web platforms", "Audio technology", "AI"],
  summary:
    "Computer Science graduate of UNIST. I build commercial web, mobile and audio products from first concept to production release. Currently Lead Mobile Developer at Neutune and a core engineer on its web platforms.",
  location: "Daejeon, South Korea",
  email: "constructorlib@gmail.com",
  github: "https://github.com/abboskhon-dev",
  linkedin: "https://www.linkedin.com/in/abboskhon-sobirov/",
  cv: "abboskhon-cv.pdf",
};

export interface Project {
  id: string;
  name: string;
  tagline: string;
  url?: string;
  company: string;
  companyUrl?: string;
  role: string;
  period?: string;
  version?: string;
  stack: string[];
  summary: string;
  highlights: string[];
  gallery?: { src: string; alt: string }[];
  parts?: Part[];
}

export interface Part {
  label: string;
  stack: string[];
  highlights: string[];
  gallery?: { src: string; alt: string }[];
}

export const experience: Project[] = [
  {
    id: "mixaudio",
    name: "MixAudio",
    tagline: "Play songs and remake them by chatting with an AI that rearranges the stems",
    url: "https://mix.audio/",
    company: "Neutune",
    companyUrl: "https://neutune.com/",
    role: "Lead Mobile Developer",
    period: "Nov 2025 — Present",
    stack: [],
    summary:
      "MixAudio lets people play songs and remixes and remake them by asking an AI agent to rearrange the individual instrument tracks, on the web and on phones. I started the iOS and Android app from an empty repo, wrote 93% of its code and shipped it through 0.9.2; on the web I built the recording workflow, undo/redo, the queue and the studio's virtualized track grid.",
    highlights: [],
    parts: [
      {
        label: "iOS & Android",
        stack: ["React Native", "Expo", "C++", "Skia", "TypeScript"],
        highlights: [
          "Cut memory on the stem screen from 1.7 GB to 0.55 GB on a Galaxy S21 by keeping decoded stems in memory-mapped files instead of RAM, and fixed a leak of about 80 MB per visit, now about 6 MB.",
          "Made playback cheaper: shared clip buffers instead of a copy per stem, fast paths for settled parameters, and output moved off an underrunning low-latency stream. Between 0.9.1 and 0.9.2 the audio callback fell from 27–29% to 16% of one core on a 15-stem mix with effects (Galaxy S21, release build).",
          "Patched the react-native-audio-api engine in C++: a two-stage convolver for reverb, a feedback-delay node, separate output buffers for nodes with several consumers, and a shared worklet runtime that fixed a crash.",
          "Ported the web reverb, delay and Signalsmith time-stretch to native nodes, with parity checks against Chrome: reverb and delay at zero lag and a residual of -60 dB or lower, time-stretch spectra within -50 dB.",
          "Made the feed and players smoother: streamed playback instead of decoding whole files, covers drawn off the JS thread with Skia, and a progress bar that no longer redraws the screen every frame.",
          "Built the test suite (91 test files, about 630 cases) and signed over-the-air updates without EAS.",
        ],
        gallery: [
          { src: MixFeed, alt: "MixAudio feed" },
          { src: MixPlayer, alt: "Now playing" },
          { src: MixWorkspace, alt: "Workspace projects" },
          { src: MixChat, alt: "AI chat session rearranging a song" },
          { src: MixMixer, alt: "Stem mixer with per-stem effects" },
        ],
      },
      {
        label: "Web",
        stack: ["Vue 3", "Nuxt", "TypeScript", "Web Audio", "Web Workers"],
        highlights: [
          "Roughly halved time to first sound: playback starts once the first second of every stem has loaded. On simulated Fast 4G a 13-stem song went from 3.65 s to 1.78 s.",
          "Built the recording workflow: punch-in and punch-out recording, take lists and take merging, plus undo/redo across the studio and stem import.",
          "Removed the freeze on every mute and solo: loudness is now measured in cancellable time slices, cached by what's rendered and reused on undo.",
          "Virtualized the studio's track grid in both directions, with one shared context menu and tooltip per grid and full keyboard navigation that snaps to clip and section edges.",
          "Built the queue and up-next panel, the workspace bottom player, the global chat panel, generative cover art and subscription gating.",
          "Added Storybook coverage for the core components and Cypress end-to-end tests for the critical flows.",
        ],
        gallery: [
          { src: MixWebDaw, alt: "Web studio: AI chat beside a 15-stem multitrack arrangement" },
          { src: MixWebHome, alt: "Web home" },
          { src: MixWebWorkspace, alt: "Web workspace" },
        ],
      },
    ],
  },
  {
    id: "neusynth",
    name: "NeuSynth",
    tagline: "AI sample-generation plugin for music software (VST3 / AU)",
    url: "https://www.neusynth.com/",
    company: "Neutune",
    companyUrl: "https://neutune.com/",
    role: "Audio Plugin Engineer",
    period: "Aug 2026 — Present",
    version: "1.4.0",
    stack: ["C++20", "JUCE", "Vue 3", "TypeScript", "Nuxt"],
    summary:
      "A plugin that generates audio samples with AI inside music software such as Cubase and Logic. I've worked on it since v0.1.",
    highlights: [
      "Built musical key detection in C++ from scratch, with a benchmark tool that scores it the way the MIREX research evaluations do.",
      "Recovered generations interrupted by a dropped connection, and added audio trimming and context range selection.",
      "Built the plugin's first redesign: design tokens and a set of UI primitives.",
      "Added saving, searching, favoriting and reloading of generated audio.",
      "Built the Nuxt landing site and localized the plugin and the site into English and Korean, replacing hard-coded strings with error codes across the C++/JS bridge.",
      "Split a 3,659-line JUCE editor into 8 per-concern files, and fixed Cubase host integration.",
    ],
    gallery: [
      { src: NeuSynthWorkspace, alt: "NeuSynth workspace: context audio, instrument targets and generate controls" },
    ],
  },
  {
    id: "orderai",
    name: "OrderAI",
    tagline: "AI order automation over KakaoTalk",
    url: "https://wwbw.ai/",
    company: "WWBW",
    companyUrl: "https://wwbw.ai/",
    role: "Founding Engineer",
    period: "Jun 2024 — Jul 2025",
    stack: ["React", "JavaScript", "Flutter", "LLM"],
    summary:
      "A B2B platform that uses AI to take and manage orders through KakaoTalk. I helped take it from first concept to a working commercial product.",
    highlights: [
      "Helped build a multi-agent AI ordering system that reads both text and images.",
      "Shipped the cross-platform B2B app for iOS and Android with Flutter and JavaScript.",
      "Added image optimization and PDF/Excel export.",
      "WWBW went on to raise KRW 800 million through ReVentures and the TIPS program.",
    ],
    gallery: [
      { src: FairAppCover, alt: "OrderAI web app overview" },
      { src: AIIntroPage, alt: "AI ordering assistant start screen" },
      { src: AIConversation, alt: "AI agent processing an order conversation" },
      { src: FairAppSellerFirst, alt: "Seller dashboard" },
      { src: FairAppOrderTicket, alt: "Order ticket export" },
      { src: FairAppNotification, alt: "Order notifications" },
      { src: FairAppBuyerSearch, alt: "Buyer search" },
    ],
  },
  {
    id: "tenant",
    name: "Tenant Platform",
    tagline: "Web apps for managing a music catalog and working with artists",
    company: "Neutune",
    companyUrl: "https://neutune.com/",
    role: "Frontend Engineer",
    period: "Nov 2025 — Present",
    stack: ["Nx", "Vue 3", "React", "TypeScript", "Tone.js", "Canvas"],
    summary:
      "A set of internal and partner web apps for running a music catalog.",
    highlights: [
      "Rebuilt the Tagger's section editor, where people mark song sections directly on the audio waveform: a custom canvas waveform renderer and its own audio engine in place of wavesurfer.",
      "Built reporting and usage analytics pages for the admin app.",
    ],
  },
];

export const openSource: Project[] = [
  {
    id: "react-native-audio-api",
    name: "react-native-audio-api",
    tagline: "Software Mansion's audio engine for React Native",
    url: "https://github.com/software-mansion/react-native-audio-api",
    company: "Software Mansion",
    companyUrl: "https://swmansion.com/",
    role: "Merged contributor",
    period: "2026",
    stack: ["C++", "React Native"],
    summary:
      "Six pull requests merged into the native C++ core of Software Mansion's React Native audio engine: two performance changes and four fixes.",
    highlights: [
      "Redesigned the convolver's tail as a second partitioned-convolution stage, cutting incremental reverb cost about 9× (922M to 105M cycles per second) on a Galaxy S21, with output equal within float rounding (PR #1469).",
      "Added fast paths for settled AudioParam values and gain processing: 75% fewer CPU cycles and 81% fewer instructions with 100 parallel gain nodes on a Galaxy S21, bit-identical in unit tests (PR #1495).",
      "Fixed Android output-stream sharing (#1445), looping in AudioBufferSourceNode (#1449), start() duration timing (#1444) and true-stereo convolution gain (#1455). Two shipped in release 1.0.2.",
    ],
  },
  {
    id: "thread-inspector",
    name: "react-native-thread-inspector",
    tagline: "A local flight recorder for React Native freezes",
    url: "https://github.com/abboskhon-dev/react-native-thread-inspector",
    company: "Open source, MIT license",
    role: "Author",
    period: "Nov 2026",
    version: "0.5.0",
    stack: ["C++", "React Native", "Hermes", "Fabric", "Kotlin", "Objective-C++", "Perfetto"],
    summary:
      "When the JS or main thread stalls in a release build, it saves an incident: what was running, how sure it is, and a trace you can open in Perfetto. Nothing leaves the device.",
    highlights: [
      "Lock-free C++ recorder shared by iOS and Android: one fixed-size ring per thread, 64-byte events, 31–41 ns per ring write on a Galaxy S21, not counting the clock read.",
      "Cut idle overhead on a Galaxy S21 from 1.7% to 0.6% of one core, meeting my 1% goal, by having the watchdog probe idle threads less often.",
      "A watchdog probes the JS and main queues every 100 ms, backing off to 500 ms for idle threads, and snapshots the last 5 seconds of history the moment a stall starts.",
      "Each finding states its evidence (direct containment, explicit flow, or temporal overlap only) and reports unattributed time instead of guessing.",
      "Opt-in adapters for Fabric commits, TurboModule calls, React Navigation, Android frame timings and Hermes stack sampling with source-map symbolication; JS stacks can be saved with every incident.",
      "Per-thread CPU-time accounting and, on Android, context-switch counts, plus a CLI that pulls incidents from Android devices, iOS simulators and iPhones, merges them and compares sampling sessions.",
      "Core tested under AddressSanitizer, UBSan and ThreadSanitizer in CI. Overhead measured on a real device with paired runs and bootstrap confidence intervals.",
    ],
  },
  {
    id: "adrive",
    name: "adrive",
    tagline: "CLI and MCP server for driving and diagnosing Android apps over adb",
    url: "https://github.com/abboskhon-dev/adrive",
    company: "Open source, MIT license",
    role: "Author",
    period: "Nov 2026",
    version: "0.2.0",
    stack: ["Node.js", "Java", "Android", "adb", "UiAutomation", "MCP"],
    summary:
      "A small CLI and MCP server that reads and drives installed Android apps, including release builds with looping animations or live audio meters, where UiAutomator-based tools stall waiting for idle.",
    highlights: [
      "Reads the accessibility tree without ever waiting for idle: on an animating screen on a Galaxy S21 it answers in 0.10–0.15 s after the first call, where uiautomator dump fails and a warm Maestro session takes 0.75 s.",
      "adrive mcp serves every command as an MCP tool over stdio for Claude Code, Cursor and other clients; screenshots come back as images.",
      "Installs no APK on the device: a small dex runs from /data/local/tmp with shell privileges.",
      "Diagnoses release builds: CPU per thread, memory and frame jank, audio underruns and buffer sizes, crashes and per-process logs.",
      "adrive run measures a scenario step by step (frames, jank, CPU per thread, memory) and can record a Perfetto trace.",
      "Plain text for people, --json for scripts and AI agents; no npm dependencies. CI runs it on emulators for API 26 to 37.",
    ],
  },
];

export const collaborations: Project[] = [
  {
    id: "lazymobile",
    name: "lazymobile",
    tagline: "MCP server for agent-driven mobile QA",
    company: "Open source",
    role: "Design collaborator",
    period: "2026",
    stack: ["Go", "MCP"],
    summary:
      "Proposed the first MCP tool surface for the project and worked through the design with its maintainer.",
    highlights: [
      "Device control, app lifecycle, bounded logs, screenshots and the safety boundaries around them.",
    ],
  },
];

export const article = {
  title: "What a React Native freeze recorder can prove",
  subtitle:
    "A case study in building a local flight recorder for React Native, and in being honest about where its evidence runs out.",
  url: "https://www.linkedin.com/feed/update/urn:li:activity:7527695526386012160/",
  researchUrl: "https://github.com/abboskhon-dev/react-native-thread-inspector/blob/main/RESEARCH.md",
  date: "Nov 2026",
  points: [
    "Detecting a stall is easy; that \"easy\" part still hid two bugs.",
    "Attribution needs explicit relations, not just time overlap.",
    "React Native internals limit what can be observed.",
    "The idle overhead comes from watchdog probing, not recording.",
  ],
};

export interface ResearchRole {
  org: string;
  url: string;
  role: string;
  period: string;
  location?: string;
  detail?: string;
  interests?: string[];
  ongoing?: string;
  note?: string;
}

export const research: ResearchRole[] = [
  {
    org: "Turan University",
    url: "https://turan-edu.kz/",
    role: "Adjunct Researcher",
    period: "Dec 2026 — Present",
    location: "Almaty, Kazakhstan · Hybrid",
    interests: [
      "Mobile systems and runtime performance",
      "Memory ownership and native-to-JavaScript interoperability",
      "Data compression",
      "On-device large language models",
    ],
    ongoing:
      "Empirical investigation of memory ownership, external memory accounting, and data-transfer overhead in React Native.",
    note: "First-author and co-authored manuscripts in preparation.",
  },
  {
    org: "N2SL Laboratory, UNIST",
    url: "https://n2sl-unist.github.io/n2sl/",
    role: "Research Assistant",
    period: "Mar 2024 — May 2024",
    detail:
      "Explored eBPF-based instrumentation for Android system performance analysis under Prof. Youngbin Im.",
  },
];

export const internships = [
  {
    org: "UNIST",
    url: "https://www.unist.ac.kr/",
    role: "Software Engineering Intern",
    period: "Jun 2021 — Sep 2021",
    detail:
      "Built an automated system that grades student assignments and detects plagiarism.",
  },
];

export const education = {
  school: "Ulsan National Institute of Science and Technology (UNIST)",
  url: "https://www.unist.ac.kr/",
  degree: "B.S. in Computer Science",
  period: "2020 — 2024",
  notes: [
    { text: "UNIST Global Dream Scholarship (2020)" },
    {
      text: "Coupang HackSeoul hackathon (2024)",
      url: "https://github.com/constructorlib/yeetcode",
    },
  ],
};

export const skills = [
  { area: "Systems & Audio", items: ["C++20", "Real-time audio DSP", "JUCE", "Android simpleperf", "Perfetto"] },
  { area: "Mobile", items: ["React Native", "Expo", "iOS & Android", "JSI", "Fabric", "Hermes", "Flutter"] },
  { area: "Tooling", items: ["Kotlin", "Objective-C++", "adb", "Native profiling", "CI/CD", "Automated testing"] },
  { area: "Web", items: ["TypeScript", "Vue", "Nuxt", "React", "Web Audio", "Skia", "Canvas"] },
  { area: "AI", items: ["LLM integration", "Multi-agent workflows"] },
];
