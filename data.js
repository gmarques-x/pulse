export const EDITION_META = {
  publication: "pulse",
  tagline: "Lisboa & Global Daily Desk",
  location: "Lisboa, PT",
  weather: {
    tempC: 15,
    condition: "Partly cloudy",
    highC: 17,
    lowC: 10,
    windKmh: 16
  },
  defaultRefreshMinutes: 5
};

export const RSS_FEEDS = [
  { id: "bbc-world", section: "world", name: "BBC World", url: "https://feeds.bbci.co.uk/news/world/rss.xml", enabled: true },
  { id: "guardian-world", section: "world", name: "The Guardian", url: "https://www.theguardian.com/world/rss", enabled: true },
  { id: "publico", section: "portugal", name: "Público", url: "https://feeds.feedburner.com/PublicoRSS", enabled: true },
  { id: "observador", section: "portugal", name: "Observador", url: "https://observador.pt/feed/", enabled: true },
  { id: "eco-pt", section: "portugal", name: "ECO Economia", url: "https://eco.sapo.pt/feed/", enabled: true },
  { id: "google-ai", section: "ai", name: "Google AI Blog", url: "https://blog.google/technology/ai/rss/", enabled: true },
  { id: "ars-ai", section: "ai", name: "Ars Technica", url: "https://feeds.arstechnica.com/arstechnica/technology-lab", enabled: true },
  { id: "cloudflare", section: "networking", name: "Cloudflare Blog", url: "https://blog.cloudflare.com/rss/", enabled: true },
  { id: "apnic", section: "networking", name: "APNIC Blog", url: "https://blog.apnic.net/feed/", enabled: true },
  { id: "krebs", section: "cybersecurity", name: "Krebs on Security", url: "https://krebsonsecurity.com/feed/", enabled: true },
  { id: "thehackernews", section: "cybersecurity", name: "The Hacker News", url: "https://feeds.feedburner.com/TheHackersNews", enabled: true },
  { id: "tomshardware", section: "gadgets", name: "Tom's Hardware", url: "https://www.tomshardware.com/feeds/all", enabled: true },
  { id: "rpi-news", section: "hardware", name: "Raspberry Pi News", url: "https://www.raspberrypi.com/news/feed/", enabled: true },
  { id: "hackaday", section: "hardware", name: "Hackaday", url: "https://hackaday.com/blog/feed/", enabled: true },
  { id: "3dpi", section: "printing3d", name: "3D Printing Industry", url: "https://3dprintingindustry.com/feed/", enabled: true },
  { id: "prusa-blog", section: "printing3d", name: "Prusa Blog", url: "https://blog.prusa3d.com/feed/", enabled: true },
  { id: "canary-media", section: "greentech", name: "Canary Media", url: "https://www.canarymedia.com/rss.rss", enabled: true },
  { id: "electrek", section: "greentech", name: "Electrek", url: "https://electrek.co/feed/", enabled: true },
  { id: "pt-events", section: "social-pt", name: "Eventos PT", url: "https://news.google.com/rss/search?q=(Lisboa+OR+Porto)+(concerto+OR+exposi%C3%A7%C3%A3o+OR+festival+OR+fim-de-semana)&hl=pt-PT&gl=PT&ceid=PT:pt-150", enabled: true },
  { id: "pumpkin-pt", section: "kids-pt", name: "Pumpkin.pt", url: "https://pumpkin.pt/feed/", enabled: true },
  { id: "benfica-news", section: "benfica", name: "SL Benfica Live", url: "https://news.google.com/rss/search?q=%22SL+Benfica%22+OR+Benfica&hl=pt-PT&gl=PT&ceid=PT:pt-150", enabled: true },
  { id: "maisfutebol", section: "sports", name: "Maisfutebol", url: "https://maisfutebol.iol.pt/rss", enabled: true }
];

export const INITIAL_DATA = {
  world: {
    lead: {
      title: "European Union and G7 agree on unified cross-border grid and sovereign cloud compact",
      summary: "Energy ministers and digital commissioners finalized joint financing rules for subsea interconnectors, automated grid balancing, and federated European AI compute corridors starting in early 2027.",
      source: "Financial Times",
      minutesAgo: 12,
      url: "https://www.ft.com/world",
      image: "assets/world-lead.jpg",
      imageAlt: "European institutional and financial district skyline at dawn"
    },
    stories: [
      {
        title: "Central banks signal steady winter rate path as core services inflation cools",
        summary: "Frankfurt and London policymakers pointed to easing wage pressure while flagging energy logistics as the main risk for Q1.",
        source: "Reuters",
        minutesAgo: 19,
        url: "https://www.reuters.com/world/"
      },
      {
        title: "Global subsea cable operators deploy optical sensing to detect anchor drags in real time",
        summary: "Atlantic and Mediterranean consortia activated distributed acoustic monitoring across twelve high-capacity trunk routes.",
        source: "BBC World",
        minutesAgo: 34,
        url: "https://www.bbc.com/news/world"
      },
      {
        title: "Japan and South Korea expand semiconductor materials pact with shared reserve buffers",
        summary: "Tokyo and Seoul signed a five-year supply resilience mechanism covering photoresists and advanced packaging substrates.",
        source: "Associated Press",
        minutesAgo: 48,
        url: "https://apnews.com/world-news"
      },
      {
        title: "ICAO publishes new automated air traffic flow standard for North Atlantic winter corridors",
        summary: "Dynamic trajectory optimization aims to cut transatlantic fuel burn by up to 4.5 percent during peak jet-stream shifts.",
        source: "The Economist",
        minutesAgo: 72,
        url: "https://www.economist.com/international"
      }
    ]
  },

  portugal: {
    lead: {
      title: "Lisboa e Porto aceleram expansão da rede ferroviária suburbana com novos comboios elétricos",
      summary: "O plano plurianual de mobilidade confirma entregas escalonadas para as linhas de Sintra, Azambuja e Aveiro, acompanhadas pela modernização da sinalização digital nas entradas metropolitanas.",
      source: "Público",
      minutesAgo: 9,
      url: "https://www.publico.pt/",
      image: "assets/portugal-lead.jpg",
      imageAlt: "Lisbon Tagus riverfront and Ponte 25 de Abril in clear morning light"
    },
    stories: [
      {
        title: "Exportações portuguesas de tecnologia e engenharia sobem 11% no acumulado do ano",
        summary: "Dados do INE mostram crescimento sustentado nos serviços digitais, equipamentos industriais e centros de competência no Norte e Centro.",
        source: "ECO",
        minutesAgo: 21,
        url: "https://eco.sapo.pt/"
      },
      {
        title: "Governo apresenta calendário para simplificação do licenciamento municipal de habitação",
        summary: "A plataforma única nacional integrará pareceres de património e ambiente com prazos vinculativos a partir do segundo trimestre.",
        source: "Expresso",
        minutesAgo: 38,
        url: "https://expresso.pt/"
      },
      {
        title: "Sines reforça capacidade portuária e ligação a cabos submarinos para o Atlântico Sul",
        summary: "Novas estações de amarração e subestações dedicadas posicionam o corredor alentejano como porta de entrada de dados na Europa.",
        source: "Observador",
        minutesAgo: 55,
        url: "https://observador.pt/"
      },
      {
        title: "SNS alarga teledermatologia e receitas inteligentes a mais 42 unidades locais de saúde",
        summary: "A integração nos centros de saúde reduz tempos médios de triagem hospitalar em distritos do interior.",
        source: "RTP Notícias",
        minutesAgo: 68,
        url: "https://www.rtp.pt/noticias/"
      }
    ]
  },

  socialTrends: [
    {
      platform: "x",
      region: "Portugal",
      topic: "#SLBenfica",
      volume: "48.2K posts",
      context: "Matchday buildup ahead of European night at Estadio da Luz and starting XI debate.",
      url: "https://x.com/search?q=%23SLBenfica"
    },
    {
      platform: "x",
      region: "Global",
      topic: "Gemini Agent Workflows",
      volume: "91.4K posts",
      context: "Developers sharing local tool-use benchmarks and multi-agent coding demos.",
      url: "https://x.com/search?q=Gemini%20AI"
    },
    {
      platform: "instagram",
      region: "Portugal",
      topic: "Mercados de Natal em Lisboa",
      volume: "19.6K reels",
      context: "Rossio, Campo Pequeno and Wonderland Lisboa evening guides trending across local creators.",
      url: "https://www.instagram.com/explore/tags/lisboa/"
    },
    {
      platform: "x",
      region: "Portugal",
      topic: "Carris & CP Horários",
      volume: "14.1K posts",
      context: "Commuters reacting to the new metropolitan rail investment timeline.",
      url: "https://x.com/search?q=CP%20Comboios"
    },
    {
      platform: "instagram",
      region: "Global",
      topic: "Raspberry Pi Home Labs",
      volume: "32.8K reels",
      context: "Compact 10-inch mini-racks running local DNS, Home Assistant, and PoE HATs.",
      url: "https://www.instagram.com/explore/tags/homelab/"
    },
    {
      platform: "x",
      region: "Global",
      topic: "DNS over QUIC",
      volume: "11.9K posts",
      context: "Network engineers comparing latency drops on enterprise recursive resolvers.",
      url: "https://x.com/search?q=DNS%20over%20QUIC"
    }
  ],

  ai: {
    general: [
      {
        title: "Open-weights reasoning models narrow the latency gap for local developer workstations",
        summary: "New quantized 32B checkpoints achieve single-second token time-to-first-byte on unified-memory laptops without cloud fallback.",
        source: "MIT Technology Review",
        minutesAgo: 26,
        url: "https://www.technologyreview.com/topic/artificial-intelligence/"
      },
      {
        title: "Enterprise teams shift AI budgets from chat pilots to verifiable background automation",
        summary: "Production deployments now prioritize deterministic eval suites, audit logs, and strict sandboxed tool permissions.",
        source: "Ars Technica",
        minutesAgo: 51,
        url: "https://arstechnica.com/ai/"
      },
      {
        title: "European AI Act compliance templates released for open-source model maintainers",
        summary: "Lightweight model cards and training-data summary schemas reduce paperwork for academic and community releases.",
        source: "The Verge AI",
        minutesAgo: 88,
        url: "https://www.theverge.com/ai-artificial-intelligence"
      }
    ],
    googleAi: [
      {
        title: "Google DeepMind details real-time audio and visual grounding improvements in Gemini",
        summary: "Lower end-to-end streaming latency and tighter function-calling accuracy unlock interactive tutoring and live troubleshooting apps.",
        source: "Google DeepMind",
        minutesAgo: 17,
        url: "https://deepmind.google/discover/blog/"
      },
      {
        title: "Google AI Studio adds side-by-side prompt diffing and structured schema evaluators",
        summary: "Developers can replay regression datasets across Flash and Pro tiers and export typed SDK snippets in one click.",
        source: "Google Developers Blog",
        minutesAgo: 44,
        url: "https://developers.googleblog.com/"
      },
      {
        title: "Gemma on-device toolkit introduces WebGPU compilation presets for browser extensions",
        summary: "Client-side summarization and private document triage run locally with zero server round-trips.",
        source: "Google AI Blog",
        minutesAgo: 95,
        url: "https://blog.google/technology/ai/"
      }
    ],
    toolsAndRepos: [
      {
        name: "google-gemini/genai-toolbox",
        kind: "GitHub repo",
        metric: "+2.1k stars today",
        summary: "Composable MCP connectors and typed tool definitions for wiring databases and internal APIs to Gemini agents.",
        url: "https://github.com/trending"
      },
      {
        name: "browser-use/local-pilot",
        kind: "GitHub repo",
        metric: "+1.6k stars today",
        summary: "Deterministic Playwright action recorder that compiles recorded web flows into reproducible agent scripts.",
        url: "https://github.com/trending"
      },
      {
        name: "vllm-project/vllm-edge",
        kind: "Trending tool",
        metric: "+1.3k stars today",
        summary: "Lightweight speculative decoding server built for Apple Silicon and small-office Linux boxes.",
        url: "https://github.com/trending"
      },
      {
        name: "marimo-team/marimo",
        kind: "Trending tool",
        metric: "+940 stars today",
        summary: "Reactive Python notebooks stored as clean Git-friendly scripts with built-in AI cell inspection.",
        url: "https://github.com/trending"
      }
    ],
    tutorials: [
      {
        title: "Build a grounded RSS news summarizer with the Google GenAI SDK and structured JSON",
        source: "Google AI Cookbook",
        readTime: "12 min guide",
        url: "https://github.com/google-gemini/cookbook"
      },
      {
        title: "Evaluating multi-step agent tool calls with deterministic replay harnesses",
        source: "DeepLearning.AI",
        readTime: "18 min tutorial",
        url: "https://www.deeplearning.ai/"
      },
      {
        title: "Running private semantic search over Markdown notes using local embeddings",
        source: "Hugging Face Guides",
        readTime: "10 min walkthrough",
        url: "https://huggingface.co/learn"
      }
    ]
  },

  networking: {
    pulse: [
      { label: "RPKI ROA global coverage", value: "54.8% IPv4 / 61.2% IPv6" },
      { label: "IETF DNSOP active focus", value: "DELEG & SVCB record rollout" },
      { label: "ISC Kea DHCP release", value: "2.6 LTS maintenance" },
      { label: "Root DNS anycast nodes", value: "1,860+ global instances" }
    ],
    stories: [
      {
        title: "IETF DNSOP working group advances DELEG draft for modernizing DNS delegation",
        summary: "The proposal enables encrypted transport signaling and cleaner multi-provider delegation without breaking legacy resolvers.",
        source: "APNIC Blog",
        minutesAgo: 31,
        url: "https://blog.apnic.net/"
      },
      {
        title: "Enterprise DDI teams automate IPAM-to-Terraform drift detection for hybrid campuses",
        summary: "NetBox, Infoblox, and EfficientIP integrations now reconcile VLAN, DHCP scope, and DNS zone state on every pull request.",
        source: "Packet Pushers",
        minutesAgo: 54,
        url: "https://packetpushers.net/"
      },
      {
        title: "Migrating from ISC DHCPd to Kea: high-availability lease synchronization lessons",
        summary: "Operators share production HA tuning patterns, PostgreSQL backend caveats, and zero-downtime subnet cutover checklists.",
        source: "ISC Knowledgebase",
        minutesAgo: 79,
        url: "https://www.isc.org/blogs/"
      },
      {
        title: "Cloudflare observes sharp adoption of DNS over QUIC across mobile enterprise clients",
        summary: "Connection migration keeps resolver sessions intact when corporate handsets roam between Wi-Fi 7 and 5G standalone cells.",
        source: "Cloudflare Blog",
        minutesAgo: 112,
        url: "https://blog.cloudflare.com/"
      },
      {
        title: "NANOG operations report: automating BGP RPKI invalid-route filtering at IXP edges",
        summary: "Real-world case studies from European exchanges show near-zero false positives after automated IRR and ROA validation.",
        source: "NANOG",
        minutesAgo: 145,
        url: "https://www.nanog.org/"
      }
    ]
  },

  cybersecurity: {
    stories: [
      {
        title: "CNCS Portugal alerta para campanhas de phishing direcionadas a portais de faturação",
        summary: "O Centro Nacional de Cibersegurança recomenda autenticação multifator resistente a phishing (FIDO2/Passkeys) e verificação de registos DMARC.",
        source: "CNCS Portugal",
        minutesAgo: 18,
        url: "https://www.cncs.gov.pt/"
      },
      {
        title: "Edge VPN appliances targeted by automated credential-stuffing and session replay kits",
        summary: "Incident responders tracked rapid scanning within six hours of proof-of-concept disclosures, urging strict management-plane isolation.",
        source: "Krebs on Security",
        minutesAgo: 42,
        url: "https://krebsonsecurity.com/"
      },
      {
        title: "DNS tunneling variants abuse encrypted DoH channels to blend C2 beacons into CDN traffic",
        summary: "Protective DNS telemetry and query-entropy analytics remain the highest-signal defense for SOC teams.",
        source: "BleepingComputer",
        minutesAgo: 64,
        url: "https://www.bleepingcomputer.com/"
      },
      {
        title: "OpenSSF releases automated SBOM signing workflow for container build pipelines",
        summary: "Sigstore keyless provenance checks cut supply-chain verification overhead for small security teams.",
        source: "The Hacker News",
        minutesAgo: 98,
        url: "https://thehackernews.com/"
      }
    ],
    advisories: [
      {
        cve: "CVE-2026-48102",
        product: "Enterprise SSL VPN Gateway",
        severity: "Critical",
        status: "Patch available"
      },
      {
        cve: "CVE-2026-47914",
        product: "BIND 9 Recursive Resolver",
        severity: "High",
        status: "Fixed in 9.20.x"
      },
      {
        cve: "CVE-2026-47509",
        product: "Chromium V8 Engine",
        severity: "High",
        status: "Auto-updating"
      },
      {
        cve: "CVE-2026-46881",
        product: "OpenSSH ProxyJump Helper",
        severity: "Medium",
        status: "Mitigated"
      }
    ]
  },

  hardware: {
    gadgets: [
      {
        title: "Wi-Fi 7 tri-band travel routers add WireGuard hardware offload under 8 watts",
        summary: "Benchmarks confirm 1.4 Gbps encrypted throughput from USB-C powered pocket routers suited for remote engineers.",
        source: "Notebookcheck",
        minutesAgo: 35,
        url: "https://www.notebookcheck.net/"
      },
      {
        title: "Análise Pplware: novos mini-PCs silenciosos com NPU integrada para secretária e homelab",
        summary: "Consumo em repouso abaixo de 9W e duas portas Ethernet 2.5GbE tornam estes chassis ideais para Proxmox e DNS local.",
        source: "Pplware",
        minutesAgo: 62,
        url: "https://pplware.sapo.pt/"
      },
      {
        title: "PCIe Gen5 SSD controllers drop idle temperatures with new 6nm silicon revisions",
        summary: "Laptop-grade thermal envelopes finally arrive without noisy active heatsinks.",
        source: "Chips and Cheese",
        minutesAgo: 105,
        url: "https://chipsandcheese.com/"
      }
    ],
    maker: [
      {
        title: "Raspberry Pi OS winter update brings faster Wayland compositing and native NVMe boot diagnostics",
        summary: "Pi 5 and Compute Module 5 owners gain streamlined PCIe Gen3 configuration tools and lower idle power draw.",
        source: "Raspberry Pi News",
        minutesAgo: 28,
        url: "https://www.raspberrypi.com/news/"
      },
      {
        title: "RP2350 PoE network probe monitors DNS latency and DHCP lease health on an e-ink screen",
        summary: "Open-source PCB and MicroPython firmware turn a pocket microcontroller into a field technician's plug-in diagnostic badge.",
        source: "Hackaday",
        minutesAgo: 49,
        url: "https://hackaday.com/"
      },
      {
        title: "Arduino Matter library reaches stable release for local Thread smart-home sensors",
        summary: "Makers can flash battery-powered temperature and air-quality nodes that pair straight into Home Assistant and Apple Home.",
        source: "Arduino Blog",
        minutesAgo: 84,
        url: "https://blog.arduino.cc/"
      },
      {
        title: "CM5 carrier board packs dual 2.5GbE SFP cages into a fanless aluminum DIN-rail case",
        summary: "Aimed at edge telemetry and small-branch OpenWrt deployments with redundant DC input.",
        source: "CNX Software",
        minutesAgo: 129,
        url: "https://www.cnx-software.com/"
      }
    ],
    printing3dNews: [
      {
        title: "CoreXY toolchanger kits push multi-material purge waste down by 80% on desktop printers",
        summary: "Independent nozzle parking makes mixing PETG structural frames with TPU gaskets practical on home workbenches.",
        source: "All3DP",
        minutesAgo: 24,
        url: "https://all3dp.com/"
      },
      {
        title: "Klipper adaptive input shaping cuts ringing on high-speed ASA and nylon functional prints",
        summary: "Automated accelerometer calibration profiles now run in under ninety seconds before tall mechanical jobs.",
        source: "CNC Kitchen",
        minutesAgo: 53,
        url: "https://www.cnckitchen.com/"
      },
      {
        title: "PrusaSlicer and OrcaSlicer expand scarf-joint seam tuning and automatic overhang cooling",
        summary: "Cleaner cylindrical walls and stronger functional brackets arrive with zero manual G-code edits.",
        source: "Prusa Blog",
        minutesAgo: 92,
        url: "https://blog.prusa3d.com/"
      }
    ],
    printing3dInstagram: [
      {
        topic: "#Gridfinity Rack & Desk Organizers",
        volume: "44.2K reels",
        context: "Modular magnetic bins, Raspberry Pi rack trays, and custom cable-management plates trending with makers.",
        url: "https://www.instagram.com/explore/tags/gridfinity/"
      },
      {
        topic: "#3DPrinting Functional Fixes",
        volume: "68.5K reels",
        context: "Before-and-after household repair clips printing custom replacement gears, wall mounts, and router brackets.",
        url: "https://www.instagram.com/explore/tags/3dprinting/"
      },
      {
        topic: "#Voron & CoreXY Time-Lapses",
        volume: "27.1K reels",
        context: "High-speed enclosed builds printing carbon-fiber nylon parts with clean overhead nozzle-cam timelapses.",
        url: "https://www.instagram.com/explore/tags/voron/"
      },
      {
        topic: "#HueForge & Multicolor Prints",
        volume: "31.9K reels",
        context: "Filament-painting wall art and zero-paint multi-filament tabletop pieces dominating maker reels.",
        url: "https://www.instagram.com/explore/tags/hueforge/"
      }
    ]
  },

  greentech: [
    {
      title: "Energias renováveis abasteceram 76% do consumo elétrico em Portugal no último trimestre",
      summary: "Dados da APREN e da REN destacam o contributo combinado da eólica, hídrica e solar fotovoltaica descentralizada na descida do preço grossista.",
      source: "APREN / ECO Verde",
      minutesAgo: 27,
      url: "https://www.apren.pt/"
    },
    {
      title: "Sodium-ion grid batteries enter commercial European substation trials for winter peak shaving",
      summary: "Lower cold-weather degradation and abundant raw materials make sodium cells an attractive complement to LFP packs.",
      source: "Canary Media",
      minutesAgo: 58,
      url: "https://www.canarymedia.com/"
    },
    {
      title: "Bidirectional V2G home chargers gain harmonized EU grid-code certification",
      summary: "Compatible EVs can now automatically discharge during evening tariff peaks and recharge on overnight wind surpluses.",
      source: "Electrek",
      minutesAgo: 91,
      url: "https://electrek.co/"
    },
    {
      title: "Heat-pump adoption accelerates across Southern Europe as dual heating-cooling units drop 18% in cost",
      summary: "New R290 natural-refrigerant split systems deliver higher seasonal efficiency for coastal apartments.",
      source: "Carbon Brief",
      minutesAgo: 134,
      url: "https://www.carbonbrief.org/"
    }
  ],

  socialPt: [
    {
      title: "Noite de Jazz e Vinil na Fábrica Braço de Prata",
      city: "Lisboa",
      when: "Fri 11 Dec · 21:30",
      venue: "Marvila, Lisboa",
      source: "Time Out Lisboa",
      note: "Quarteto acústico ao vivo seguido de feira de vinil independente e petiscos.",
      url: "https://www.timeout.pt/lisboa/pt"
    },
    {
      title: "Mercado de Design e Ilustração no Mercado Ferreira Borges",
      city: "Porto",
      when: "Sat 12 & Sun 13 Dec · 11:00 to 19:00",
      venue: "Ribeira, Porto",
      source: "Time Out Porto",
      note: "Mais de 70 criadores portugueses de cerâmica, serigrafia, livros e gastronomia artesanal.",
      url: "https://www.timeout.pt/porto/pt"
    },
    {
      title: "Retrospetiva de Cinema Europeu Contemporâneo na Cinemateca",
      city: "Lisboa",
      when: "Wed 9 to Sun 13 Dec · 19:00",
      venue: "Rua Barata Salgueiro, Lisboa",
      source: "Público Ípsilon",
      note: "Cópias restauradas em 35mm com conversas moderadas após as sessões de fim de tarde.",
      url: "https://www.publico.pt/ipsilon"
    },
    {
      title: "Concerto de Inverno da Orquestra Clássica do Centro",
      city: "Centro",
      when: "Sat 12 Dec · 21:00",
      venue: "Convento São Francisco, Coimbra",
      source: "Viral Agenda",
      note: "Programa dedicado a compositores ibéricos com bilhetes acessíveis a partir de 12 EUR.",
      url: "https://www.viralagenda.com/"
    },
    {
      title: "Rota das Cataplanas e Concertos Acústicos à Beira-Ria",
      city: "Algarve",
      when: "Sun 13 Dec · 12:30",
      venue: "Olhão & Tavira",
      source: "NiT",
      note: "Restaurantes locais apresentam menus sazonais com música tradicional ao final da tarde.",
      url: "https://www.nit.pt/"
    },
    {
      title: "Exposição Imersiva de Arquitetura Portuguesa no MAAT",
      city: "Lisboa",
      when: "Daily until Feb · 10:00 to 19:00",
      venue: "Belém, Lisboa",
      source: "Agenda Cultural Lisboa",
      note: "Maquetes, fotografia e instalações sonoras sobre a transformação das frentes ribeirinhas.",
      url: "https://www.agendalx.pt/"
    }
  ],

  kidsPt: [
    {
      title: "Oficina de Robótica e Circuitos Criativos para Pequenos Inventores",
      ageGroup: "9-12",
      ageLabel: "Ages 8 to 12",
      city: "Lisboa",
      when: "Sat 12 Dec · 10:30",
      venue: "Pavilhão do Conhecimento, Parque das Nações",
      source: "Pumpkin.pt",
      note: "As crianças montam sensores luminosos e pequenos carros programáveis com monitores.",
      url: "https://pumpkin.pt/"
    },
    {
      title: "Dormindo com os Tubarões e Visita Guiada ao Amanhecer",
      ageGroup: "4-8",
      ageLabel: "Ages 4 to 10",
      city: "Lisboa",
      when: "Sat 12 Dec · 18:30",
      venue: "Oceanário de Lisboa",
      source: "Estrelas e Ouriços",
      note: "Programa familiar com jogos de descoberta marinha e pequeno-almoço junto ao aquário central.",
      url: "https://estrelaseouricos.sapo.pt/"
    },
    {
      title: "Trilho Sensorial e Atelier de Folhas de Inverno no Parque de Serralves",
      ageGroup: "0-3",
      ageLabel: "Ages 2 to 6",
      city: "Porto",
      when: "Sun 13 Dec · 10:00",
      venue: "Fundação de Serralves, Porto",
      source: "Serralves Famílias",
      note: "Passeio guiado ao ar livre pelos jardins seguido de pintura com pigmentos naturais.",
      url: "https://www.serralves.pt/"
    },
    {
      title: "Teatro de Marionetas: O Mistério do Farol Atlântico",
      ageGroup: "4-8",
      ageLabel: "Ages 4 to 8",
      city: "Lisboa",
      when: "Sun 13 Dec · 11:30 & 16:00",
      venue: "LU.CA Teatro Luís de Camões, Ajuda",
      source: "Time Out Miúdos",
      note: "Espetáculo premiado com música ao vivo, duração de 50 minutos e entrada gratuita até aos 3 anos.",
      url: "https://www.timeout.pt/lisboa/pt/miudos"
    },
    {
      title: "Planetário em Família: Viagem às Constelações de Inverno",
      ageGroup: "9-12",
      ageLabel: "Ages 7 to 14",
      city: "Centro",
      when: "Sat 12 Dec · 15:00",
      venue: "Exploratório Ciência Viva, Coimbra",
      source: "Pumpkin.pt",
      note: "Sessão interativa em cúpula 360 graus sobre planetas visíveis no céu português em dezembro.",
      url: "https://pumpkin.pt/"
    },
    {
      title: "Música para Bebés com Instrumentos Acústicos no Museu",
      ageGroup: "0-3",
      ageLabel: "Ages 0 to 3",
      city: "Lisboa",
      when: "Sun 13 Dec · 10:30",
      venue: "Museu Calouste Gulbenkian",
      source: "Estrelas e Ouriços",
      note: "Sessão intimista de estimulação musical com violoncelo e percussão suave em tapete acolchoado.",
      url: "https://estrelaseouricos.sapo.pt/"
    }
  ],

  sports: {
    benficaMatch: {
      lastMatch: {
        competition: "Liga Portugal Betclic",
        home: "SL Benfica",
        away: "SC Braga",
        score: "3 - 1",
        venue: "Estádio da Luz",
        note: "Strong second-half press sealed three points in front of 61,400 supporters."
      },
      nextMatch: {
        competition: "UEFA Champions League",
        fixture: "SL Benfica vs Inter Milan",
        kickoff: "Wed 9 Dec · 20:00 WET",
        venue: "Estádio da Luz, Lisboa",
        broadcast: "Sport TV5 / BTV Pre-match"
      },
      standings: [
        { pos: 1, club: "SL Benfica", played: 13, pts: 34, gd: "+24", highlight: true },
        { pos: 2, club: "Sporting CP", played: 13, pts: 32, gd: "+21", highlight: false },
        { pos: 3, club: "FC Porto", played: 13, pts: 30, gd: "+18", highlight: false },
        { pos: 4, club: "SC Braga", played: 13, pts: 24, gd: "+9", highlight: false }
      ]
    },
    benficaNews: [
      {
        title: "Benfica prepara noite europeia na Luz com meio-campo em máxima rotação e casa cheia garantida",
        summary: "Treino aberto no Seixal confirmou regressos importantes no setor intermédio e lotação esgotada nas bancadas para o duelo desta noite.",
        source: "A Bola",
        minutesAgo: 14,
        url: "https://www.abola.pt/"
      },
      {
        title: "Formação do Seixal soma três novos estreantes na convocatória europeia das águias",
        summary: "A aposta nos jovens médios da equipa B reforça as opções de banco para o calendário intenso de dezembro.",
        source: "Record",
        minutesAgo: 32,
        url: "https://www.record.pt/"
      },
      {
        title: "Modalidades: Benfica vence clássico no hóquei em patins e lidera isolado no futsal masculino",
        summary: "Fim de semana perfeito nos pavilhões da Luz com vitórias também no basquetebol e no futebol feminino.",
        source: "SL Benfica Oficial",
        minutesAgo: 59,
        url: "https://www.slbenfica.pt/"
      },
      {
        title: "Análise tática: como a pressão alta pelas alas aumentou as recuperações no último terço",
        summary: "Os números da Liga Portugal colocam o Benfica no topo da recuperação rápida de bola em zonas adiantadas.",
        source: "Zerozero",
        minutesAgo: 85,
        url: "https://www.zerozero.pt/"
      }
    ],
    broaderSports: [
      {
        title: "Liga dos Campeões: contas dos clubes portugueses para o apuramento direto na fase de liga",
        source: "O Jogo",
        minutesAgo: 41,
        url: "https://www.ojogo.pt/"
      },
      {
        title: "Seleção Portuguesa conhece calendário de preparação para os compromissos de março",
        source: "Zerozero",
        minutesAgo: 74,
        url: "https://www.zerozero.pt/"
      },
      {
        title: "Formula 1 post-season Abu Dhabi tyre test wraps with 2027 aero correlation runs",
        source: "Autosport",
        minutesAgo: 118,
        url: "https://www.autosport.com/"
      }
    ]
  }
};
