// REZ Homes configuration. Swap values here; nothing else needs to change.
// Internal price numbers are working drafts until Shadrick confirms them. Do not show "proposed" badges in the UI.
window.REZ_CONFIG = {
  PAYMENTS_ENABLED: false,              // payment UI records intent only; team confirms offline
  WHATSAPP_NUMBER: "260000000000",      // PLACEHOLDER until the real number is supplied
  WHATSAPP_DISPLAY: "+260 XXX XXX XXX",
  VERIFICATION_FEE: 500,                // K per property per year
  VERIFICATION_PERIOD_DAYS: 365,
  VERIFICATION_FEE_SCOPE: "property",
  LISTING_PERIOD_DAYS: 30,
  OCCUPIED_FOLLOWUP_DAYS: 90,
  PLANS: [
    { id: "starter",  name: "Starter",  price: 200,  listings: 1, photos: 10, tier: 0, tag: "Start here", perks: ["1 active listing", "10 photos", "WhatsApp enquiries", "Views & enquiry stats"] },
    { id: "landlord", name: "Landlord", price: 350,  listings: 5, photos: 10, tier: 1, perks: ["Up to 5 active listings", "10 photos each", "Views & enquiry stats", "Priority inspection booking"], popular: true },
    { id: "pro",      name: "Pro",      price: 1000, listings: 9999, photos: 10, tier: 2, perks: ["Unlimited listings", "10 photos each", "Featured on homepage", "Social media promotion", "Monthly performance report"] }
  ],
  BOOST: { week: 100, minWeeks: 1, maxWeeks: 20, recommendedWeeks: 5 },
  BOOST_DISCOUNT_ENABLED: false,         // off until Justus Q12 (random discounts) is cleared
  BOOST_DISCOUNT_MIN_PCT: 5,
  BOOST_DISCOUNT_MAX_PCT: 15,
  BOOST_PRICE_FLOOR_PER_WEEK: 85,
  BOOST_DISCOUNT_OFFER_HOURS: 24,
  DEMAND_LEVEL: "normal",
  BOOST_DEMAND_RULES: { low: { maxPct: 15 }, normal: { maxPct: 10 }, high: { off: true } },
  INSPECTOR_CERT_DAYS: 365,
  INSPECTOR_CERT_WORDING: "v1",
  AGENT_COMMISSION: 150,                // internal only — public UI must not show amounts
  AGENT_AGREEMENT_VERSION: "v1",
  DELIVERY_ENABLED: false,
  // ----- v7: roles (draft numbers until Shadrick confirms) -----
  // A tenant who is approved as a landlord pays the first month of the plan they pick (PLANS above).
  // A tenant who is approved as an agent pays a one-off agent kit fee: reflector vest, REZ ID card and REZ merchandise.
  AGENT_KIT_FEE: 300,
  AGENT_KIT: ["Reflector vest", "REZ agent ID card", "REZ t-shirt and cap"],
  // Agent pay per approved inspection = size base + travel. Travel is free inside FREE_KM (about a 20-minute walk),
  // then PER_KM for every km after that, capped at MAX_TRAVEL. Shown to the agent on each task; not shown publicly.
  AGENT_PAY: { size: { small: 100, medium: 150, large: 250 }, freeKm: 2, perKm: 10, maxTravel: 200 },
  // Property size band by type (used for agent pay).
  SIZE_BY_TYPE: { room: "small", flat: "small", apartment: "small", boarding: "medium", house: "medium", shop: "medium", land: "large", farm: "large" },
  // Email sign-ups must confirm their email before they can apply, save, list or inspect.
  // Until email sending is switched on, the preview shows the code on screen.
  EMAIL_CODE_ON_SCREEN: true,
  // ----- v7: demo accounts, one per role (admin, tenant, landlord, agent) -----
  // DEMO_LOGINS turns on the #demo page (one tap opens each demo account). The preview has it on; keep it off on the live site.
  // DEMO_PASSWORD: leave blank and the demo accounts open only from those buttons. Shadrick can type a password
  // here himself if he wants to sign in to them with email and password too.
  DEMO_LOGINS: true,
  DEMO_PASSWORD: "",
  // Where this copy keeps its data in the browser. The web preview at /preview/ uses its own prefix so it never mixes with the live site.
  STORAGE_PREFIX: "rezpv_",
  // Shared online database (Supabase). Off here; the preview build switches it on for the demo accounts.
  SHARED_DB: { url: "https://vqqiphmgwuktbmhnxyxc.supabase.co", ref: "vqqiphmgwuktbmhnxyxc", key: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxcWlwaG1nd3VrdGJtaG54eXhjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgwMDAyOTksImV4cCI6MjExMzU3NjI5OX0.lkXH76qo6_coaK_0VQThIXjZ1Vbds0UzsNvg2HGLo7Q" },
  // Payment order: mobile money first, Binance (crypto), PayPal last. No account numbers or wallet addresses in the UI.
  PAY_METHODS: [
    { id: "mtn", name: "MTN Mobile Money", icon: "📱", color: "#FFCB05", group: "mobile" },
    { id: "airtel", name: "Airtel Money", icon: "📲", color: "#E40000", group: "mobile" },
    { id: "binance", name: "Binance (USDT, ETH or BTC)", icon: "₿", color: "#F0B90B", group: "crypto" },
    { id: "paypal", name: "PayPal", icon: "🅿️", color: "#003087", group: "paypal" }
  ]
};
