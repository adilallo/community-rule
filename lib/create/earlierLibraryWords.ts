import type { MethodFacetGroupKey } from "./removeMethodCardFromFacetSelection";

/*
 * Whole texts the library had before. A Rule can still hold them untouched, so
 * they count as the library's when saved words are compared. Copy each one
 * exactly, under its own value or agreement: a near match can be the
 * community's own words. Never show or save them.
 */

/** Earlier meanings by value id. */
const EARLIER_VALUE_MEANINGS: Partial<Record<string, readonly string[]>> = {
  accessibility: [
    "We make our spaces, tools and words usable by everyone, whatever their body, language or schooling. To us, this means we meet in places people can reach and enter, caption what we record, offer translation when we can and write in plain words. We acknowledge a tension with Speed (Making it work for everyone vs getting it out now).",
  ],
  accountability: [
    "Every member and every role answers for what they do with the trust the group gives them. To us, this means each role has a written mandate, a term and a report back, members can recall it and we name our own mistakes at the next meeting without hunting for someone to blame. We acknowledge a tension with Trust (Checking the work vs taking each other at our word).",
  ],
  adaptability: [
    "We change course when the situation changes instead of holding to a plan that has stopped working. To us, this means we set a date to look again at every big plan, ask the people doing the work what has changed and drop what no longer serves the goal. We acknowledge a tension with Reliability (Changing course vs keeping our word).",
  ],
  agency: [
    "Every member can act on their own judgment without waiting for permission. To us, this means members make small and reversible calls on their own and tell the group what they did, and anyone who takes on work gets the say and the tools to do it. We acknowledge a tension with Cooperation (Acting alone vs pulling together).",
  ],
  "anti-oppression": [
    "We work against racism, sexism, ableism and every other system that ranks people, inside the group as well as outside it. To us, this means we look each year at who holds roles, who gets heard and who leaves, and we change the practices that keep the same people on top. We acknowledge a tension with Comfort (Naming harm vs keeping everyone at ease).",
  ],
  autonomy: [
    "Each part of the group runs its own work without asking the whole group for permission. To us, this means every working group, crew or chapter decides how to do the work it was given, within the limits our Rule sets, and the rest of us step in only when a decision reaches beyond it. We acknowledge a tension with Fairness (Each crew’s own way vs the same rules for all).",
  ],
  "capacity-building": [
    "We teach each other skills so that more of us can do every job. To us, this means each new member is paired with someone who has done the work, we set aside time to train, and no job depends on a skill only one person has. We acknowledge a tension with Speed (Teaching it vs doing it ourselves).",
  ],
  "common-ownership": [
    "What we build together belongs to all of us, not to investors or to whoever started it. To us, this means shared money, tools and equipment are held for the group, every member has an equal share in deciding what happens to them, and nobody can sell them off alone. We acknowledge a tension with Growth (Owning it ourselves vs taking outside money to grow).",
  ],
  competence: [
    "We do the work well and take on only what we are trained to do. To us, this means anyone doing a job that carries risk, such as handling food, giving first aid, driving or using power tools, first learns how from someone who knows, and we say no rather than guess. We acknowledge a tension with Inclusion (Doing it right vs letting anyone help).",
  ],
  confidentiality: [
    "What someone tells us in confidence stays with the people who need to know it. To us, this means a sensitive matter about one person goes to the smallest circle that can handle it, and our records say a decision was made without the private details. We acknowledge a tension with Accountability (Keeping a confidence vs letting members check the decision).",
  ],
  consent: [
    "Nobody is touched, recorded, named or signed up for anything without saying yes first, except that we help someone in danger who cannot answer. To us, this means we ask before we touch anyone, take their photo, share their story or add them to a list, and a no needs no reason and costs nothing. We acknowledge a tension with Outreach (Asking first vs showing our work).",
  ],
  "constructive-feedback": [
    "We tell each other how the work is going, plainly and kindly, so it gets better. To us, this means we give feedback soon, in private first, about the work and not the person, with one thing to try next, and we ask for it as often as we give it. We acknowledge a tension with Harmony (Saying it now vs keeping the peace).",
  ],
  contribution: [
    "Members who do the work have a say in how it gets done, and every kind of work counts. To us, this means the people doing a job shape it, we count care, cleanup and note-taking as much as visible work, and we check that say does not simply follow free time or confidence. We acknowledge a tension with Equality (Say from the work vs an equal say for all).",
  ],
  cooperation: [
    "We work with each other and with other groups instead of against them. To us, this means we share credit for work done together, share what we know with groups doing similar work and look for a partner before we compete with one. We acknowledge a tension with Independence (Joining forces vs going our own way).",
  ],
  copyleft: [
    "We share what we make on the condition that anything built from it is shared the same way. To us, this means we release our code, writing and designs under share-alike licenses such as the GPL or CC BY-SA, and anyone who builds on them keeps their version open too. We acknowledge a tension with Adoption (Keeping it open vs more people using it).",
  ],
  decentralization: [
    "Power and know-how are spread across many people and places so no center can control the group. To us, this means new crews or chapters can start and connect with each other without asking permission, and no one person, office or chat holds what everyone depends on. We acknowledge a tension with Coordination (Spreading power out vs acting as one).",
  ],
  democracy: [
    "Members govern the group together and each has an equal vote on what binds everyone. To us, this means an equal say for every member on the big questions, one member one vote when we vote and roles that answer to the members. Any member can see and question a decision made in our name and put a question to everyone. We acknowledge a tension with Leadership (Everyone deciding vs trusting the people we chose).",
  ],
  dignity: [
    "Everyone deserves to be treated as a whole person, most of all when they need help. To us, this means nobody has to prove they deserve help or a fair hearing, people choose for themselves what they need, and no task is beneath any of us. We acknowledge a tension with Fairness (Taking people at their word vs making sure everyone gets a share).",
  ],
  "direct-action": [
    "We meet needs and change conditions ourselves instead of waiting for those in power to act. To us, this means when people need food, a ride or a repair we organize to provide it now, and we fix what we can ourselves instead of waiting for permission. We acknowledge a tension with Safety (Acting now vs the risks we take on).",
  ],
  diversity: [
    "We want people of many backgrounds, ages and experiences in the group and in its roles. To us, this means we notice who is missing, go where they already are to invite them, and invite newcomers of every background into roles, without keeping records of anyone’s identity. We acknowledge a tension with Ease (Reaching new people vs working with people like us).",
  ],
  documentation: [
    "We write down what we know so nobody has to depend on one person’s memory. To us, this means every decision, role and how-to has a short written note in our records, and anyone who learns how something works writes it down for the next person. We acknowledge a tension with Privacy (Writing it down vs leaving no trail).",
  ],
  education: [
    "We learn together, from study and from our own mistakes, and share what we learn. To us, this means we make time to study the conditions behind our work, look back after each big effort to ask what we would do differently and share what we learn with members and other groups. We acknowledge a tension with Action (Studying it vs doing it).",
  ],
  empathy: [
    "We try to understand how things feel for the people a decision touches. To us, this means we listen to the people a decision affects before we make it, ask how a change lands on members with the least time or money, and take their answer seriously. We acknowledge a tension with Objectivity (Feeling with people vs weighing the facts).",
  ],
  equality: [
    "Every member stands on equal footing whatever their money, title or time in the group. To us, this means no member’s word or vote counts for more because of seniority, wealth or a role, every member gets the same news about decisions and money and every role is open to any member willing to learn it. We acknowledge a tension with Equity (The same for everyone vs more for those who need it).",
  ],
  equity: [
    "We share out resources and effort by need so everyone can take part on fair terms. To us, this means sliding scales and waivers for anything that costs money, rides and shared child care so people can attend, and more support for members who start with less. We acknowledge a tension with Equality (Giving by need vs treating everyone alike).",
  ],
  "fair-pay": [
    "Anyone we pay for work is paid fairly, and nobody is left out of pocket for doing the group’s work. To us, this means we pay at least a living wage when we pay anyone, members can see how pay is set, the gap between the highest and lowest pay stays small, and we pay back what members spend on the group’s work. We acknowledge a tension with Sustainability (Paying fairly vs a budget that lasts).",
    "Anyone we pay for work is paid fairly, and nobody is left out of pocket for doing the group’s work. To us, this means we pay at least a living wage when we pay anyone, members can see how pay is set, the gap between the highest and lowest pay stays small, and we pay back what members spend on the group’s work.",
  ],
  fairness: [
    "We apply our rules the same way to everyone and share out work and resources by terms anyone can see. To us, this means the same rule binds a founder and a newcomer, shifts and shared things are handed out by a method we agreed in advance, and any member can ask how a choice was made. We acknowledge a tension with Friendship (Same rules for all vs looking after our own).",
  ],
  flexibility: [
    "We make room for members’ different schedules, bodies and ways of taking part. To us, this means members can join in person, by phone or in writing, take on work that fits the time they have and change how much they give as their lives change. We acknowledge a tension with Reliability (Fitting the work to our lives vs counting on each other).",
  ],
  forkability: [
    "Anyone can take our shared work in a new direction if they disagree with where it is going. To us, this means our code, documents and how-tos stay under open licenses and in formats others can open, and anyone who leaves to start something new can take a copy of that work with our goodwill, though never members’ personal details. We acknowledge a tension with Solidarity (Freedom to split vs staying together).",
  ],
  freedom: [
    "Members are free to speak, disagree and live as they choose, inside the group and out. To us, this means anyone can criticize a decision or a role holder in the open, nobody watches or polices members’ lives outside the work, and anyone can leave without penalty. We acknowledge a tension with Safety (Freedom to act vs protecting people from harm).",
  ],
  "freedom-of-information": [
    "Knowledge that helps people meet their needs should be free to read and use. To us, this means the guides and how-tos we choose to share are free for anyone, and any member who asks for a record that affects them gets it with personal details left out. We acknowledge a tension with Safety (Sharing what we know vs who else could use it).",
  ],
  generosity: [
    "We give our time, skills and anything we have to spare freely and without keeping score. To us, this means we lend our tools and skills, share surplus with groups that need it and help without asking for thanks or a return. We acknowledge a tension with Sustainability (Giving freely vs keeping enough to last).",
  ],
  "harm-reduction": [
    "We meet people where they are and make risky situations safer without judging anyone. To us, this means we share safety supplies and accurate information freely, never make help depend on someone changing first and learn how to respond in an emergency. We acknowledge a tension with Caution (Meeting people where they are vs protecting the group from risk).",
  ],
  honesty: [
    "We tell each other the truth, especially when it is hard to hear. To us, this means we share bad news early, admit when we do not know or got it wrong and give a straight answer to a direct question. We acknowledge a tension with Kindness (Saying it plainly vs saying it gently).",
  ],
  humility: [
    "We know we do not have all the answers and learn from the people and groups who came before us. To us, this means we credit the work of others, ask for advice before we act on what we do not know and say plainly when we were wrong. We acknowledge a tension with Confidence (Staying open vs standing firm).",
  ],
  inclusion: [
    "We make sure people who are often left out belong here and have a real say. To us, this means we ask who is missing and what keeps them away, change our times, places and habits to fit them and make sure new and quiet members are heard before we decide. We acknowledge a tension with Focus (A big tent vs a clear purpose).",
  ],
  independence: [
    "We avoid depending on any one funder, platform, landlord or person so that nobody outside the group can steer it. To us, this means we draw our money from more than one source, keep a backup for every tool and space we rely on, and turn down offers that come with a say over our choices. We acknowledge a tension with Interdependence (Standing on our own vs leaning on others).",
  ],
  innovation: [
    "We try new ways of working and learn from what does not work. To us, this means any member can propose a trial for a set time with a date to look again, and a trial that fails counts as a lesson rather than a mark against anyone. We acknowledge a tension with Maintenance (Building something new vs tending what we have).",
  ],
  integrity: [
    "We act on our values even when it costs us and nobody is watching. To us, this means we turn down money, partners and shortcuts that would have us break our own Rule, and we say so openly when we fall short of it. We acknowledge a tension with Sustainability (Holding to our values vs keeping the group afloat).",
  ],
  interdependence: [
    "Our well-being is bound up with the people, groups and land around us. To us, this means before a big decision we ask how it will land on members’ lives outside the work, on neighboring groups and on the place we share, and we build ties we can lean on in hard times. We acknowledge a tension with Independence (Leaning on others vs standing on our own).",
  ],
  interoperability: [
    "Our tools and records work with other people’s tools so nobody gets locked in. To us, this means we choose software that exports in common formats and connects with what our partners already use, so members and allied groups can join in without buying anything new. We acknowledge a tension with Simplicity (Open tools vs the apps members already know).",
  ],
  intersectionality: [
    "We pay attention to how racism, sexism, class, disability and other kinds of discrimination stack up in one person’s life. To us, this means before we decide we ask who is missing from the decision and who it will burden most, and we listen first to members who face more than one of them. We acknowledge a tension with Simplicity (Many different needs vs one rule for all).",
  ],
  joy: [
    "We make room for fun, food and celebration in the work. To us, this means we share meals, mark wins and the end of someone’s term in a role, and keep meetings human enough that people want to come back. We acknowledge a tension with Seriousness (Time for fun vs the weight of the work).",
  ],
  justice: [
    "We work for a world where everyone has what they need and nobody’s needs count for less. To us, this means we name the causes behind the needs we meet, side with the people most harmed by them and judge our work by whether those conditions change. We acknowledge a tension with Inclusion (Taking a side vs welcoming everyone).",
  ],
  "labor-rights": [
    "We stand for every worker’s right to organize and speak up about their conditions, inside our group and beyond it. To us, this means anyone who works with us can talk openly about pay, hours and safety, nobody is punished for organizing and we honor strikes and picket lines that workers call. We acknowledge a tension with Reliability (Honoring a strike vs keeping our commitments).",
  ],
  leadership: [
    "Anyone can step up to lead, and every lead is a job the group hands out for a time. To us, this means whoever leads a task does it with a mandate from the group, shares the work as they go and trains someone to take over when their term ends. We acknowledge a tension with Horizontalism (Stepping up vs staying equal).",
  ],
  localism: [
    "We put the needs, people and resources of the place we live first. To us, this means we organize where we live and work, buy from and partner with nearby people and small businesses when we can and keep our money moving close to home. We acknowledge a tension with Interdependence (Rooted here vs connected to groups far away).",
  ],
  maintenance: [
    "We value the unglamorous work that keeps things running, and we share it. To us, this means repairs, updates, cleaning and admin are planned, shared out and thanked like any other work, and we fix what we have before we start something new. We acknowledge a tension with Innovation (Tending what exists vs building what is new).",
  ],
  "managing-conflict": [
    "We expect conflict and handle it early, in the smallest room that can hold it. To us, this means we go to the person rather than around them unless that is unsafe, the concern is discrimination or shared money, or one of us holds power over the other, use our conflict process when talking is not enough and never pretend a conflict is over for good. We acknowledge a tension with Transparency (Keeping it in a small room vs letting everyone know).",
  ],
  "mutual-aid": [
    "We meet each other’s needs directly as equals, in solidarity and never as charity. To us, this means everyone gives what they can and takes what they need, people who receive help can help run the work and decide how it is done, and we take people at their word about what they need. We acknowledge a tension with Sustainability (Meeting every need vs not burning out).",
  ],
  "non-violence": [
    "We do not use threats, force or intimidation against each other or against people who disagree with us. To us, this means members learn to calm a tense moment, we settle disputes by talking rather than by fear, and we decide together ahead of time how we will respond if someone threatens us. We acknowledge a tension with Safety (Holding back vs defending people under threat).",
  ],
  "open-source": [
    "We make our work free for anyone to use, study, change and share. To us, this means we release our code, designs and guides under open licenses with what others need to use them, and we welcome contributions from outside the group and credit them. We acknowledge a tension with Sustainability (Free to use vs paid to make).",
  ],
  openness: [
    "Our door is open to anyone who can take part in our work, shares our aims and will take on the responsibilities of membership. To us, this means we write down how to join, ask every newcomer the same questions about shared commitments and never turn people away for who they are. We acknowledge a tension with Safety (An open door vs knowing who is in the room).",
  ],
  participation: [
    "Every member can take part in the decisions that shape the group. To us, this means we give notice before big decisions, hold them at times and in ways most members can join, and take written input from members who cannot come. We acknowledge a tension with Efficiency (Hearing from everyone vs getting things done).",
  ],
  "peer-review": [
    "Members check each other’s work before it goes out in the group’s name. To us, this means a second member looks over code, guides, flyers and money reports before they are shared, and reviews look at the work, never the person, and go both ways. We acknowledge a tension with Agency (A second pair of eyes vs trusting members to act).",
  ],
  prefiguration: [
    "We build inside the group now the world we are working toward. To us, this means how we decide, share work and treat each other matches what we say we want, so we choose shared power and care inside the group even when a shortcut would be faster. We acknowledge a tension with Effectiveness (Living our values now vs what works fastest).",
  ],
  privacy: [
    "We collect as little about people as we can and protect what we keep. To us, this means we ask only for the details a task needs, keep rosters, addresses and meeting places out of shared and public channels, and use encrypted tools for anything sensitive. We acknowledge a tension with Transparency (Keeping it private vs letting members see the records).",
  ],
  reliability: [
    "Members can count on one another to follow through on what they commit to. To us, this means we take on only what we can carry, do what we said we would and tell the group early when plans must change. We acknowledge a tension with Flexibility (Keeping our word vs adapting to what comes up).",
  ],
  resilience: [
    "The group can take a hard blow and keep going. To us, this means at least two people can do every vital job and reach every account and key, and we keep a little in reserve so that one loss, departure or bad month does not sink the work. We acknowledge a tension with Efficiency (Keeping spares vs using everything we have).",
  ],
  respect: [
    "We treat every member as someone worth hearing, most of all when we disagree. To us, this means we listen before we answer, let people finish, keep criticism about the idea and not the person, and use the names and pronouns people ask us to use. We acknowledge a tension with Freedom (Care in how we speak vs speaking freely).",
  ],
  "restorative-justice": [
    "When someone causes harm we focus on repair and change rather than punishment. To us, this means we ask first what the person harmed needs, support the person who caused harm to take responsibility and make amends, and never push the person harmed to meet them. We acknowledge a tension with Safety (Working toward repair vs keeping people apart).",
  ],
  "right-to-repair": [
    "Everyone should be able to fix, change and keep using the things they depend on. To us, this means we choose tools, equipment and software we can repair or change ourselves, keep manuals and spare parts where members can find them and teach each other to fix what breaks. We acknowledge a tension with Convenience (Fixing it ourselves vs buying new).",
  ],
  safety: [
    "Everyone should be able to take part without fear of harm. To us, this means we plan for the risks of our work, act at once when someone may be unsafe, get help from outside the group when danger is immediate and treat a pause in someone’s access as a precaution rather than a finding. We acknowledge a tension with Fairness (Acting at once vs hearing everyone out first).",
  ],
  "self-governance": [
    "We write our own rules and change them together, and nobody outside the group writes them for us. To us, this means members agree to our Rule, any member can propose a change to it and we change it only by the method it names, so our rules fit how we really work. We acknowledge a tension with Cooperation (Our own rules vs what partners and the law expect).",
  ],
  "shared-leadership": [
    "Leadership is a job the group hands around, not a standing rank. To us, this means more than one person can lead a piece of work, every lead has a term and a hand-over, and no one holds the room by default. We acknowledge a tension with Horizontalism (Someone holding a lead vs staying equal).",
  ],
  simplicity: [
    "We keep our rules, tools and processes as light as the work allows. To us, this means we keep our Rule short enough that every member reads it, choose tools most members already use, and drop steps that slow the work without protecting anyone. We acknowledge a tension with Documentation (Keeping it light vs writing everything down).",
  ],
  solidarity: [
    "We stand with each other and with people in struggle beyond our group, because our futures are bound together. To us, this means we defend members who face unjust treatment, share risk rather than leave anyone exposed and show up for allied groups when they ask. We acknowledge a tension with Freedom (Acting together vs each member’s own choice).",
  ],
  stewardship: [
    "We look after the money, tools, spaces and relationships we hold for the group and for those who come after us. To us, this means we decide with future members in mind, put money and time back into what we depend on and hand things over in better shape than we found them. We acknowledge a tension with Generosity (Saving for the long run vs giving it away now).",
  ],
  sustainability: [
    "We work at a pace that people, money and the land can keep up for years. To us, this means we size what we take on to the people we have, rotate the hardest jobs, grow only as fast as we can bring new people in well and choose materials and practices that do the least harm to the land. We acknowledge a tension with Urgency (Pacing ourselves vs meeting every need now).",
  ],
  transparency: [
    "Members can see how decisions are made, where the money goes and who holds which role. To us, this means our minutes, budgets and decision log sit in our records for every member to read, with personal details left out, and each entry says why a decision was made as well as what it was. We acknowledge a tension with Privacy (Open books vs personal details).",
  ],
  trust: [
    "We give each other good faith and build relationships strong enough to hold disagreement. To us, this means we assume people mean well until we learn otherwise, ask before we judge, and repair quickly when trust is strained. We acknowledge a tension with Accountability (Assuming good intent vs naming harm).",
  ],
  voluntarism: [
    "Everyone takes part by choice, and every contribution counts on its own terms. To us, this means members choose what they take on, nobody is pushed or guilted into a task, and anyone can step back without explaining or losing their place. We acknowledge a tension with Reliability (Free choice vs knowing the work gets covered).",
  ],
};

/** Earlier texts of an agreement's parts, and of its Summary as `supportText`. */
const EARLIER_AGREEMENT_TEXTS: Partial<
  Record<
    MethodFacetGroupKey,
    Partial<Record<string, Partial<Record<string, readonly string[]>>>>
  >
> = {
  communication: {
    "how-we-run-meetings": {
      corePrinciple: [
        "A method is only as good as the meeting it lives in. Meetings are where we decide what needs all of us, so we run them so everyone can take part, not only the loudest or those with the most free time. Roles hold the process so that nobody holds the room. This covers every meeting of the whole group or a working group, in person or on a call. It pulls against spontaneity, and it breaks when the same few people always hold the roles.",
      ],
      codeOfConduct: [
        "The facilitator keeps us on the question and off the loudest voice, and decides nothing. One person speaks at a time, and the timekeeper is allowed to be annoying. We ask each new member about access needs and plan for them, such as childcare, interpretation, captions, a call-in line or a step-free room, and meetings that run past a mealtime have food. Anyone can ask for a pause or a break without explaining why.",
      ],
    },
    signal: {
      logisticsAdmin: [
        "As of 2026 Signal still needs a phone number to sign up, but members can hide it and join with a username. Our groups require admin approval for anyone joining by link. Two to four admins approve and remove members and change settings only when the group agrees or our conflict process pauses someone. To stop harm any admin can remove someone for up to 24 hours and tells the other admins the same day. Disappearing messages are on, four weeks for most groups, one week for shift channels and one day for small groups that discuss a particular person. Timers are turned off in any chat under a legal hold. Our announcements channel is never our records, since members who join later cannot see what was sent before. Pinned messages disappear on the same timer as the rest, so decisions go to our records before they vanish.",
      ],
    },
    slack: {
      logisticsAdmin: [
        "As of 2026 a free Slack workspace shows only the last 90 days of messages and files, and since August 2024 Slack has deleted anything older than a year from free workspaces. So decisions and how-tos go to our records the week they are made. Under a legal hold, an admin exports the channels it covers before Slack deletes anything. The workspace is owned by a group account with at least two admins. Partners get only the channels we share with them, as guests where our plan allows. Channels are open to every member by default so knowledge is shared, and private channels hold only what needs them.",
      ],
    },
    "shared-records": {
      supportText: [
        "We keep our Rule, decisions, minutes and how-tos in one place every member can find, with a steward who keeps it current.",
      ],
    },
    "records-about-people": {
      corePrinciple: [
        "The safest record about a person is the one we never made. Names, addresses, needs and stories help us do the work, and they can hurt people if they leak, are seized or outlast their use. So we ask only for what the work needs now, keep it with the fewest members who need it and give everything a date to be deleted. This covers aid requests, intake notes, sign-in sheets, delivery lists and staff files. It pulls against convenience, since some things get asked twice.",
      ],
      logisticsAdmin: [
        "The group names two members to hold these records for one year. A request form asks only for a first name or nickname, one way to reach the person and what they need, and says when it will be deleted. Requests that come in any other way go into one sheet only the holders can open, never shared by link, and the original is deleted. Where we must follow someone over time, each request gets a number and only the two holders can join numbers to names. Paper is shredded on its date and never left in a car overnight. Records the law requires, such as payroll and tax files, stay locked for as long as the law says.",
      ],
      codeOfConduct: [
        "Nobody asks about immigration status, income or someone’s story unless the work cannot be done without it, even for a funder, and anyone can leave a question blank. Members never photograph, forward or copy records about people into chats or personal accounts. The holders confirm each deletion at the next meeting and pause it for anything under a legal hold. A leak is reported to the holders at once, and the people affected hear about it from us plainly and soon.",
      ],
    },
    "accounts-and-keys": {
      corePrinciple: [
        "Whoever sets up an account usually ends up owning it, so one tired person can lock the rest of us out, by accident or on purpose. Every account, login, domain, door code and physical key belongs to the group, not to the person who holds it. Admin rights are a job the group hands out with a term, not a reward. This covers email, chat, files, our domain, social and payment apps and the keys to our spaces. Bank accounts and wallets follow our rules for shared money.",
      ],
    },
    "front-door": {
      logisticsAdmin: [
        "Our front door is a phone number and an email address in the group’s name, given on one public page or pinned post. Two members, or the founder until a second member joins, answer it for three months at a time and reply within two days. They pass each request to the right working group one to one, never in a group chat, and delete the original message once it is passed on. Legal papers, lawyers’ letters and official demands are kept, never deleted, and go to the members who handle legal matters the same day. Once a month one of them checks that the page is current, every link works and the number rings. When we change tools, the old page stays up with one post that says where we went.",
      ],
    },
    loomio: {
      codeOfConduct: [
        "Read the proposal and the discussion before you respond. If you object, say what harm you see and what would resolve it. Choose abstain when you have no view, so others can see you read it. Keep the discussion in the thread rather than in side chats. Loomio keeps what we post on its servers, like most web tools, so a proposal never names a person’s aid, health or pay, which go to the smallest circle that can decide them.",
      ],
    },
    whatsapp: {
      codeOfConduct: [
        "Keep the announcement group for news and the small groups for the work. Never add someone to a group without asking them first, since adding them shows their number to everyone in it. In any group that discusses plans or people, turn on disappearing messages and Advanced Chat Privacy, and turn off sharing recent messages with new members. Turn disappearing messages off in any chat under a legal hold. Never post the roster, addresses, where members meet or anyone’s situation in a group, whatever its size.",
      ],
    },
    "field-communication": {
      corePrinciple: [
        "In the field, a message lost in chatter can be a call for help that nobody sees. During shifts, distributions and actions we keep one channel for the work, check in at set times and keep one member off site who acts if someone goes quiet. This covers any time members work apart from each other or in risky places, and it works alongside any on-site lead our Rule names. It breaks when the channel fills with chatter or nobody notices a missed check-in.",
      ],
      codeOfConduct: [
        "The shift channel carries only what people need to act, such as where, when, who and what is needed. Social chat and debates wait until after the shift. Nobody posts photos, faces, plates or anyone’s home address, and where the shift works goes only to the people on it. Legal names and health details go only face to face, by phone or to the off-site contact, never over radio, which scanners can hear. Members on shift keep their phones charged, locked and on.",
      ],
    },
    "security-plan": {
      codeOfConduct: [
        "When something goes wrong we contain it, tell people and learn. We change passwords, sign out of every device and remove the lost device or account. The people whose information was touched hear it from us plainly and soon. We change the practice rather than blame the person, and a member who reports a mistake within the hour has helped us. Nobody hands over records or devices voluntarily before a lawyer has read the paperwork, since a request is not an order, and anything it touches goes on a legal hold.",
      ],
    },
    "speaking-for-the-group": {
      logisticsAdmin: [
        "The group names two spokespeople for one year and lists the accounts that post for us. A statement that takes a new position is a decision of the whole group, and routine posts such as event times need no approval. Photos at our events are taken with consent, from behind or with faces covered by a solid block and location data removed, and never of people receiving aid. When a reporter or someone filming arrives, members say they do not speak for the group and point to a spokesperson. Our posts never say where an action or a meeting is until it is safe.",
      ],
    },
    newsletter: {
      supportText: [
        "We send a regular newsletter to supporters and neighbors who asked for it, with no tracking and an easy way out.",
      ],
      corePrinciple: [
        "Social media rents us our reach and can take it away, so we keep our own list of people who want to hear from us. A newsletter tells supporters, neighbors and partners what we are doing and how to help, in our own words and on our own schedule. It is for people outside the group as well as members, and it never replaces our member announcements. A list of supporters can be leaked or seized, so it holds only email addresses.",
      ],
      logisticsAdmin: [
        "Two members edit the newsletter and send it on a set schedule, such as monthly. People join only by signing up themselves, and every issue has a one-click way to leave. The list lives on a service in the group’s name, and the editors export our own copy each quarter. We turn off open and click tracking where the service allows it. The list is never shared, sold or used for anything else. The postal address email services require in each issue is a post office box or our fiscal sponsor’s, never a member’s home.",
      ],
    },
    "facebook-and-instagram": {
      logisticsAdmin: [
        "At least two members are admins, each with two-factor authentication on, so the group never depends on one person’s account. One pinned post says who we are, what we do and how to reach our front door, and an admin checks it each month. We point people to our page, which they can message without joining anything. Any group we keep is private, and its questions ask only what keeps out spam, never anyone’s status or situation. Requests for help that arrive as comments or messages, on Facebook or Instagram, are moved to our front door and then deleted. Legal papers and official demands are kept and go to the members who handle legal matters the same day. People who want news from us are pointed to our newsletter, never added to member channels.",
      ],
    },
  },
  membership: {
    "open-admission": {
      eligibility: [
        "Anyone who agrees to follow this Rule can be a member. We keep the door wide because the people who come to us, for help or to help, can run this group with us. Aid never depends on joining, and everyone who gets aid is welcome to join. If our Rule has levels of membership, people who join here start at the first level. If our Rule has another way to admit voting members, that decides who votes and our work stays open to everyone.",
      ],
      joiningProcess: [
        "A person joins by coming to a shift, a meeting or one of our channels and telling a member they want to take part. That member explains what we do, shares this Rule and asks if they agree to follow it. Once they say yes they are a member and can start on the work that day. The member adds them to our roster with only a name or nickname and one way to reach them, kept where only two members the group names to keep it can see it.",
      ],
    },
    "worker-owner-candidacy": {
      supportText: [
        "For worker co-ops. Our governing documents set how a worker becomes a worker-owner. This card sets how we run that process.",
      ],
      eligibility: [
        "Every worker who stays with the co-op has a dated path to becoming a worker-owner. Ownership means one member one vote, a share of any surplus by hours worked and the duties that come with both. Candidacy gives the candidate and the members time to see if it fits. We judge every candidate against the same written criteria and never by whether they are like us.",
      ],
      joiningProcess: [
        "Founding members are worker-owners once they adopt this Rule. Every later hire becomes a candidate, with the books, our governing documents and this Rule open to them from the first week. Candidacy lasts nine months. A worker-owner meets the candidate every month to answer questions and give feedback. At six months the candidate and two worker-owners review the work in writing against our written criteria. At nine months the worker-owners vote, and the candidate joins with more than half of those who vote. At least half of active worker-owners must vote, and at least two when we have that many. With more than a hundred, a tenth is enough. The new worker-owner buys one member share, the same price for everyone, paid over a year or longer if asked, and by payroll only with written consent. Candidates are not yet members, and only worker-owners vote on the co-op’s business.",
      ],
      expectations: [
        "Worker-owners attend member meetings and vote. A candidate who is not approved hears why in writing and can stand again once after three months. After a second no, our governing documents say whether their job continues. Candidacy pulls against equality, so it never runs past twelve months, and a vote not held by then is taken at the next member meeting. The co-op is an employer, so candidates have the same written protections against harassment and discrimination as members. Removing a worker-owner follows our conflict process and our governing documents.",
      ],
    },
    "volunteers-and-core-members": {
      joiningProcess: [
        "A volunteer who has taken part for one season of three months can ask to join the core. The request is posted where every core member will see it. The volunteer joins if no core member raises a reasoned concern within fifteen days. A concern that stands goes to a vote of the core, and the volunteer joins with at least three quarters of the core members who vote. At least half of the core members not on leave must vote, and at least two when we have that many. With more than a hundred, a tenth is enough. If our Rule sets another way to approve members, that governs this step instead. Core members do at least one shift or task for the group each month, and admin, care for members and working group meetings count. At the start of each month two members who keep our roster check who did, looking only at the month just ended.",
      ],
    },
    "contributors-and-maintainers": {
      joiningProcess: [
        "A contributor who has had at least five pieces of work accepted over three months can be nominated as a reviewer by any maintainer or can nominate themselves. A reviewer who has reviewed work steadily for six months can be nominated as a maintainer the same way. A nomination is posted where every maintainer will see it and passes if no maintainer raises a reasoned concern within fifteen days. A concern that stands goes to a vote of maintainers, and the nomination passes with at least three quarters of those who vote. At least half of the maintainers not on leave must vote, and at least two when we have that many. With more than a hundred, a tenth is enough. Our records say what each step can do and who holds each step.",
      ],
    },
    "joining-in-crews": {
      joiningProcess: [
        "We name the start date of the next crew at least a month ahead and start a crew every three months, or sooner when five or more newcomers are waiting. A crew takes only as many newcomers as we can pair with experienced members, two newcomers to each. The crew meets weekly for its first month to learn this Rule and the work, and hears what we tried before and what it cost. At every shift one member welcomes anyone who drops in, gives them one task and tells them the date the next crew starts.",
      ],
    },
    "rest-and-workload-limits": {
      supportText: [
        "We cap what any one member carries, set hours off and make the work smaller when the crew cannot cover it.",
      ],
      eligibility: [
        "Burnout is the group’s to fix, not the person’s. It comes from a design nobody chose, where work flows to whoever can least say no. These limits apply to every member, including whoever started the group, and we set them together while everyone is rested. People burn out fastest when they cannot afford to stop, so a group that pays its members pays a wage they can live on and keeps a reserve for leave.",
      ],
      joiningProcess: [
        "No member holds more than two roles at once unless we have more roles than people to fill them. Every role has a second person learning it whenever someone is free to. We keep hours when the group’s phones are off and a closed week each season, and in off hours only members on call need to answer urgent messages. Every six months we count the hours members can give and the hours our work takes. When the work takes more, we grow only as fast as we can teach, or we make the work smaller and say who that leaves out. Members are paid back for what they spend on the work. Spending over $50 needs one other member’s written agreement first, and over $500 a decision of the whole group.",
      ],
      expectations: [
        "Any member can say a load is too much without giving a reason, and nobody loses their place, shifts or pay for saying it. A member who takes on more than these limits allow is asked to hand some of it over, as care and not as a penalty. Limits pull against speed and reach, and some work will wait. A smaller mission is not a defeat. We change these limits by a decision of the whole group, never in a crisis. Concerns go to our conflict process.",
      ],
    },
    "leave-and-return": {
      joiningProcess: [
        "A member tells the roster keepers they are taking leave and for how long, up to six months. They hand keys, logins and roles to another member before they go, and keep announcements if they wish. Leave can be extended once by telling the roster keepers. When burnout is hurting a member or the work, two members not involved can offer rest leave. Pausing their shifts and roles for up to a month needs the member’s agreement or a decision of the whole group. The member keeps their vote and can ask two other members to review it. Disagreement is never a reason, and paid work follows employment law. To return, they say so and get a catch-up from a member within two weeks.",
      ],
    },
    "leaving-the-group": {
      supportText: [
        "Members can leave at any time, hand back what they hold, say what they saw and come back later.",
      ],
      joiningProcess: [
        "A member who leaves tells any member, who passes it to the members who keep our roster. The departing member hands roles to another member and returns keys, equipment and shared money within two weeks, and their access to private channels and accounts is closed. A member they choose offers a short talk about what they saw, what worked and what made them go, and brings what they agree to share to the next meeting without their name. A departing worker-owner gives the notice our governing documents set and is repaid their share as they say.",
      ],
    },
    "ending-a-membership": {
      supportText: [
        "A member who stops taking part loses their membership after the softer steps this card sets. Otherwise we end a membership only as the last step of our conflict process, by at least three quarters of the active members who vote.",
      ],
      eligibility: [
        "This covers ending a membership the member does not want to end. We remove a member only when they have done serious harm or repeatedly broken our commitments, our conflict process has run, and repair has failed or would not keep people safe. Disagreeing, raising concerns and who someone is are never grounds. A member who stops taking part can first go inactive, abstain or name a proxy. A member away longer than six months without taking leave gets a message asking how they are. If they do not reply within a month their membership ends. We want to stay open to new people, so removal is the last step and never the first. Our conflict process can pause someone’s access at once, and a pause is not a finding.",
      ],
      expectations: [
        "A removed member hands back keys and equipment, their access closes within a day and any member share is repaid as our governing documents say. Removal never cuts anyone off from aid, and if distance is needed we find another way to get them aid. They can ask the members once to reconsider with new facts, and can ask to return after a year. If the vote fails, the case goes back to our conflict process. Where we employ people, we follow employment law and ask a lawyer first. Ending a membership never ends anyone’s right to live in our housing without the court process the law requires. Nobody is locked out or has utilities cut.",
      ],
    },
    "equal-membership": {
      eligibility: [
        "We have one kind of member. Every member can do the work, has the same say in how it is run and in this Rule, and has one vote, whatever they put in and however long they have been here. The people who work with us are welcome in our work and at our events. They do not vote here.",
      ],
    },
    "starting-with-one-person": {
      supportText: [
        "One person starts the group, writes the first draft of this Rule and hands their sole say to the first members.",
      ],
    },
    "one-person-one-account": {
      eligibility: [
        "We use this when we meet and vote mostly online and an account could be faked or copied, so that one person might vote many times. Any person can hold one membership account. We never ask for ID, legal names, addresses, photos of documents or biometric data, because collecting them puts undocumented members and the people we work with at risk. Aid and access to our work never depend on an account.",
      ],
    },
    "trial-period": {
      expectations: [
        "New members are never on trial for who they are. A concern must be about our commitments or safety. If one still stands at the end of an extension, the active members vote on whether the person gets a say in this Rule. That takes a yes from at least three quarters of those who vote. At least half of active members must vote, and at least two when we have that many. In a group of more than a hundred, a tenth is enough. Either way they keep doing the work, and if turned down they can ask again after three months. Waiting pulls against equality, so the season is extended once at most. Removal follows our conflict process.",
      ],
    },
    "members-approve-new-members": {
      joiningProcess: [
        "The person tells any member they want to join and meets members at a meeting or on a call any member can join. Members ask only the questions we agreed in advance about our commitments and the work, the same for everyone, and the person asks theirs. A member then posts the request where every member will see it and raises it at the next meeting. If no member raises a concern within fifteen days, the person is a member. A concern must give a reason tied to our commitments or to safety. The person hears it without private details and can answer it. If it still stands, the active members vote, and the person joins with at least three quarters of those who vote. At least half of active members must vote, and at least two when we have that many. In a group of more than a hundred, a tenth is enough.",
      ],
      expectations: [
        "A person who is not approved hears why in plain words and can ask again after three months. Nobody can block a new member over dislike, a disagreement outside our commitments or who the person is. Approving members pulls against speed and can let a few longtime members guard the door, so once a year we review who asked to join and who was turned away. New members join on the same terms as everyone else. Removal follows our conflict process.",
      ],
    },
    "membership-agreement": {
      joiningProcess: [
        "A member reads the agreement with the new person, explains the reason behind each commitment and answers questions. The person agrees by signing on paper or by saying yes where a member records it. Both are recorded with a first name and the date only. Members read the agreement aloud together once a year and at the first meeting of each new crew, and anyone can ask what a line means. Changing the agreement is a decision of the whole group, announced where every member will see it at least fifteen days ahead.",
      ],
    },
    "member-share-or-dues": {
      eligibility: [
        "Members put in money because they own and run the group together, not to buy a service. A co-op asks each member for one member share at one price. A volunteer group may ask for dues to cover rent and supplies. Money never decides who gets aid, and a member who cannot pay asks for a waiver with no questions asked. One member has one vote however much they put in.",
      ],
      joiningProcess: [
        "A new member pays their share or dues when they join. Dues run on a sliding scale the member chooses. A share can be paid in installments over a year, and a co-op can take it from payroll with the member’s written consent, never taking pay below minimum wage. Two members who keep the books record each payment with a first name and the amount, and a co-op keeps its legal register of shares apart. They never record why a member chose a level or asked for a waiver. The members set the share price, the dues and the scale by a decision of the whole group.",
      ],
    },
    "member-groups": {
      joiningProcess: [
        "A group that wants to join meets two delegates from existing member groups and shares a short description of its work and two ways to reach it. One existing member group sponsors it. The delegates post the request where every member will see it, and the group joins when no member group raises a reasoned concern within fifteen days. If a concern stands, member groups vote, one vote per member group. The group joins with at least three quarters of the member groups that vote. At least half of member groups must vote, and at least two when we have that many. With more than a hundred, a tenth is enough. Each member group names one or two delegates and tells the network when they change.",
      ],
    },
    "member-classes": {
      eligibility: [
        "We use this when different kinds of people own the group together, as in a co-op owned by its workers and the people who shop there, or a group with worker and supporter members. Each class has written rights and duties. Every member has one vote, and each class elects a set share of the seats on any board or council we have.",
      ],
      joiningProcess: [
        "A person joins the class that fits how they take part, the way our Rule says people join, and someone who fits two classes chooses one. Until we set our own shares, each class elects an equal share of the seats. When we have more roles than people to fill them, one person can hold more than one, or we ask someone outside the group. Nobody checks their own work. Each class meets on its own when it wants and can bring a proposal to the whole group. Changing what a class can do or its share of seats is a decision of the whole group, announced at least fifteen days ahead. It also needs at least three quarters of the members who vote in each class it affects. At least half of the active members in each of those classes must vote, and at least two when the class has that many. In a class of more than a hundred, a tenth is enough.",
      ],
    },
    "a-voice-for-people-without-a-vote": {
      supportText: [
        "People who do our work without a vote are heard before we decide anything that touches them.",
      ],
      eligibility: [
        "This card covers volunteers who are not members, staff who are not owners, contractors and candidates, and the people we serve where they choose to take part. Keeping the vote to members pulls against hearing the people closest to the work. It breaks when they learn of a decision after it is made, or when a voice becomes a reason never to open the vote. A voice never replaces a path to membership.",
      ],
      joiningProcess: [
        "Anyone who has worked with us for a month, and anyone we serve who wants to, can come to an open forum. We hold it at least every three months and before any decision about pay, hours, safety, aid or who may join, except one made alone to prevent immediate harm, which we report to the forum afterward. Those at the forum choose one or two speakers among themselves. Speakers serve six months, come to our meetings and speak on any item, and only the people they speak for can replace them. Anyone this card covers can put an item on a meeting’s agenda by asking any member, and it is heard within two meetings. A proposal that touches their work, pay, aid or safety goes where they will see it at least seven days before we decide, unless waiting would cause immediate harm. Their comments go into our records beside the decision, without names unless the person asks to be named.",
      ],
    },
  },
  decisionApproaches: {
    "lazy-consensus": {
      objectionsDeadlocks: [
        "Any active member can raise a concern before the deadline. The proposer talks with them, can change the proposal and restarts the clock once. If a concern still stands after two weeks of real effort, two members outside the disagreement, or any two if we are too few, confirm that in writing and call a vote. It then passes only with at least three quarters of the active members who vote. At least half of active members must vote, and at least two when we have that many. In a group of more than a hundred, a tenth is enough. A failed proposal waits three months to return unless it has changed.",
      ],
    },
    "modified-consensus": {
      corePrinciple: [
        "We prefer full agreement and refuse to be stuck without it. Every proposal starts as a search for something every member can live with. If that fails, a fallback vote lets us move while the minority’s view stays on record. The vote pulls against our wish to bring everyone along, so we use it only after real effort. This breaks when the fallback becomes the plan and nobody tries for agreement first.",
      ],
      stepByStepInstructions: [
        "A member shares a written proposal where every member will see it at least three days before the meeting. The group takes clarifying questions, hears concerns and amends the proposal. The facilitator asks whether any active member stands aside, which means they will not help but will not stop it, or blocks, which means they believe it would harm the group. With no block the proposal passes. If a block still stands, the group tries a second round at the next meeting or within two weeks. If it still stands after two rounds or two weeks, the proposal goes to a vote. It passes with at least three quarters of the active members who vote. At least half of active members must vote, and at least two when we have that many. In a group of more than a hundred, a tenth is enough.",
      ],
      objectionsDeadlocks: [
        "Before the vote, members who disagree say why, and their view goes into our records with the result. A proposal that fails the vote waits three months before it returns, unless it has changed. Members on leave do not count toward the half who must vote. A decision passed by the fallback vote is reviewed after six months. When a matter cannot wait, a member may act alone only to prevent immediate harm. They tell every member within 24 hours, and the action lapses after 14 days unless the group confirms it.",
      ],
    },
    "weighted-voting": {
      supportText: [
        "Votes count in proportion to a recorded stake, such as shares, tokens or hours worked, on a record every member sees.",
      ],
      stepByStepInstructions: [
        "Our Rule says what earns weight, such as shares owned, tokens held or hours of recorded work, and how often the record is updated. Every member can see the record. A proposal is shared where every member will see it at least a week before the vote. It passes with more than half of the weight cast, if holders of half of all weight take part, or a tenth when over a hundred members hold weight. Changing this Rule, changing how weight is earned or closing the group needs at least three quarters of the weight cast. It also needs at least three quarters of the members who vote, counted one each. Results go into our records with the weight behind each side.",
      ],
      objectionsDeadlocks: [
        "Any member can question the weight record before a vote, and the vote waits until two members who are not part of the dispute have checked it. A passed proposal waits two days before it takes effect, so members who strongly disagree can ask for it to be reconsidered, or leave with what our Rule says they are owed. Members with little weight can still bring proposals. If our Rule caps the weight one member can hold, weight above the cap does not count.",
      ],
    },
    "general-meeting": {
      corePrinciple: [
        "The members are the highest authority in this group. Once a year, and whenever enough members ask, we all meet to make the decisions that bind everyone, choose who holds our largest roles and hear how they used the power we gave them. Many co-op and nonprofit bylaws require this meeting. Gathering everyone costs time, and it breaks when it becomes a ritual that approves what a few people decided beforehand.",
      ],
      stepByStepInstructions: [
        "We hold a general meeting at least once a year. Every member gets the date, the agenda and every written proposal at least fifteen days ahead, where every member will see it. Any member can add an item until a week before. The meeting needs at least half of active members, and at least two when we have that many. In a group of more than a hundred, a tenth is enough. Members take part in person, by video or in writing. A facilitator who holds no other role runs it, or someone from outside the group if every member holds a role. It decides by our other method for big decisions, or if there is none, by more than half of the active members who vote. Role holders report on their work and on shared money. Minutes go into our records within a week.",
      ],
    },
    "shared-money": {
      corePrinciple: [
        "Money is where trust breaks first, so we write down where it is kept, who can act on it and who checks. Money held in one member’s name puts that member at risk and leaves the group exposed, so every account has more than one pair of hands on it. Members who cannot read the money do not govern it, so the books are open to every member. This breaks when one person holds every key.",
      ],
      stepByStepInstructions: [
        "Shared money is kept in an account in the group’s name or with a fiscal sponsor, a nonprofit that holds money for groups. Until then, the member holding it keeps it apart from their own money and a second member can see every payment. At least two members can act on every account. Every payment goes into our records with its amount, date, purpose and who made it, with a receipt where there is one. Aid requests reach the group without a name.",
      ],
      objectionsDeadlocks: [
        "Each month a member who did not spend, or someone from outside the group if every member spent, checks the books against the account and posts a summary for every member, naming nobody who received aid. Any member can question a payment, and payments of that kind wait until two members have looked. Worries about misuse go to our conflict process, and nobody loses their place for raising one. Members are paid back within two weeks of showing a receipt. A group of one logs every payment in our records instead of asking a second member.",
      ],
    },
    "spending-limits": {
      stepByStepInstructions: [
        "Any member can spend up to $50 of the group’s money for the group’s work without asking first. Up to $500 needs one other member’s written agreement before the money is spent, and a text or an email counts as written. More than $500 is a decision of the whole group. A cost the group has already approved, such as rent or another regular bill, needs no new decision each time it comes due. Costs for one purchase count together, so nobody splits a purchase to stay under a limit. Whoever spends writes the amount, the date, what it paid for and who agreed in our records, with a receipt where there is one. When the money helps a person, the request reaches the group without their name.",
      ],
    },
    "emergency-decisions": {
      supportText: [
        "When waiting would cause harm, one member can act to prevent it, tells every member within 24 hours and the action lapses after 14 days unless the group confirms it.",
      ],
      corePrinciple: [
        "Some decisions cannot wait for our usual process, and safety comes before procedure. In an emergency one member can act alone to prevent immediate harm. Then the whole group takes the decision back. Emergency powers pull against our usual care and openness, so we keep them narrow, report them at once and let them lapse unless the group confirms them. An emergency that keeps coming back needs a regular process instead. A risk from one member’s conduct goes to our conflict process, never to a vote of every member.",
      ],
      stepByStepInstructions: [
        "An emergency is a risk to someone’s safety, a legal threat, losing a space or a deadline we would otherwise miss. A legal threat or legal deadline goes first to the members who handle legal matters, who use these powers to protect it. If harm cannot wait for a vote, any member does the least that prevents it, and gets help from outside the group for immediate danger. Otherwise, any active member can call an emergency vote where every member will see it. It stays open 24 hours. It passes with at least three quarters of the active members who vote, if at least two members and a quarter of active members vote. Spending over $500 needs that vote, or two members when safety cannot wait. Whoever acts tells every member within 24 hours.",
      ],
    },
    "elected-board-of-directors": {
      supportText: [
        "Members elect a board for set terms to make defined decisions between general meetings, and can recall any director.",
      ],
    },
    "changing-this-rule": {
      corePrinciple: [
        "This Rule belongs to all of us, so any member can propose a change and every change is ours to decide together. Changes get more notice and a higher bar than other decisions, because they change how every later decision is made. Once a year we read the Rule together and fix what is not working. A Rule that is too hard to change gets quietly ignored, and one that is too easy to change protects nobody.",
      ],
      objectionsDeadlocks: [
        "A member who objects says which part harms the group and can offer other wording, and the fifteen days restart once for the new version. No change is made by an emergency decision, and no change applies to a conflict that has already started. No change can take away a member’s right to propose a change, to read this Rule or to leave. Where our governing documents or the law differ from this Rule, they govern. A change that fails twice waits six months before it comes back.",
      ],
    },
    "consensus-decision-making": {
      corePrinciple: [
        "We move together or not at all on the decisions that only work when everyone is behind them, such as our purpose, our name, who belongs and this Rule. Every member can stand aside or block. Consensus costs time and slows badly past about twenty people. It breaks when a block becomes one person’s veto over taste, or when consensus quietly comes to mean that the people who started the group agree.",
      ],
      stepByStepInstructions: [
        "A member shares a written proposal where every member will see it at least three days before the meeting, and members who cannot come can send a concern or a block in writing. At the meeting a facilitator takes clarifying questions first, then concerns, and the group amends the proposal until it holds. The facilitator then asks whether anyone stands aside or blocks. To stand aside is to say I will not help, and I will not stop you. To block is to say this crosses a line for the whole group. With no block, the proposal passes if at least half of active members take part in person or in writing, and at least two when we have that many. In a group of more than a hundred, a tenth is enough. Stand asides go into our records with it.",
      ],
      objectionsDeadlocks: [
        "A block must name how the proposal harms our values, our purpose or this Rule, and the member who blocks helps write an alternative within two weeks. If the block still stands after that, the proposal fails and things stay as they are. If a quarter or more of those taking part stand aside, we treat the proposal as weak and rework it before it passes. When a matter cannot wait, a member may act alone only to prevent immediate harm. They tell every member within 24 hours, and the action lapses after 14 days unless the group confirms it. If blocks keep stalling us, we consider adding a fallback vote.",
      ],
    },
    "consent-sociocracy": {
      objectionsDeadlocks: [
        "The objector and the group test each objection together against the written test, and the facilitator does not rule on it alone. The group then changes the proposal to resolve the objection, often by shrinking it, adding a check or setting an earlier review. If it cannot be resolved in two meetings, the proposal goes to the wider group, or fails and things stay as they are. When a matter cannot wait, a member may act alone only to prevent immediate harm. They tell every member within 24 hours, and the action lapses after 14 days unless the group confirms it. At the review date we keep, change or drop the decision.",
      ],
    },
    "rotating-roles": {
      stepByStepInstructions: [
        "We list the roles that rotate, such as facilitator, note taker, timekeeper, press contact and whoever reads the bank statement. Each role passes to the next willing member every three months, by a written order or by drawing names. The outgoing holder spends one shift or meeting beside the new one and hands over notes and anything else the role needs, and passwords the outgoing holder knew are changed. Roles that need continuity, such as the books, run for a year with a named second person learning alongside. No member holds the same rotating role twice in a row unless nobody else is willing.",
      ],
    },
    "decisions-about-one-person": {
      supportText: [
        "Decisions about one person’s aid, health, pay or legal situation go to the smallest circle that can make them.",
      ],
      corePrinciple: [
        "Openness is for the shelf and the budget, not for one person’s private life. Decisions about one person, such as their aid, health, pay, legal situation or need for an accommodation, go to the smallest circle that can make them well. We record that the circle decided and leave out the details. This protects people, and it can also hide unfairness, so the circle is named, small and answerable to all of us.",
      ],
      objectionsDeadlocks: [
        "A circle member who is close to the person steps aside and a backup takes their place. The person the decision is about can ask for it to be reviewed by one other circle member or a member they trust. Once a year the circle tells the group, without names, how many decisions it made and of what kind. Conflicts and safety concerns go to our conflict process, and a worker co-op or a group with staff also keeps written harassment and discrimination procedures.",
      ],
    },
    "follow-through": {
      supportText: [
        "Every decision names who does it, who checks and when we review it, and missed commitments meet steps agreed in advance.",
      ],
    },
    "majority-rule": {
      corePrinciple: [
        "Every member’s vote counts the same, and the side with more votes wins. Voting is fast, familiar and easy to record, and the bylaws of many co-ops and nonprofits require it. It also makes losers, so we use it for real choices between options and as a fallback, not for things people will have to live inside. It breaks when it is the only tool and the group splits along its first fault line.",
      ],
      stepByStepInstructions: [
        "A member shares a written proposal or a list of options where every member will see it at least a week before the vote. Members discuss it and the final wording is fixed before voting opens. Each active member has one vote, cast in a meeting, by secret ballot or online. A vote counts only if at least half of active members take part, and at least two when we have that many. In a group of more than a hundred, a tenth is enough. A proposal passes with more than half of the votes cast. When there are more than two options and none gets more than half, the two with the most votes go to a second vote. The result goes into our records with the count.",
      ],
    },
    "supermajority-rule": {
      corePrinciple: [
        "Some decisions are too big to pass on a bare majority. A larger share protects members on the losing side and keeps big changes stable, because the next narrow vote cannot undo them. We ask for at least three quarters of the active members who vote, so every high bar in this Rule uses the same number. It pulls against speed, and it breaks when a small minority uses the high bar to block every change.",
      ],
      stepByStepInstructions: [
        "A member writes the proposal and shares it where every member will see it at least a week before the vote. Members discuss it, and the final wording is fixed before voting opens. Each active member has one vote. A vote counts only if at least half of active members take part, and at least two when we have that many. In a group of more than a hundred, a tenth is enough. The proposal passes when at least three quarters of the active members who vote are in favor. When three or fewer vote, that is every one of them. The result goes into our records with the count and any dissenting views members ask to include.",
      ],
      objectionsDeadlocks: [
        "A proposal that wins a majority but not three quarters of those who vote fails, and things stay as they are. Members who voted no say what would win them over, and a revised proposal can return after a month. If too few members vote, the vote is held again within two weeks after a reminder to every member. A member who is the subject of a vote does not vote on it.",
      ],
    },
    "coordinating-committee": {
      supportText: [
        "A small committee handles what falls between working groups between meetings, and reports to every member.",
      ],
    },
    "appointed-board": {
      stepByStepInstructions: [
        "The board names its members for terms of two years and writes down how each seat is filled, including any seats named by investors, funders or founders. Until we have more than seven members, every member sits on it. It decides only what our governing documents and this Rule give it, such as the budget, hiring the director and legal duties, and other decisions stay with the people doing the work. It meets at least every three months and shares a summary of every decision with members and staff within two weeks. At least one seat goes to someone chosen by staff, volunteers or the people the group serves. No director serves more than three terms in a row. When we have more roles than people to fill them, one person can hold more than one, or we ask someone outside the group. Nobody checks their own work.",
      ],
    },
    "consensus-seeking-with-delegates": {
      objectionsDeadlocks: [
        "A delegate who cannot agree without new instructions asks for a pause, and the delegates meet again within two weeks once delegates have checked with their groups. If a group still objects after two rounds, the delegates vote. The proposal passes with at least three quarters of the delegates who vote. At least half of the delegates must vote, and at least two when we have that many. With more than a hundred delegates, a tenth is enough. Otherwise it fails, and any group can still act on it alone. Any group can recall its delegate at any time. Each group keeps its own Rule, its own money and its own decisions.",
      ],
    },
    "petition-and-referendum": {
      stepByStepInstructions: [
        "A member writes the question as a proposal and shares it where every member will see it. Active members sign it by name on a list that only the members collecting signatures and two checkers see. When one tenth of active members have signed, the question goes to a vote of every active member within a month, with at least a week’s notice, or fifteen days if it changes this Rule. The vote counts only if at least half of active members take part, and at least two when we have that many. In a group of more than a hundred, a tenth is enough. It passes with more than half of the votes cast. A change to this Rule needs at least three quarters of the active members who vote. Whoever holds that area carries it out.",
      ],
    },
    "annual-budget": {
      supportText: [
        "Members approve a yearly budget, and the people holding each line spend within it without asking again.",
      ],
      objectionsDeadlocks: [
        "A line holder who expects to overspend by more than a tenth tells the group, and the extra amount follows the same limits as spending outside the budget. Any member can ask for a mid-year review, which happens at the next meeting. If no new budget is approved when the year ends, the old one continues for three months at the same amounts. Money set aside for aid is never moved to cover overspending elsewhere without a decision of the whole group.",
      ],
    },
    "pay-and-hiring": {
      supportText: [
        "We set pay on a written scale every member can read, cap the pay gap and decide hiring together.",
      ],
      corePrinciple: [
        "Pay and hiring decide who the group becomes, so they belong to all of us. Pay that is secret or set by one person turns a cooperative into an ordinary workplace. We write down how pay is set and keep the gap between the highest and lowest pay small. This pulls against flexibility in a tight job market, and it breaks when exceptions pile up outside the scale.",
      ],
      stepByStepInstructions: [
        "Our pay scale is written in our records, and every member can read it and what each role is paid. The highest pay is no more than three times the lowest unless the group decides otherwise. Once a year the members review pay as a decision of the whole group, and raises follow the scale rather than private deals. We hire by a decision of the whole group, or through a hiring working group with written criteria, and every finalist meets more than one member.",
      ],
      objectionsDeadlocks: [
        "A member who thinks their pay breaks the scale can ask for a review by two members who do not set pay. Nobody votes on their own pay or on hiring a relative or partner. Ending someone’s job follows our written discipline steps, our conflict process and employment law, and in a worker co-op our governing documents on member shares. Worries about pay go to our conflict process, and nobody loses their place for raising one.",
      ],
    },
    "on-site-lead": {
      supportText: [
        "During a shift or action, one named member makes the safety calls on the spot, and the group reviews them afterward.",
      ],
      corePrinciple: [
        "In the field there is no time for a meeting. During a shift, a distribution or an action, one named member makes the calls that keep people safe, and everyone follows them for that shift. Clear authority for a few hours and a review afterward is how crews stay safe without a boss. This power ends with the shift. It breaks when the lead’s word starts to carry over into decisions that belong to the group.",
      ],
      stepByStepInstructions: [
        "Before each shift or action, the members going name one lead and a backup, choosing from members with at least three shifts. The lead checks that everyone knows the plan, who they are paired with and how to reach help. During the shift the lead can pull anyone out of danger, change the plan, end the shift early and get help from outside the group. Everyone follows the lead’s safety calls at once and discusses them afterward. Within a week, the members who were there review what happened and note what to change.",
      ],
      objectionsDeadlocks: [
        "If the team loses confidence in the lead during a shift, the lead hands over to the backup on the spot, and nobody argues about it until everyone is safe. The lead’s power covers only that shift and only safety, so new rules, spending and membership go to the group as usual. Asking a person to leave follows our conflict process, and one member can be both lead and safety lead. A lead is not blamed for a good faith call, and repeated problems go to our conflict process.",
      ],
    },
    "conflicts-of-interest": {
      supportText: [
        "A member with a personal stake in a decision says so and steps out of deciding it.",
      ],
      stepByStepInstructions: [
        "Before any decision about money, contracts, hiring, pay, aid or choosing people for roles, whoever runs the decision asks whether anyone has a personal stake. A stake means the decision could bring a member, their family, a close friend or another group they work for money, work, aid or another benefit. A member with a stake says so, can answer questions and then leaves the decision to the others. The record of the decision notes that a stake was declared, without private details. Once a year each role holder writes down any stake they have in businesses or groups we pay, fund or work with, where members can see it.",
      ],
    },
    "closing-the-group": {
      corePrinciple: [
        "Groups end, and ending well is part of governing ourselves. We decide now, while we are calm, how we would close or merge, so a tired few cannot quietly shut the group down or walk away with what we built together. After debts and member shares are paid, what we hold in common passes to another group with similar aims. This pulls against members’ own claims on the money, and it fails when nobody reads it until the end.",
      ],
      stepByStepInstructions: [
        "Any member can propose closing the group or merging it with another. The proposal goes where every member will see it and is raised at the next meeting at least thirty days before the decision. It is a decision of the whole group. Where that method ends in a vote, the vote needs at least three quarters of the active members who vote. At least half of active members must take part in that vote, and at least two when we have that many. In a group of more than a hundred, a tenth is enough. A method that sets its own turnout keeps it. Two members chosen by the group then wind things down within three months. They pay debts, return member shares as our governing documents say, close accounts and give what remains to a group with similar aims that the members choose. They tell our partners early.",
      ],
      objectionsDeadlocks: [
        "If the proposal fails, it waits six months before it returns, unless something major has changed. Nobody takes shared money or equipment home when the group closes, apart from member shares and money they are owed. Records about people we served are deleted rather than handed on, unless those people agree. A nonprofit also follows the law on where its assets go. While a legal matter is open, nothing is given away or deleted without a lawyer’s advice. If too few members remain to decide, the last active members follow these steps and tell every member what they did.",
      ],
    },
    "decide-by-formula": {
      objectionsDeadlocks: [
        "Any member can ask for a result to be checked, and two members recalculate it. If the formula gives a result that is clearly wrong or harmful, any two members can pause it, and that case becomes a decision of the whole group. The formula is reviewed once a year, with the members it affects taking part. Nobody loses aid or pay while a review is under way.",
      ],
    },
    "liquid-democracy": {
      stepByStepInstructions: [
        "Any active member can name another member as their delegate, for every question or for one area, such as money or code, in a record every member can see. When a vote opens, a delegate’s vote counts for themselves and for everyone who handed them a vote. A member who votes directly overrides their delegate on that question. A proposal passes with more than half of the votes, counting delegated votes. The votes of at least half of active members must be counted, and at least two when we have that many. In a group of more than a hundred, a tenth is enough. Delegates explain their votes where every member will see it. A delegation ends when either member ends it, and a delegate cannot pass on votes they hold for others.",
      ],
    },
    "ranked-choice-voting": {
      stepByStepInstructions: [
        "Candidates or options are shared where every member will see them at least a week before the vote. Each active member ranks as many as they like, first, second, third and so on. The vote counts only if at least half of active members take part, and at least two when we have that many. In a group of more than a hundred, a tenth is enough. Two members count the first choices. If one has more than half, it wins. If not, the one in last place is dropped, and those ballots go to each voter’s next choice. This repeats until one has more than half of the ballots still counting. The full count of each round goes into our records.",
      ],
    },
    "random-choice": {
      objectionsDeadlocks: [
        "Anyone can say before the draw that the choice is too important for chance, and it goes back to our usual method. Once drawn, the result stands for that choice. A member who keeps drawing a task nobody wants can swap with a willing member. Random choice is never used to decide about one person’s membership, aid or safety.",
      ],
    },
    "cumulative-voting": {
      objectionsDeadlocks: [
        "If two tie for the last seat, they go to a quick second vote between the two, and if they are still tied, we draw lots. For elections, a vote counts only if at least half of active members take part, and at least two when we have that many. In a group of more than a hundred, a tenth is enough. Priorities guide our work, and spending over $500 is still a decision of the whole group. Members who cannot attend can send their votes to the counters beforehand, and any member can ask for a recount within three days.",
      ],
    },
    "formal-motions": {
      supportText: [
        "At formal meetings, proposals move by motion, second, discussion, amendment and vote, in an order every member can follow.",
      ],
      corePrinciple: [
        "Large meetings need a shared order so that everyone knows what is being decided and when. A motion puts one proposal on the table, a second shows at least two members want to discuss it, and amendments improve it before the vote. Many co-op and nonprofit bylaws expect this order. It protects fair debate and the minority’s right to be heard. It breaks when rules of order become a weapon that only the experts in the room can use.",
      ],
    },
    "how-we-are-covered": {
      stepByStepInstructions: [
        "Taking on, changing or ending any of these is a decision of the whole group. Two members keep a cover sheet in our records. It names our sponsor or entity and our contact there, each policy with what it covers and when it ends, each permit or license with its renewal date, and who may sign. Our sponsor’s agreement binds us the way our governing documents would. Before we sign anything, take on a new kind of spending or hold an event that needs cover, the two members check that the agreement allows it. No member signs a contract, lease, waiver or permit for us without a decision of the whole group, except a renewal the cover sheet already lists, and two members sign whatever we sign. Every three months the two members check the sheet and post anything that ends within 60 days where every member will see it. After a serious injury, damage or a claim, once anyone hurt is cared for, the members who handle legal matters tell the insurer and our sponsor, and a legal hold starts.",
      ],
    },
  },
  conflictManagement: {
    "precautionary-suspension": {
      corePrinciple: [
        "Safety comes first and a fair process follows. When someone may put others at risk, we pause their access at once instead of waiting for a hearing. A pause is not a finding, and we say so. It protects people and what we share while the facts are gathered, and it ends on a date. It pulls against fairness to the person paused, so it is short, explained and open to review. It breaks when a pause becomes a quiet way to remove someone.",
      ],
    },
    "graduated-responses": {
      restorationFallbacks: [
        "A response takes effect when the person accepts it or as a decision of the whole group. Each response ends on its review date unless the behavior goes on. After the person has been heard, removal needs at least three quarters of the active members who vote. At least half of active members must vote, and at least two. In a group of more than a hundred, a tenth is enough. Where we employ people, these are also our written discipline steps and follow employment law. No response cuts off aid.",
      ],
    },
    "conflict-working-group": {
      restorationFallbacks: [
        "Otherwise members get a summary without private details, and the plan takes effect after 15 days unless a member raises a concern. A standing concern sends the plan to a vote, where it needs at least three quarters of the active members who vote. At least half of active members must vote, and at least two. In a group of more than a hundred, a tenth is enough. The people involved can answer in writing and neither vote nor count. A failed plan is revised within two weeks, with any separation kept meanwhile. After the person has been heard, removal needs a vote with the same share and turnout. It never cuts anyone off from aid. Notes are deleted two years after a case closes.",
      ],
    },
    "harassment-and-discrimination-complaints": {
      corePrinciple: [
        "Everyone who works or volunteers with us can take part free from harassment and discrimination. A worker co-op or any group with staff is an employer, with legal duties that a friendly process cannot meet. So these reports skip the first steps of our conflict process and go to people ready to take them, whatever the role of the person reporting. It pulls against keeping things in the family, and it breaks when the only people to tell are friends of the person reported.",
      ],
    },
    "code-of-conduct-team": {
      supportText: [
        "A small team named in advance takes reports about conduct in our spaces, keeps them private and responds in proportion.",
      ],
      restorationFallbacks: [
        "The person who reported learns the outcome, without the other person’s private details. Either side can appeal within 14 days to team members who took no part, or else to two members outside the team. A missed deadline sends the report to the second contact. Anyone removed can ask for review after a year. After a member has been heard, removing them needs at least three quarters of the active members who vote. At least half of active members must vote, and at least two. In a group of more than a hundred, a tenth is enough. Removal never cuts anyone off from aid. Reports are deleted after two years unless the person is reported again. Nobody loses their place for making a report.",
      ],
    },
    "hearing-panel": {
      restorationFallbacks: [
        "The decision takes effect when the panel issues it. Either side can appeal within 14 days over a broken procedure or new facts, to three panelists who took no part. A late panel is replaced if either side asks. A finding for removal goes to a vote of the active members after the person has been heard. It needs at least three quarters of those who vote. At least half of active members must vote, and at least two. In a group of more than a hundred, a tenth is enough. Removal never cuts anyone off from aid. Nobody loses their place for bringing a case or being a witness. Case notes are deleted two years after a case closes.",
      ],
    },
    "managerial-decision": {
      supportText: [
        "Where we have managers, a manager settles conflicts about the work within written limits, and staff can take a grievance past them.",
      ],
    },
    "conflict-workshops": {
      supportText: [
        "Twice a year, members practice the skills our conflict process needs, from hard conversations to being a fair friend.",
      ],
    },
    "safety-lead": {
      corePrinciple: [
        "Danger at an event cannot wait for a meeting. So one person at every event, shift or distribution knows that watching for safety is their job, and nobody has to wonder who acts. Their power is short and narrow. They can calm things down, keep people apart and ask someone to leave for the day, and anything longer goes to our conflict process. It pulls against an open door, and it breaks when the lead is too tired to notice or is part of the trouble.",
      ],
      processProtocol: [
        "For each event, shift or distribution we name a safety lead and a backup, and everyone working knows who they are. Where our Rule names an on-site lead, one member can hold both roles. The safety lead stays sober, carries our list of outside help and checks in with the people working. If someone threatens, harms or frightens others, the safety lead first tries to calm things, then can separate people and ask a person to leave for the rest of the day. In immediate danger they get help from outside the group first. Within 24 hours they write a short note, without the names of the people we serve, for two members not involved, who take it into our conflict process if it needs more.",
      ],
    },
    "legal-action": {
      processProtocol: [
        "Anyone handed legal papers for us notes when and from whom and sends a copy that day to the members who handle legal matters. Nobody else replies, signs, promises or hands over anything for us. Those members check the papers are real, tell any insurer in writing at once and find a lawyer through our list of outside help. If a legal deadline will pass before the group can decide, they act only to protect it, spending up to $500. That step lapses after 14 days unless the group confirms it, but nothing is withdrawn that would lose the case. Within a week they tell members what arrived, leaving out names and our lawyer’s advice. Suing, answering, settling or appealing is a decision of the whole group, without any member on the other side, after a lawyer’s advice in a meeting or call.",
      ],
      restorationFallbacks: [
        "A legal hold covers anything the matter may need, since destroying records once trouble is likely can be a crime. A letter or request is not an order. We follow a judge’s warrant at once and give only what an order requires. Unless a judge forbids it, we tell the people named first, or once officers leave. We never take legal action over a concern, a report or organizing, and never lock anyone out of their home or cut its utilities. Nobody’s name or story goes into a court filing without their consent unless the law requires it. Nobody loses their place, roles, shifts, pay or aid for going in good faith to a lawyer, an agency, the police or a court.",
      ],
    },
    "police-and-immigration-visits": {
      processProtocol: [
        "Wherever we work together, at an event or in our space, one named member and a backup speak with officers while everyone else keeps working or steps back. Where we have a space, we mark its private areas and keep their doors closed. The member asks for the officers’ names, badge numbers, reason and any warrant, and reads it without opening a door. A warrant signed by a judge lets officers search the places it names. A paper signed only by an immigration officer is not a judge’s warrant and does not by itself open private areas. If officers go in anyway, we say we do not consent, never block a door or a person, and write down what happens. Anyone can decline to answer and ask for a lawyer, giving only their name where the law requires it. Nobody answers questions about other people or hands over any list. One member calls the members who handle legal matters and the legal help on our list of outside help.",
      ],
      restorationFallbacks: [
        "Nobody resists, runs, lies, hides or deletes anything, or unlocks another member’s phone. Members who face added risk can calmly step away before officers stop them, and nobody asks why. Anyone filming keeps the faces of members and the people we serve out of the frame. Within 24 hours the member who spoke writes the members who handle legal matters a short note, naming none of the people we serve. Nobody loses their place, roles, shifts, pay or aid for acting in good faith during a visit. Once a year we practice and ask a lawyer whether these steps still fit.",
      ],
    },
    "legal-support-for-members": {
      processProtocol: [
        "Our list of outside help names a legal hotline, and members carry its number on paper before street work, since phones can be taken. Our work means a shift, action or task the group or a working group agreed to. Before an action where arrests are likely, we name two members and a backup for jail support. Each member can give one of them their legal name, birth date, medication needs and whether they want bail. When a member is held, the jail support members call the hotline, find the member and meet them on release with a ride and food. Bail is paid only when the member asks, from a bail fund or shared money, by two members who tell every member within 24 hours. More than $500 needs a decision of the whole group unless the member would stay held. Before paying, they ask the hotline whether the member may have an immigration hold. A member sued or subpoenaed for our work gets our help finding a lawyer.",
      ],
    },
    "disputes-with-partners": {
      corePrinciple: [
        "We work with other groups, funders, landlords and suppliers, and our Rule binds none of them. So we agree ahead of time, in writing, how a dispute with a partner will be handled, and keep each dispute with the few people who hold the relationship for as long as that works. Walking away from a partnership is a fair outcome. A dispute with a partner is never a reason to share private details about our members or the people we serve.",
      ],
      restorationFallbacks: [
        "A dispute that could cost more than $500, end a partnership or change what we do is a decision of the whole group. We ask a lawyer before signing anything that settles a claim and before any legal step. For a dispute on our list for binding arbitration, groups in our network that agreed to the list follow it instead of these steps. Notes on each dispute stay with those handling it. When a dispute ends, we tell members what changes in the work and note what to write differently in our next agreement.",
      ],
    },
    "working-with-children": {
      corePrinciple: [
        "Abuse happens where adults are trusted and alone with people who cannot easily speak up. We prevent it with simple habits everyone follows, not with trust in good people. These habits cover childcare at meetings, youth programs, school drives and work with adults who depend on others for care. They pull against convenience, and they break when a shortage of volunteers becomes a reason to skip them.",
      ],
      restorationFallbacks: [
        "Any member who suspects abuse can report it outside the group at any time, and our list of outside help names who to call. Members who must report child abuse by law do so. A member a concern is about steps away from this work at once while our conflict process looks into it, as a pause and not a finding. Nobody loses their place for raising a concern.",
      ],
    },
    "restorative-practices": {
      supportText: [
        "When someone owns the harm they caused and the person harmed wants it, a facilitator helps them agree how to repair it.",
      ],
    },
    "non-binding-arbitration": {
      processProtocol: [
        "Either side can propose it once talking has not settled a dispute within 30 days and mediation has failed or been turned down. When a member proposes it to the group, the group takes part, and otherwise the other side answers within a week. The sides choose an arbitrator within 14 days, or the body that appoints for us does. When the group is a side, the arbitrator is never a member or anyone we used in the past two years. A member on the other side neither votes nor counts. The arbitrator discloses any tie, hears both under our fair hearing safeguards and recommends within 30 days.",
      ],
      restorationFallbacks: [
        "Each side says in writing within 14 days whether it accepts all, part or none, and after a reminder silence means no. The parts both accept become a written agreement that binds them, so a member can take advice first. If either side says no, a dispute on our list for binding arbitration goes there if both sides agreed to the list. Any other dispute returns to our conflict process. Saying no is never held against anyone. As far as the law allows, what either side says or offers is used later only to keep someone safe. It hears none of the matters outside arbitration. When a member is a side, the group pays the arbitrator. Our records note only that it took place, and the note is deleted after two years.",
      ],
    },
    "binding-arbitration": {
      processProtocol: [
        "Our list for binding arbitration binds nobody until a lawyer says it can. Adding a dispute needs at least three quarters of the active members who vote. At least half of active members must vote, and at least two when we have that many. In a group of more than a hundred, a tenth is enough. Each member hears the list in a language they understand, with what agreeing gives up, then decides separately in writing. Joining, aid and work never depend on it. A yes can be taken back for disputes that begin later. People under 18, partners and the people we serve, including members receiving aid, are never bound. The sides choose an arbitrator within 14 days, or the body that appoints for us does. When the group is a side, the arbitrator is never a member or anyone we used in the past two years. The arbitrator discloses any tie, hears both under our fair hearing safeguards and decides in writing within 30 days. The arbitrator decides without a side only after two written notices 14 days apart, sent every way we know.",
      ],
      restorationFallbacks: [
        "It hears none of the matters outside arbitration, and a court decides whether a dispute is on our list. Small claims court, urgent court orders and government agencies stay open, and legal deadlines keep running. If no arbitrator is in place after 60 days, either side can go to court. When a member is a side, the group pays the arbitrator within 30 days or the member can go to court. The list binds the group as it binds members. The decision is final after 14 days unless the body that appoints for us has granted a new hearing by then. Nothing owed is ever taken from anyone’s aid.",
      ],
    },
  },
};

/** Earlier scope lists of decision agreements. */
const EARLIER_SCOPES: Partial<Record<string, readonly (readonly string[])[]>> =
  {
    "emergency-decisions": [
      ["Emergencies", "Threats to safety", "Legal deadlines", "Losing a space"],
    ],
  };

export function earlierValueMeanings(
  valueId: string | null,
): readonly string[] | undefined {
  return valueId ? EARLIER_VALUE_MEANINGS[valueId] : undefined;
}

export function earlierAgreementTexts(
  group: MethodFacetGroupKey,
  cardId: string,
  field: string,
): readonly string[] {
  return EARLIER_AGREEMENT_TEXTS[group]?.[cardId]?.[field] ?? [];
}

/** The order of a scope list is not something the community wrote. */
function listKey(list: readonly unknown[]): string {
  return JSON.stringify([...list].sort());
}

/** `words` is a part's text, or the list of an agreement's ticked scopes. */
export function isEarlierAgreementText(
  group: MethodFacetGroupKey,
  cardId: string,
  field: string,
  words: unknown,
): boolean {
  if (Array.isArray(words)) {
    return (
      group === "decisionApproaches" &&
      (EARLIER_SCOPES[cardId] ?? []).some(
        (scopes) => listKey(scopes) === listKey(words),
      )
    );
  }
  return (
    typeof words === "string" &&
    earlierAgreementTexts(group, cardId, field).includes(words)
  );
}
