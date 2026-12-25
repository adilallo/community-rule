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

/** Earlier texts by section, agreement id and field. */
const EARLIER_AGREEMENT_TEXTS: Partial<
  Record<
    MethodFacetGroupKey,
    Partial<Record<string, Partial<Record<string, readonly string[]>>>>
  >
> = {
  decisionApproaches: {
    "supermajority-rule": {
      corePrinciple: [
        "Some decisions are too big to pass on a bare majority. A larger share protects members on the losing side and keeps big changes stable, because the next narrow vote cannot undo them. We ask for at least three quarters of the active members who vote, so every high bar in this Rule uses the same number. It pulls against speed, and it breaks when a small minority uses the high bar to block every change.",
      ],
    },
  },
};

export function earlierValueMeanings(
  valueId: string | null,
): readonly string[] | undefined {
  return valueId ? EARLIER_VALUE_MEANINGS[valueId] : undefined;
}

export function isEarlierAgreementText(
  group: MethodFacetGroupKey,
  cardId: string,
  field: string,
  text: unknown,
): boolean {
  return (
    typeof text === "string" &&
    (EARLIER_AGREEMENT_TEXTS[group]?.[cardId]?.[field]?.includes(text) ?? false)
  );
}
