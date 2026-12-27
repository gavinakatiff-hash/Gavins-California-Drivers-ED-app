// Section definitions for Gavin's Applications Directory
const APP_SECTIONS = [
    {
        id: "games",
        label: "Games",
        icon: "🎮",
        title: "Games",
        subtitle: "Fast-paced browser arcade games & playable experiments",
        emptyIcon: "🕹️",
        emptyTitle: "More Games Coming Soon",
        emptyText: "New playable arcade games will appear right here."
    },
    {
        id: "educational",
        label: "Educational",
        icon: "🎓",
        title: "Educational",
        subtitle: "Interactive study tools, practice tests & learning apps",
        emptyIcon: "📚",
        emptyTitle: "More Study Tools Coming Soon",
        emptyText: "New educational apps and interactive guides will appear right here."
    },
    {
        id: "businesses",
        label: "Businesses",
        icon: "💼",
        title: "Businesses",
        subtitle: "Ventures, services & business web projects",
        emptyIcon: "🚀",
        emptyTitle: "Business Projects Coming Soon",
        emptyText: "Upcoming business websites, ventures, and client tools will be showcased here."
    }
];

// Directory registry of Gavin's applications and projects
const APPS_DIRECTORY = [
    {
        id: "gotta-go-faster",
        section: "games",
        title: "Gotta Go Faster",
        icon: "🚓",
        tagline: "8-Heist Police Chase Getaway Arcade",
        description: "Pick up your 3-person crew outside 8 scaling robbery locations, outrun the police swarm with nitro boosts, reach the safehouse, and spend your heist coins on car upgrades.",
        category: "Arcade Game",
        tags: ["Police Chase", "8 Heists", "Upgrades", "Web Audio"],
        status: "Live",
        statusType: "live",
        featured: false,
        actionType: "page",
        actionUrl: "/gotta-go-faster/"
    },
    {
        id: "pow-day",
        section: "games",
        title: "Pow Day",
        icon: "⛷️",
        tagline: "Side-Scroller Ski Tricks & Coin Arcade",
        description: "Carve down endless mountain slopes, launch off jump kickers, chain mid-air flips and grabs for combo multipliers, and collect golden coin arcs.",
        category: "Arcade Game",
        tags: ["Ski Game", "Tricks & Combos", "Canvas 60fps", "Web Audio"],
        status: "Live",
        statusType: "live",
        featured: false,
        actionType: "page",
        actionUrl: "/pow-day/"
    },
    {
        id: "quick-create",
        section: "businesses",
        title: "Quick Create",
        icon: "🎬",
        tagline: "Free Animated Commercial Video Studio (10s / 30s / 1m)",
        description: "Type one prompt about your business or app to generate a custom 2D animated social video ad with lip-synced talking characters, a live product demo mockup, and US English neural voices.",
        category: "Business & Marketing",
        tags: ["Lip-Sync Characters", "10s / 30s / 1m", "Live App Mockup", "MP4 Export"],
        status: "Live",
        statusType: "live",
        featured: false,
        actionType: "page",
        actionUrl: "/quick-create/"
    },
    {
        id: "ca-dmv",
        section: "educational",
        title: "California DMV Practice Test",
        icon: "🐻",
        tagline: "120 Interactive Questions with Visual Diagrams",
        description: "Comprehensive California DMV driver's license practice test with instant feedback, custom SVG road diagrams, adaptive review, and full handbook explanations.",
        category: "Education & DMV",
        tags: ["PWA", "DMV Prep", "Interactive", "Offline Ready"],
        status: "Live",
        statusType: "live",
        featured: true,
        actionType: "internal", // launches the built-in DMV question app
        actionUrl: "#dmv"
    }
];

window.APP_SECTIONS = APP_SECTIONS;
window.APPS_DIRECTORY = APPS_DIRECTORY;
