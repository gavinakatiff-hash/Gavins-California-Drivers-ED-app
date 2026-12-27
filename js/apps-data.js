// Section definitions for Gavin's Applications Directory
const APP_SECTIONS = [
    {
        id: "games",
        label: "Games",
        icon: "🎮",
        title: "Games",
        subtitle: "Playable browser arcade games",
        emptyIcon: "🕹️",
        emptyTitle: "More Games Coming Soon",
        emptyText: "New playable arcade games will appear right here."
    },
    {
        id: "educational",
        label: "Educational",
        icon: "🎓",
        title: "Educational",
        subtitle: "Interactive study tools & practice tests",
        emptyIcon: "📚",
        emptyTitle: "More Study Tools Coming Soon",
        emptyText: "New educational apps and study guides will appear right here."
    },
    {
        id: "businesses",
        label: "Businesses",
        icon: "💼",
        title: "Businesses",
        subtitle: "Creative tools & business web apps",
        emptyIcon: "🚀",
        emptyTitle: "More Business Projects Coming Soon",
        emptyText: "Upcoming business websites and tools will be showcased here."
    }
];

// Directory registry of Gavin's applications and projects
const APPS_DIRECTORY = [
    {
        id: "quick-create",
        section: "businesses",
        title: "Quick Create",
        icon: "🎬",
        tagline: "Animated Commercial Video Studio",
        description: "Turn one prompt into a 2D animated commercial with lip-synced talking characters, live product mockups, and natural US English voices.",
        category: "Business & Marketing",
        tags: ["10s / 30s / 1m", "Lip-Sync Studio", "100% Free"],
        status: "Live",
        statusType: "live",
        featured: true,
        ctaLabel: "Open Studio →",
        actionType: "page",
        actionUrl: "/quick-create/"
    },
    {
        id: "gotta-go-faster",
        section: "games",
        title: "Gotta Go Faster",
        icon: "🚓",
        tagline: "Police Chase Getaway Arcade",
        description: "Pick up your 3-person crew across 8 city heists, drift corners, outrun the police swarm with nitro boosts, and upgrade your getaway car.",
        category: "Arcade Game",
        tags: ["8 Heists", "City Drift", "Upgrades"],
        status: "Live",
        statusType: "live",
        featured: false,
        ctaLabel: "Play Game →",
        actionType: "page",
        actionUrl: "/gotta-go-faster/"
    },
    {
        id: "pow-day",
        section: "games",
        title: "Pow Day",
        icon: "⛷️",
        tagline: "Side-Scroller Ski Tricks Arcade",
        description: "Carve endless mountain slopes, launch off kickers, chain mid-air flips and grabs for big combos, and climb the live leaderboards.",
        category: "Arcade Game",
        tags: ["Ski Tricks", "Combos", "Leaderboard"],
        status: "Live",
        statusType: "live",
        featured: false,
        ctaLabel: "Play Game →",
        actionType: "page",
        actionUrl: "/pow-day/"
    },
    {
        id: "ca-dmv",
        section: "educational",
        title: "California DMV Practice Test",
        icon: "🐻",
        tagline: "120 Adaptive Practice Questions",
        description: "Mobile-first California DMV permit prep with custom SVG road sign diagrams, instant feedback, and handbook explanations.",
        category: "Education & DMV",
        tags: ["120 Questions", "Visual Signs", "Offline Ready"],
        status: "Live",
        statusType: "live",
        featured: false,
        ctaLabel: "Start Practice →",
        actionType: "internal", // launches the built-in DMV question app
        actionUrl: "#dmv"
    }
];

window.APP_SECTIONS = APP_SECTIONS;
window.APPS_DIRECTORY = APPS_DIRECTORY;
