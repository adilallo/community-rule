interface Pattern {
  title: readonly [string, string];
  text: readonly string[];
  /** What follows the words “In practice:”. */
  practice: string;
  caption?: string;
}

/** The eighteen patterns, in the zine's order and in its own words. */
const PATTERNS = [
  {
    title: ["Lazy", "Consensus"],
    text: [
      "A proposal passes unless someone explicitly objects within a set window of time. Silence counts as consent. This keeps projects and working groups moving without forcing busy organizers to chime in on every routine detail.",
    ],
    practice:
      "A food rescue coordinator posts in the Signal chat on Tuesday: “Switching our Thursday bakery pickup to 8:00 AM unless anyone objects by tomorrow at noon.” Nobody objects, so the change sticks. If someone flags a scheduling conflict, the proposal pauses for a quick fix.",
    caption:
      "High speed cutter going through 190 layers of cloth. Langdon Tent and Awning Company, Wichita, Kansas, June 1941.",
  },
  {
    title: ["Full", "Consensus"],
    text: [
      "Every single member must agree before the group moves forward. It works in small, high-trust crews, then turns into a bureaucratic nightmare once a group passes 30 to 50 people. Applied to day-to-day operations, full consensus turns urgent community response into endless procedural theater. Minor choices get trapped in cycles of meetings-about-meetings while people’s actual needs go unmet.",
      "The relentless demand for unanimous agreement is a joy-killing machine. It burns out committed organizers through sheer administrative tedium. Save full consensus for foundational calls like dissolving the group or adopting core principles. Fetishizing process over action does the state’s job for it by paralyzing mutual aid from the inside.",
    ],
    practice:
      "A twelve-person street medic collective uses full consensus to decide whether to partner with a local clinic for supply storage, since the decision affects everyone’s legal and security exposure.",
  },
  {
    title: ["Consensus Seeking", "with Delegates"],
    text: [
      "Working groups or local collectives send designated representatives to hammer out complex logistics together, then bring refined proposals back to their home crews for final approval. Delegates carry the weight of sustained negotiation so the broader membership does not drown in four-hour regional calls.",
    ],
    practice:
      "Five neighborhood food distros want to split the cost of a shared box truck. Each distro sends one delegate to negotiate the budget, maintenance schedule, and parking rules. Once the delegates reach a workable draft, each group ratifies it independently.",
    caption:
      "A man the record does not name, Julia O’Connor Parker of the electrical workers and Maida Stewart Springer of the ladies’ garment workers. No date, 1935 to 1945. Each ring of people sends one line to the middle.",
  },
  {
    title: ["Modified", "Consensus"],
    text: [
      "The group aims for full agreement, then falls back to a supermajority vote if consensus stalls. Nail down the mechanics ahead of time: who counts as a voting member, what makes quorum, whether the threshold is 2/3 or 3/4, and how votes are tallied. Vague rules invite endless meta-arguments that eat up entire meetings.",
      "Reserve this for structural shifts that change how the whole group operates, including revising your own bylaws or retiring a rule that stopped working. It blocks both the tyranny of fake consensus and the paralysis of a single stubborn holdout.",
    ],
    practice:
      "A mutual aid hub debates signing a two-year lease on a shared warehouse. After two meetings fail to reach unanimous agreement, they trigger a 3/4 supermajority vote of active members to settle the question and move on.",
    caption: "Twelve people in each column.",
  },
  {
    title: ["Sociocracy", "Circles"],
    text: [
      "Work is split into semi-autonomous circles where the people actually doing a task hold decision-making authority over their own domain. One circle runs the weekly food distro, another handles housing support, and a third manages fleet maintenance. Each circle operates independently and stays linked to the rest of the network through elected delegates who carry updates and resource requests between groups.",
      "This cellular model kills central-committee bottlenecks. The folks loading vans every Sunday know what the distro needs far better than a general assembly meeting once a month. Circles stay connected enough to pool power and independent enough to move fast, or even fork off cleanly if a project outgrows its parent group.",
    ],
    practice:
      "The kitchen circle decides to overhaul its allergen labeling system and buys new shelving out of its allocated budget without asking permission from the bail fund circle.",
    caption:
      "Adjustable pattern for drafting garments. Albert McDowell, New York, patented 1886.",
  },
  {
    title: ["Deliberative", "Polling"],
    text: [
      "Before voting on a heavy strategic question, members go through structured small-group discussions to weigh trade-offs, hear from affected working groups, and examine real constraints. Only after that deliberation does the group cast a formal vote.",
      "Snap polls reward whoever yells loudest in the group chat. Deliberative polling forces the whole network to grapple with material reality before making a binding call, pairing broad democratic input with actual informed judgment.",
    ],
    practice:
      "A 120-person regional network receives an unexpected $25,000 grant. Members review three concrete proposals from different working groups, debate the trade-offs in small breakout rooms for an hour, and then cast ranked votes.",
    caption:
      "Secret booth. Union election at River Rouge, Dearborn, Michigan, June 1941.",
  },
  {
    title: ["Open", "Participation"],
    text: [
      "Anyone can walk up and start working immediately with no vouching and no onboarding hurdle. This low barrier mobilizes people fast during a crisis or a big public push, making it ideal for broad coalitions and high-volume physical tasks.",
      "The trade-off is cohesion and security. Unrestricted access leaves groups vulnerable to bad actors, surveillance, or people who ignore basic safety norms. If your crew works with vulnerable neighbors or handles sensitive data, open participation will burn through your organizers’ energy as they spend every shift putting out interpersonal fires.",
    ],
    practice:
      "A Saturday park cleanup or post-storm debris clearing puts out an open call on flyers and social media so anyone with work gloves can jump in.",
    caption:
      "Listening to the speaker at the Conference to Aid Agricultural Organization, called during the cotton strike. Bakersfield, California, November 1938.",
  },
  {
    title: ["Tiered", "Membership"],
    text: [
      "Access and responsibility scale with demonstrated commitment. General volunteers can jump into public shifts right away, while sensitive operations like bank accounts, commercial kitchen keys, vehicle titles, or neighbor contact lists stay restricted to vetted core members.",
      "Not everyone wants or has the bandwidth to be a core organizer. Tiered membership lets casual helpers pitch in immediately without handing critical infrastructure to someone who showed up once. One careless mistake can wreck a kitchen lease or a community relationship that took years to build. Clear tiers protect shared assets while keeping the front door open.",
    ],
    practice:
      "Anyone can chop vegetables at the Sunday cook, whereas holding the keycard to the commissary kitchen and managing the weekly wholesale food order requires three months of consistent shifts.",
  },
  {
    title: ["Peer", "Sponsorship"],
    text: [
      "Newcomers need an existing member to vouch for them before joining. That personal link creates immediate accountability and keeps disruptive actors out, which is why high-security crews rely on it.",
      "Watch the failure mode closely. Peer sponsorship easily mutates into an insular clique or a moralizing social club where knowing the right people matters more than doing the work. Left unchecked, it simply clones the demographics and blind spots of your founding crew and locks out dedicated organizers who run in different circles. If you use vouching, actively build bridges outside your existing friend group.",
    ],
    practice:
      "A tenant defense rapid-response team requires new members to be vouched for by two current organizers who have worked alongside them in the neighborhood.",
    caption:
      "Taking the shoulder measure. Mrs. Herbert’s scientific system of dress cutting, 1897.",
  },
  {
    title: ["Screened", "Referrals"],
    text: [
      "Candidates are recommended by trusted partner organizations, allied crews, or respected community organizers outside your own group. This breaks the insularity of peer sponsorship by pulling in proven people who have zero personal ties to your founders.",
      "External referrals widen your pool while preserving accountability. Just make sure you cultivate diverse referral partners across the community. Relying exclusively on one nonprofit or one activist scene will simply import their biases into your roster.",
    ],
    practice:
      "A mutual aid legal support crew takes referrals from local public defenders, immigrant rights collectives, and neighborhood union stewards.",
    caption: "Tracing wheel. Daniel W. Moody, San Francisco, patented 1880.",
  },
  {
    title: ["Consensus", "Approval"],
    text: [
      "Every current member must sign off before a new person joins. This maximizes internal trust and cohesion, and it slows recruitment to a crawl. Vetting every applicant by unanimous vote turns onboarding into an exhausting chore that scares off good people and drains current organizers.",
      "Reserve this strictly for tiny specialist crews handling high-risk finances, security, or deeply sensitive support work where a single compromised member could bring down the whole operation. For anything larger, it strangles growth.",
    ],
    practice:
      "A six-person security and de-escalation team uses unanimous approval before adding a seventh member to their encrypted dispatch channel.",
    caption:
      "Rigging and inspecting army tents. Schaeffer Tent and Awning Company, Denver, Colorado, June 1941.",
  },
  {
    title: ["Provisional", "Membership"],
    text: [
      "Newcomers enter a defined trial period, usually two to three months, where they participate in shifts, attend trainings, and pair up with a mentor before gaining full voting rights or sensitive access. Both sides get to test the fit before making a permanent commitment.",
      "This bridges the gap between wide-open doors and exclusionary cliques. Spell out the exact milestones needed to move from provisional to full membership so nobody feels stuck in permanent second-class status.",
    ],
    practice:
      "New drivers for a medical supply delivery network ride shotgun for four shifts and complete a privacy briefing before getting direct access to the dispatch spreadsheet and voting in monthly assemblies.",
    caption:
      "Untitled. Filed with pictures of the Jersey Homesteads garment factory, New Jersey, November 1936.",
  },
  {
    title: ["Membership", "Agreement"],
    text: [
      "A short, plain-language written document laying out core values, communication norms, confidentiality rules, and how the group handles harm. Every member reads and signs onto it so group culture is never left to guesswork or unspoken assumptions.",
      "Good agreements stop crews from rehashing the same basic arguments every six months. Keep them lean, practical, and tied to the actual work so they do not morph into a DIY Human Resources manual used to police petty personal grievances. Schedule a yearly review so members can cut clauses that stopped making sense.",
    ],
    practice:
      "Everyone joining a community fridge network agrees to a one-page document covering food safety standards, zero tolerance for photographing neighbors without consent, and the group’s conflict process.",
    caption:
      "Chart for cutting dresses. Ellen K. Kinker, Corvallis, Oregon, patented 1881.",
  },
  {
    title: ["Training or", "Orientation"],
    text: [
      "New members complete a structured walkthrough of operational procedures, safety protocols, and group norms before jumping into active shifts. This is essential for housing defense, street medicine, or crisis response, where a well-meaning rookie mistake can put vulnerable neighbors in real danger.",
      "Orientation also acts as an honest commitment filter. It weeds out people who are not serious enough about the work to invest two hours learning how to do it right, rather than just showing up to feel good about themselves. That upfront bar protects both the crew and the people relying on you.",
    ],
    practice:
      "Before working a harm-reduction distribution table, new volunteers attend a 90-minute session covering naloxone administration, de-escalation basics, and how to handle police interactions.",
    caption:
      "Sewing class at Haines Normal and Industrial Institute, Augusta, Georgia, 1899.",
  },
  {
    title: ["Consensus", "Building"],
    text: [
      "All affected parties sit down to unpack underlying needs and shared goals, aiming for a resolution everyone can genuinely back. This puts ongoing working relationships ahead of scoring points in an argument.",
      "It takes time and sharp facilitation to move past surface positions and find real common ground. When everyone shows up in good faith, it leaves the crew stronger than before. When one party refuses to budge or you are dealing with a flat contradiction in core values, stop trying to consensus-build and move to a firmer mechanism or a clean split.",
    ],
    practice:
      "Two distro leads clash over whether to expand to a second park or deepen deliveries at the existing site. A facilitated session maps out volunteer capacity and neighbor needs, leading to a phased plan both leads actually support.",
    caption:
      "Raising a barn panel. Southeast Missouri Farms project, May 1938.",
  },
  {
    title: ["Facilitated", "Negotiation"],
    text: [
      "Conflicting parties meet with a neutral third party who steers a structured conversation toward concrete, workable agreements. The goal is to get the work back on track, whoever was right.",
      "A skilled facilitator strips away personal defensiveness and keeps everyone focused on practical fixes like redrawing shift boundaries or clarifying who controls a budget line. It moves faster than full consensus building, provided both sides are willing to compromise and there is no severe power imbalance distorting the room.",
    ],
    practice:
      "The kitchen lead and the rescue driver keep blowing up at each other over late drop-offs. A neutral facilitator helps them hammer out a hard cutoff time and a backup text protocol in one 45-minute meeting.",
  },
  {
    title: ["Conflict", "Council"],
    text: [
      "A small, rotating body of trusted members investigates serious disputes, hears from everyone involved, and recommends concrete action. Delegating heavy conflicts to a dedicated crew keeps whole-group meetings from getting hijacked by weeks of draining drama.",
      "To keep a conflict council from mutating into an unaccountable tribunal or a moralizing HR department, bind it to clear rules and graduated sanctions. Minor breaches get a direct conversation or a temporary pause from a specific role. Repeated violations bring formal mediation or probation. Removal from the group is reserved for severe harm or refusal to respect boundaries. Rotate council seats regularly, allow members to challenge biased panelists, and remember that when a dispute is simply an irreconcilable split in strategy, letting one faction fork off cleanly beats putting them on trial.",
    ],
    practice:
      "After multiple complaints about a member hoarding donated gear and yelling at volunteers, the three-person conflict council interviews everyone involved and recommends a 60-day pause from inventory duties alongside a mediated check-in.",
  },
  {
    title: ["Circle", "Processes"],
    text: [
      "Everyone affected sits in a circle and speaks in turn using a talking piece, creating deliberate space for deep listening before anyone jumps to solutions. Every voice gets equal floor time without interruption.",
      "Circle processes shine when trust has been broken and the group wants real accountability and repair over quick punishment. They demand patience, a skilled keeper, and genuine willingness to sit through uncomfortable emotional work. Use them when the goal is healing a fractured crew, not when you need a fast operational ruling.",
    ],
    practice:
      "After a tense confrontation at a public event leaves volunteers shaken and blaming each other, a trained keeper runs a two-hour circle so everyone can share what happened from their vantage point before planning next steps.",
  },
] as const satisfies readonly Pattern[];

/** 1 to 18, as printed beside each pattern. */
export type PatternNumber =
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12
  | 13
  | 14
  | 15
  | 16
  | 17
  | 18;

export type ChapterId = "decision-making" | "membership" | "managing-conflict";

export const CHAPTERS: {
  id: ChapterId;
  name: string;
  numbers: PatternNumber[];
}[] = [
  {
    id: "decision-making",
    name: "Decision-Making",
    numbers: [1, 2, 3, 4, 5, 6],
  },
  {
    id: "membership",
    name: "Membership",
    numbers: [7, 8, 9, 10, 11, 12, 13, 14],
  },
  {
    id: "managing-conflict",
    name: "Managing Conflict",
    numbers: [15, 16, 17, 18],
  },
];

export function pattern(number: PatternNumber): Pattern {
  return PATTERNS[number - 1];
}

export function patternId(number: PatternNumber): string {
  return `pattern-${number}`;
}

/** Its two-line title on one line, for the lists that link to it. */
export function patternName(number: PatternNumber): string {
  return pattern(number).title.join(" ");
}
