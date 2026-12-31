import type { ReactNode } from "react";
import { hostGrotesk } from "../../../fonts/host-grotesk/hostGrotesk";
import { sortsMillGoudy } from "../../../fonts/sorts-mill-goudy/sortsMillGoudy";
import AlsoInAnthology from "../_components/AlsoInAnthology";
import KeptBox from "../_components/KeptBox";
import { Blank } from "../_components/WriteIn";
import ZineArt from "../_components/ZineArt";
import { ZineGrid } from "../_components/ZineLayout";
import ZineLink from "../_components/ZineLink";
import ZinePage, { zineMetadata } from "../_components/ZinePage";

export const metadata = zineMetadata("002");

const GOUDY = "font-[family-name:var(--font-sorts-mill-goudy)] font-normal";
// `--k` is the size that fills the column of the 390 and of the 1280 frame.
const H2 = `scroll-mt-8 whitespace-nowrap text-[length:min(84px,calc(var(--k)*(100cqw-40px)/350))] leading-[0.88] tracking-[-0.045em] md:text-[84px] lg:text-[length:calc(var(--k)*var(--px))] large-text:text-[length:min(72px,calc(var(--k)*(100cqw-40px)/740))] large-text:whitespace-normal lg:large-text:col-span-full lg:large-text:text-[length:calc(66*var(--px))] ${GOUDY}`;
const NARROW = "md:max-lg:max-w-[34em]";
const HANGING =
  "max-[375px]:pl-[18px] max-[375px]:-indent-[18px] md:max-lg:pl-[18px] md:max-lg:-indent-[18px]";
const SECTION = "mt-18 md:mt-22 lg:mt-32";
const TEXT = "flex flex-col gap-[14.4px] lg:gap-4";
const BESIDE = `mt-[27px] ${NARROW} lg:col-span-6 lg:col-start-7 lg:mt-3 lg:large-text:col-span-full lg:large-text:mt-8 ${TEXT}`;
const LEFT = `mt-[27px] ${NARROW} lg:col-span-5 lg:col-start-3 lg:mt-[55px] ${TEXT}`;
const RIGHT = `mt-[14.4px] ${NARROW} lg:col-span-5 lg:col-start-8 lg:mt-[55px] ${TEXT}`;
const HEAD = "scroll-mt-8 font-bold";
const LINK =
  "underline decoration-1 underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-current";

function Caption({ number, children }: { number: number; children: string }) {
  return (
    <p className="mt-4 text-[15px] leading-[20.3px] font-medium lg:text-[16px] lg:leading-[21.6px]">
      <em className={`text-[19.5px] leading-none lg:text-[20.8px] ${GOUDY}`}>
        fig.
      </em>{" "}
      {number}. {children}
    </p>
  );
}

function Figure({
  number,
  caption,
  className = "lg:col-span-full",
  children,
}: {
  number: number;
  caption: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <ZineGrid className="mt-[45px] md:mt-12 lg:mt-[79px]">
      <figure className={className}>
        {children}
        <figcaption>
          <Caption number={number}>{caption}</Caption>
        </figcaption>
      </figure>
    </ZineGrid>
  );
}

const QUESTIONS = [
  "What do we hold?",
  "Who might want it?",
  "What would it cost if they got it? The neighbors first and then the group.",
  "What will we keep doing?",
];

const ACCOUNTS = [
  "Email",
  "Bank",
  "Group chat",
  "Payment app",
  "Shared drive",
  "Domain and website",
];

const STEPS = [
  "Contain it. Change the passwords, log out every open session and remove any lost device.",
  "Tell the people whose information got out, plainly and soon. Name now who does the telling. State breach law may set a deadline, so ask a lawyer.",
  "Change the practice that let it happen.",
];

const THIS_MONTH: ReactNode[] = [
  "A second holder for every account, the bank included.",
  <>
    A shared password manager. Every group login in it,{" "}
    <span className="whitespace-nowrap">two-factor</span> on and two vault
    admins.
  </>,
  <>
    The request form cut to the three fields from{" "}
    <a href="#keep-less" className={LINK}>
      Keep less
    </a>
    .
  </>,
];

const NEXT_MONTHS: ReactNode[] = [
  "What you hold, on the wall. One meeting, sticky notes and a date.",
  "The access map filled in with roles and checked every six months.",
  "A one-page keep and delete policy. Shred the paper on the same dates.",
  "One encrypted backup somewhere else.",
  "Every sharing, chat and payment setting checked. Link sharing off, disappearing messages on and the payment app set to private.",
  "The request list and member files in a locked box.",
  "The plan for when something goes wrong. Three steps, a lawyer’s number and the helpline.",
];

function Checklist({ start, lines }: { start: number; lines: ReactNode[] }) {
  return (
    <ol start={start} className="mt-3 max-lg:text-wrap lg:mt-[22px]">
      {lines.map((line, index) => (
        <li
          key={index}
          className="grid grid-cols-[40px_34px_minmax(0,1fr)_108px] border-t border-current pt-4 pb-[18px] max-md:large-text:grid-cols-[40px_minmax(0,1fr)] md:max-lg:large-text:grid-cols-[40px_56px_minmax(0,1fr)_108px] lg:grid-cols-[62px_56px_minmax(0,1fr)_272px_108px] lg:pt-[22px] lg:pb-6"
        >
          <label className="contents *:cursor-pointer">
            <KeptBox
              part="zine-002"
              name={`line-${start + index}`}
              className="size-7 rounded-full border-2 border-current checked:bg-[#ef6752]"
            />
            <span
              aria-hidden="true"
              className="text-[18px] leading-7 font-bold"
            >
              {start + index}
            </span>
            <span className="text-[18px] leading-[24.3px] font-semibold max-lg:col-span-2 md:max-lg:max-w-[34em] max-md:large-text:col-span-full max-md:large-text:mt-2 lg:pr-9 lg:text-[21px] lg:leading-[28.35px]">
              {line}
            </span>
          </label>
          {["Name", "Date"].map((field) => (
            <p
              key={field}
              className="flex flex-col text-[14px] leading-none font-medium first-of-type:pr-4 max-lg:mt-2 max-lg:first-of-type:col-start-3 max-md:large-text:col-span-full max-md:large-text:first-of-type:col-span-full"
            >
              {field} <Blank className="mt-0.5 min-h-8 w-full" />
            </p>
          ))}
        </li>
      ))}
    </ol>
  );
}

export default function WhoHoldsTheKeys() {
  return (
    <ZinePage
      number="002"
      className={`${sortsMillGoudy.variable} ${hostGrotesk.variable} font-[family-name:var(--font-host-grotesk)] text-[18px] leading-[26.6px] text-[#3f4544] max-lg:text-pretty lg:text-[20px] lg:leading-[29.6px] large-text:wrap-break-word large-text:[--spacing:4px]`}
    >
      {/* The words stand on the drawing, so they grow with it. */}
      <div className="relative [--u:calc(100cqw/390)] max-[375px]:[--u:calc(100cqw/320)] md:[--u:calc(100cqw/768)] lg:[--u:calc(100cqw/1280)]">
        <ZineArt
          name="002-cover"
          alt="The back of a sealed envelope. Its security tint is made of the letters of the title. One orange seal holds the flap shut and the title shows through the window."
          size={[1280, 860]}
          phone={[390, 800]}
          tablet={[768, 800]}
          small={[320, 800]}
          first
        />
        <h1
          className={`absolute top-[calc(206*var(--u))] left-[calc(40*var(--u))] text-[length:calc(66.5*var(--u))] max-[375px]:text-[length:calc(52*var(--u))] md:text-[length:calc(148.7*var(--u))] leading-[0.88] tracking-[-0.045em] lg:top-[calc(248*var(--u))] lg:left-[calc(104*var(--u))] lg:text-[length:calc(147.8*var(--u))] large-text:text-[length:calc(45*var(--u))] max-[375px]:large-text:text-[length:calc(40*var(--u))] md:large-text:text-[length:calc(74*var(--u))] ${GOUDY}`}
        >
          Who Holds <br />
          the <em>Keys</em>
        </h1>
        <div className="absolute top-[calc(448.5*var(--u))] left-[calc(42*var(--u))] w-[calc(290*var(--u))] font-medium max-[375px]:top-[calc(422.7*var(--u))] max-[375px]:w-[calc(222*var(--u))] md:top-[calc(474.3*var(--u))] md:w-[calc(640*var(--u))] lg:top-[calc(522*var(--u))] lg:left-[calc(110*var(--u))] lg:w-[calc(430*var(--u))] large-text:static large-text:mx-5 large-text:mt-8 large-text:w-auto md:large-text:mx-8 lg:large-text:mx-10 lg2:large-text:mx-16">
          <p className="text-[length:calc(19*var(--u))] leading-[1.36] lg:text-[length:calc(23*var(--u))]">
            Your group has an unwritten security policy. It says whoever set up
            the account owns it.
          </p>
          <p className="mt-[1.1em] text-[length:calc(15*var(--u))] leading-[1.45]">
            By prefigure.coop
            <br />
            CommunityRule Anthology 002
          </p>
        </div>
      </div>

      <ZineGrid className={SECTION}>
        <h2
          className={`lg:col-span-6 [--k:60.7] lg:[--k:91.9] ${H2} leading-[0.96]`}
        >
          Who can open <br />
          your group’s <br />
          spreadsheet <br />
          right now?
        </h2>
        <div className={BESIDE}>
          <p>
            Most groups cannot say. The answer is whoever set the sheet up,
            everyone they shared it with, the company that hosts it and anyone
            who sends that company a subpoena or warrant.
          </p>
          <p>
            Before anyone picks software the group decides who holds each
            account, who can pass it on and which records to keep or throw away.
            Those decisions set who controls the group, so members make them at
            a meeting and write them down.
          </p>
          <p>
            This zine covers accounts, records and phones. It leaves out keeping
            people safe at events. Most groups run on a Google account, a group
            chat, phones from a carrier and a payment app. Keep them for now.{" "}
            <ZineLink number="008">008 Could We Leave Tomorrow?</ZineLink> is
            about whether to leave them.
          </p>
          <p>
            If your group is a target of surveillance, treat these pages as a
            start and call the groups under{" "}
            <a href="#call" className={LINK}>
              Call
            </a>
            .
          </p>
        </div>
        <ZineArt
          name="002-open-envelope"
          alt="An open envelope, seen from the back, with a blank spreadsheet halfway out and its orange seal broken in two."
          size={[1152, 768.9]}
          phone={[350, 346.5]}
          tablet={[704, 611.5]}
          small={[280, 294.1]}
          className="lg:col-span-full"
        />
      </ZineGrid>

      <ZineGrid className={SECTION}>
        <h2 className={`lg:col-span-6 [--k:71.2] lg:[--k:107.8] ${H2}`}>
          The records <br />
          are the target
        </h2>
        <div className={BESIDE}>
          <p>
            On 31 May 2023 police raided a house in Atlanta and arrested three
            organizers of the Atlanta Solidarity Fund, which pays bail for
            people arrested at protests. The charges were charity fraud and
            money laundering. The racketeering indictment that followed cited
            the fund’s own payments as evidence.
          </p>
          <p>
            Prosecutors dropped the money laundering counts in September 2024,
            and a judge dismissed the racketeering charges on 30 December 2025.
            Georgia’s attorney general appealed, and in February 2026 the
            Georgia Court of Appeals agreed to hear the case. In April 2026 the
            three asked a court to throw out the charity fraud charge too. When
            we checked in December 2026 we had found no ruling on either.
          </p>
          <p>
            Your group keeps records too. Many groups keep theirs on group chats
            and shared spreadsheets. Some of those sheets hold neighbors’ names,
            addresses and needs, and anyone with the link can open them.
          </p>
          <p>
            Each sheet and chat has one owner, the person who made it, and that
            owner can lock everyone else out. Nathan Schneider calls this
            implicit feudalism. Group apps usually let the admin remove any
            member and give ordinary members no way to remove the admin.
          </p>
        </div>
      </ZineGrid>
      <Figure number={1} caption="One admin over many subjects.">
        <ZineArt
          name="002-one-admin"
          alt="Rows of small sealed envelopes, each with its own printed pattern. One huge orange seal covers most of them."
          size={[1152, 633.9]}
          phone={[350, 468.2]}
          tablet={[704, 907.2]}
          small={[280, 381.4]}
        />
      </Figure>

      <ZineGrid className={SECTION}>
        <h2 className={`lg:col-span-full [--k:59.5] lg:[--k:132] ${H2}`}>
          What you hold <br />
          and who <br className="lg:hidden" />
          wants it
        </h2>
        <div className={LEFT}>
          <p>
            Give most of one meeting to what the group holds and who might want
            it. Security people call this threat modeling. Do it in a calm week,
            before a raid or a breach forces one person to decide for everyone.
          </p>
          <p>
            Most trouble is ordinary. A member burns out and leaves with the
            passwords, a scam works or a volunteer is harassed after a post. If
            your group moves money for bail, abortion, trans care or immigrant
            defense, or runs a rent strike, plan for the subpoena and the raid
            too.
          </p>
          <p>
            Bring as many members as you can, including everyone who holds an
            account, and put the answers on a wall, one to a sticky note.
          </p>
        </div>
        <div className={RIGHT}>
          <p>
            <strong>What you hold.</strong> Names, phone numbers, addresses,
            needs, stories, money, messages, photos, paper and the door code.
          </p>
          <p>
            <strong>Who might want it.</strong> A scammer might. So might an
            angry former member, a member who passes things to a landlord or an
            employer, a landlord fighting a rent strike or a prosecutor.
          </p>
          <p>
            <strong>What it would cost if they got it.</strong> Count the cost
            to neighbors first. A landlord with the tenant list knows whose
            lease not to renew.
          </p>
          <p>
            <strong>What you will keep doing.</strong> List only the habits
            people will keep up for a year.
          </p>
          <p>
            Date the answers, keep them as the first page of your security
            policy and go over them again in a year.
          </p>
        </div>
      </ZineGrid>
      <Figure
        number={2}
        caption="Sort the notes under these questions, then write the answers down."
      >
        <ZineArt
          name="002-four-questions"
          alt="Four numbered questions, each in its own envelope window with lines to write on, and two dates."
          size={[1152, 864.7]}
          phone={[350, 1183]}
          tablet={[704, 1078.3]}
          small={[280, 1212.7]}
        />
        <ol className="sr-only large-text:not-sr-only large-text:mt-4! large-text:list-inside large-text:list-decimal">
          {QUESTIONS.map((question) => (
            <li key={question}>{question}</li>
          ))}
        </ol>
      </Figure>

      <ZineGrid className={SECTION}>
        <h2
          id="keep-less"
          className={`lg:col-span-6 [--k:105] lg:[--k:132] ${H2}`}
        >
          Keep <em>less</em>
        </h2>
        <div className={BESIDE}>
          <p>
            A request form often asks for too much. To meet the request the
            group needs only a first name, a way to reach the person and what
            they need. Every other field adds risk for the neighbor. Cut those
            fields. If the group truly needs one of them, make it optional and
            say on the form that the neighbor can leave it blank.
          </p>
          <p>
            Ask neighbors what they want kept and for how long. Print the
            deletion date on the form, then put it on the group’s calendar
            beside the name of the member who will do the deleting.
          </p>
          <p>
            If the group follows up over time, number each request and keep one
            short sheet that matches numbers to names, shared with as few
            members as the work allows.
          </p>
          <p>
            Requests that come in by Instagram message or on a hotline are
            records too, so copy each one onto the request list and delete the
            message from your inbox. Share the list with named members only,
            never by link.
          </p>
        </div>
      </ZineGrid>
      <Figure
        number={3}
        caption="The form cut to three fields and a deletion date."
        className="lg:col-span-10 lg:col-start-3"
      >
        <ZineArt
          name="002-request-form"
          alt="A request form. First name, a way to reach you, what you need and the deletion date are open. Six other fields are covered by the printed tint."
          size={[958, 832]}
          phone={[352, 634]}
          tablet={[704, 634]}
          small={[280, 634]}
        />
      </Figure>

      <ZineGrid className={SECTION}>
        <h2 className={`lg:col-span-6 [--k:101.9] lg:[--k:132] ${H2}`}>
          Co-ops <br />
          <em>keep more</em>
        </h2>
        <div className={BESIDE}>
          <p>
            A co-op has the opposite problem. It has to keep payroll, tax
            records, member ledgers and minutes for years, along with the I-9
            forms that show each worker may work in the US. In some states
            members have a legal right to see the member list.
          </p>
          <p>
            Write a one-page policy that says what the co-op keeps, for how
            long, where and who can see it. Copies of IDs, I-9 forms and the
            member list go in a locked drawer or an encrypted file and never on
            the shared drive.
          </p>
          <p>
            Paper is a record too. Shred attendance sheets and old forms on the
            dates the policy sets, and never let a box of them spend the night
            in a car. The shared laptop at work holds records as well, so give
            each person their own login, save no passwords in the browser and
            turn on disk encryption.
          </p>
          <p>
            Keep one encrypted backup off site. Laptops die, and if yours holds
            the only copy you lose everything on it.
          </p>
        </div>
        <ZineArt
          name="002-envelope-stack"
          alt="A thick stack of envelopes seen from the side, strapped together and sealed."
          size={[1152, 562]}
          phone={[350, 291]}
          tablet={[704, 291]}
          small={[280, 291]}
          className="lg:col-span-full"
        />
      </ZineGrid>

      <ZineGrid className={SECTION}>
        <h2
          id="nobody-holds-the-keys-alone"
          className={`lg:col-span-full [--k:63.8] lg:[--k:106.3] ${H2}`}
        >
          Nobody holds <br className="lg:hidden" />
          the keys <em>alone</em>
        </h2>
        <div className={LEFT}>
          <p>
            In many groups one person could lock everyone else out. They set up
            the email in 2020, their phone gets the codes and their name is on
            the bank account. Give every account a second holder.
          </p>
          <p>
            <strong>A shared password manager.</strong> In November 2026 the
            Bitwarden team plan cost about four dollars a person a month. Only
            account holders join it. Every group login lives in its vault under
            a long random password nobody memorizes. Turn on two-factor
            authentication, a code on top of the password, and keep each login’s
            recovery codes beside it. Members name two vault admins and can
            replace either one.
          </p>
          <p>
            <strong>The bank.</strong> To the bank and the tax office, an
            account in one member’s name belongs to that member. Get the group
            its own tax ID and account, or find a fiscal sponsor as{" "}
            <ZineLink number="003">
              003 Integrating New Members Without Dilution
            </ZineLink>{" "}
            explains. Ask an accountant what the group must file each year, with
            or without a tax ID. Banks usually forbid shared logins, so each
            signer gets their own.
          </p>
        </div>
        <div className={RIGHT}>
          <p>
            Any payment over an amount your Rule sets needs a second member to
            approve it before it goes out, and a different member checks the
            statement each month. To remove a signer, banks usually want a
            resolution, a written decision of the group signed by whoever the
            account papers name. Keep a blank one with the access map.
          </p>
          <p>
            <strong>The access map.</strong> It shows which role can open each
            account, and the group checks it at a meeting every six months.
            Write down now how the group gets in if an account holder dies or
            disappears.
          </p>
          <p>
            <strong>People who come and go.</strong> Someone who joins gets
            their own logins, and if they will hold an account their role goes
            on the map. Someone who leaves gets a thank-you. Within the week the
            group changes every password that person knew and removes their
            access, even if they started the group. After a dispute, do it the
            same day. If they will not hand an account over, take the group’s
            signed resolution to the bank or the company and ask it to move the
            account. Tech companies often refuse. If one does, call a lawyer.
          </p>
        </div>
      </ZineGrid>
      <Figure
        number={4}
        caption="The access map. Roles only, so a lost copy names nobody."
      >
        <ZineArt
          name="002-access-map"
          alt="A table of six accounts. Every row is an envelope with an orange seal at each end, one for the first holder and one for the second."
          size={[1232, 474.2]}
          phone={[350, 1207.3]}
          tablet={[704, 1207.3]}
          small={[280, 1269.1]}
          className="lg:-mx-10 lg:w-[calc(100%+80px)]"
        />
        <ul className="sr-only large-text:not-sr-only large-text:mt-4!">
          {ACCOUNTS.map((account) => (
            <li key={account}>{account}</li>
          ))}
        </ul>
      </Figure>

      <ZineGrid className={SECTION}>
        <h2 className={`lg:col-span-full [--k:87.9] lg:[--k:132] ${H2}`}>
          Glass box, <br className="lg:hidden" />
          <em>locked box</em>
        </h2>
        <div className={LEFT}>
          <p>
            Everything you store with Google, Microsoft, Meta or Square sits in
            a glass box the company can see into. When the company gets a
            subpoena or warrant, it hands over what the law requires. It may be
            barred from telling you. Google got more than eighty thousand
            requests for user data from governments in the US in the first half
            of 2024.
          </p>
        </div>
        <div className={RIGHT}>
          <p>
            End-to-end encryption is the locked box. The company cannot read
            what is inside, though it may still record who you talked to and
            when. Signal does this for messages, CryptPad for documents and
            forms and Proton for files and for mail between Proton accounts.
            None of them runs payroll, so a co-op’s payroll stays in a glass
            box.
          </p>
        </div>
      </ZineGrid>
      <Figure
        number={5}
        caption="A glass box the company can see into and a locked box that opens only with your key."
      >
        <ZineArt
          name="002-two-boxes"
          alt="Two envelopes. The one marked glass box has a wide window, and names, phone numbers, addresses, needs, stories and the door code can be read through it. The one marked locked box is covered in tint and sealed."
          size={[1152, 647]}
          phone={[350, 742.9]}
          tablet={[704, 777.5]}
          small={[280, 752.4]}
        />
        <p className="sr-only">Who holds the key?</p>
      </Figure>
      <ZineGrid className="mt-12 lg:mt-20">
        <p className={`lg:col-span-8 ${NARROW}`}>
          In the glass boxes you depend on, turn on two-factor authentication
          and activity logs, and give each member only the access their job
          needs. Keep the locked box for what would hurt someone if it got out,
          which for most groups means the request list, the member files and any
          report of harm. Keep note-taking bots out of video calls. Each one
          saves a transcript in another glass box.
        </p>
      </ZineGrid>

      <ZineGrid className={SECTION}>
        <h2 className={`lg:col-span-6 [--k:59.2] lg:[--k:129.5] ${H2}`}>
          The group <br className="max-lg:hidden" />
          chat
        </h2>
        <div className={BESIDE}>
          <p>
            Use Signal for anything you would not want read aloud at a city
            council meeting. Signal publishes the subpoenas it gets. Its answers
            to those subpoenas give little more than the date an account was
            made and the date it last connected.
          </p>
          <p>
            <strong>Usernames.</strong> Signal needs a phone number to sign up,
            but usernames let members find each other without seeing the number.
          </p>
          <p>
            <strong>Admin approval.</strong> Turn it on for the group link, so
            an admin lets each person in. Members choose the admins.
          </p>
          <p>
            <strong>Disappearing messages.</strong> Set them to a week for
            logistics and a day for anything about one person, unless that
            person asks to keep it. See{" "}
            <a href="#when-something-goes-wrong" className={LINK}>
              When something goes wrong
            </a>{" "}
            for when to turn them off.
          </p>
          <p>
            <strong>No records in the chat.</strong> Chat is for talk. Copy
            anything the group must keep to the shared drive or the locked box
            before the messages disappear.
          </p>
          <p>
            Signal cannot help when a phone is unlocked in someone’s hand, a
            member takes screenshots or a photo shows faces and a street sign.
            On WhatsApp the words are encrypted. Meta still keeps a record of
            who talked to whom and when. If your group stays there, turn on
            encrypted backups and keep the roster somewhere else.
          </p>
          <p>
            A big chat with open membership is public whatever the app says, so
            keep sensitive work in a small chat with named members.
          </p>
        </div>
        <ZineArt
          name="002-fading-envelopes"
          alt="Five envelopes whose pattern fades until the last one is blank."
          size={[1152, 219.2]}
          phone={[350, 93.4]}
          tablet={[704, 140.2]}
          small={[280, 84.2]}
          className="lg:col-span-full"
        />
      </ZineGrid>

      <ZineGrid className={SECTION}>
        <h2 className={`lg:col-span-6 [--k:80.5] lg:[--k:122] ${H2}`}>
          Names and <br />
          phones
        </h2>
        <div className={BESIDE}>
          <p>
            Harassment often starts with a name. Give the group its own phone
            number and email and keep volunteers’ legal names and home addresses
            off every public post and flyer. Rotate who speaks for the group.
            Ask before you photograph anyone, or take the picture from behind so
            no faces show.
          </p>
          <p>
            Data brokers are companies that buy and sell personal details such
            as home addresses. Many will delete your address when asked, though
            some refuse and others add it again later, so ask every few months.
          </p>
          <p>
            Keep phones updated. Give every phone a passcode of six digits or
            more, because face and fingerprint unlock can be forced in ways a
            passcode cannot. To switch face and fingerprint unlock off fast on
            an iPhone, hold the side button and a volume button until the power
            screen appears. On Android open the power menu and choose Lockdown.
            Some phones show it only after you turn it on in the lock screen
            settings. On some newer Samsung phones opening the power menu is
            enough. A member who needs face or fingerprint unlock can keep it on
            and learn the shortcut.
          </p>
          <p>
            At a protest leave the phone at home if you can manage without it,
            or switch off face and fingerprint unlock before you arrive.
          </p>
        </div>
        <ZineArt
          name="002-covered-address"
          alt="The front of an envelope. The name and address are covered by the printed tint."
          size={[1152, 498.7]}
          phone={[350, 226]}
          tablet={[704, 403]}
          small={[280, 191]}
          className="lg:col-span-full"
        />
      </ZineGrid>

      <ZineGrid className={SECTION}>
        <h2 className={`lg:col-span-full [--k:61] lg:[--k:132] ${H2}`}>
          The text that <br />
          asks for money
        </h2>
        <div className={LEFT}>
          <p>
            A scam often arrives as an urgent text that claims to come from a
            member with a role and gives a reason not to call back. Call anyway.
          </p>
        </div>
        <div className={RIGHT}>
          <p>
            Check any request for money or passwords through another channel. Do
            not reply. Never log in from a link. A password manager will not
            fill your password into a fake site, which is one more reason to
            keep every login in the group’s password manager.
          </p>
        </div>
      </ZineGrid>
      <Figure
        number={6}
        caption="A made-up text. Orange marks the borrowed name, the hurry and the reason not to call."
      >
        <ZineArt
          name="002-text-message"
          alt="A text message in an envelope window. The borrowed name, the hurry and the reason not to call are marked in orange. The two halves of the pattern around it do not match."
          size={[1152, 577]}
          phone={[350, 416]}
          tablet={[704, 287.9]}
          small={[280, 541.3]}
        />
        <p className="sr-only large-text:not-sr-only large-text:mt-4!">
          the treasurer: hi it’s the treasurer. need four $100 gift cards for
          tonight. can’t talk, in a meeting. send me the codes asap
        </p>
      </Figure>
      <ZineGrid className="mt-16 lg:mt-[110px]">
        <p
          className={`text-[27px] leading-[1.18] lg:col-span-full lg:text-[length:calc(50*var(--px))] lg:leading-[1.14] ${GOUDY}`}
        >
          Call the number you already have. <br />
          Leave the one in the text alone.
        </p>
        <p
          className={`mt-11 text-right text-[33px] leading-[1.1] lg:col-span-full lg:mt-[70px] lg:text-[length:calc(72*var(--px))] ${GOUDY}`}
        >
          <em>What</em> gift cards?
        </p>
        <ZineArt
          name="002-the-call"
          alt="Two matching envelopes joined by a line, one marked you and one marked the real treasurer."
          size={[1152, 188]}
          phone={[350, 106]}
          tablet={[704, 105.3]}
          small={[280, 105.3]}
          className="lg:col-span-full"
        />
      </ZineGrid>

      <ZineArt
        name="002-torn-envelope"
        alt="An envelope torn open across the top, its seal in two pieces."
        size={[1280, 296]}
        phone={[390, 175]}
        tablet={[768, 175]}
        small={[320, 175]}
        className="mt-[60px] md:mt-[77px] lg:mt-[108px]"
      />
      <div className="flow-root bg-[#3f4544] pb-18 text-[#efddb5] md:pb-22 lg:pb-32">
        <ZineGrid className="relative lg:-mt-[5.22cqw]">
          <h2
            id="when-something-goes-wrong"
            className={`lg:col-span-full [--k:51.2] lg:[--k:132] ${H2}`}
          >
            When something <br />
            goes wrong
          </h2>
          <p className="mt-[34px] text-[18px] leading-[1.3] font-semibold lg:col-span-full lg:mt-[18px] lg:text-[22px]">
            Do these in order.
          </p>
          <ol className="mt-[26px] flex flex-col gap-6 lg:col-span-full lg:mt-11 lg:gap-10">
            {STEPS.map((step, index) => (
              <li key={step} className="flex">
                <span
                  aria-hidden="true"
                  className="w-[38px] shrink-0 text-[22px] leading-[1.3] font-bold tracking-[-0.02em] lg:w-24 lg:text-[32px] lg:leading-[1.6]"
                >
                  {index + 1}
                </span>
                <p
                  className={`text-[29px] leading-[1.08] tracking-[-0.015em] max-lg:large-text:text-[length:min(29px,6.9cqw)] lg:text-[length:calc(54*var(--px))] ${GOUDY}`}
                >
                  {step}
                </p>
              </li>
            ))}
          </ol>
          <div className={`mt-6 lg:col-span-6 lg:mt-[79px] ${NARROW} ${TEXT}`}>
            <p>
              When a member reports a bad link they clicked, thank them and
              change the password together within the hour.
            </p>
            <p>
              Write down now who the group will call, a lawyer first and then
              the Access Now Digital Security Helpline.
            </p>
            <p>
              A letter asking for records may not be an order, but show it to a
              lawyer before you answer. A subpoena orders whoever holds the
              records to hand them over. Call the lawyer the day it comes,
              because the time to object can be two weeks or less.
            </p>
            <p>
              A search warrant from a court lets police search and seize. Ask to
              see it, but do not stand in the way. Say you do not consent to
              anything beyond it, then call the lawyer.
            </p>
          </div>
          <div
            className={`mt-[14.4px] lg:col-span-6 lg:mt-[79px] ${NARROW} ${TEXT}`}
          >
            <p>
              ICE also writes warrants and subpoenas that no judge signed. Those
              alone do not make you open your home or hand over records that
              day, but they still need a lawyer’s answer. ICE has claimed it can
              force its way in with some of them and courts have not settled it.
              If agents come in anyway, step back, say you do not consent and
              never lie.
            </p>
            <p>
              Once legal paper arrives, or a lawsuit, an arrest, an immigration
              case or an investigation looks likely, turn off disappearing
              messages and stop every scheduled deletion until the lawyer says
              otherwise. Do not delete the app. Do not hide or move records.
              Destroying or hiding them to keep them from a case can be a crime
              even before any paper comes, and even if the case is about someone
              else.
            </p>
          </div>
        </ZineGrid>
      </div>

      <ZineGrid className={SECTION}>
        <section className="lg:col-span-full">
          <h3
            className={`text-[40px] leading-none tracking-[-0.03em] lg:text-[length:calc(76*var(--px))] ${GOUDY}`}
          >
            This month
          </h3>
          <Checklist start={1} lines={THIS_MONTH} />
          <h3
            className={`mt-10 text-[40px] leading-none tracking-[-0.03em] lg:mt-18 lg:text-[length:calc(76*var(--px))] ${GOUDY}`}
          >
            Over the next few months
          </h3>
          <Checklist start={4} lines={NEXT_MONTHS} />
          <Caption number={7}>Tick them off. Date them.</Caption>
          <p className="mt-[18px] max-w-[700px] md:max-lg:max-w-[34em]">
            Bring this page to the next meeting. Start with line 1. Anyone can
            take a line at the meeting or later in the group chat. The note
            taker writes that person’s name and the date beside the line.
          </p>
        </section>
      </ZineGrid>

      <ZineGrid
        className={`mb-23 text-[17px] leading-[25.5px] max-lg:text-wrap md:mb-[110px] lg:mb-[147px] ${SECTION}`}
      >
        <div className={`flex flex-col gap-[22px] lg:col-span-7 ${NARROW}`}>
          <div>
            <h3 className={HEAD}>Read.</h3>
            <p>Nathan Schneider, Governable Spaces. 2024.</p>
          </div>
          <div>
            <h3 id="call" className={HEAD}>
              Call.
            </h3>
            <ul>
              <li>
                Access Now Digital Security Helpline,{" "}
                <a href="https://www.accessnow.org/help" className={LINK}>
                  accessnow.org/help
                </a>
              </li>
              <li>
                Electronic Frontier Foundation, guides to Surveillance
                Self-Defense,{" "}
                <a href="https://ssd.eff.org" className={LINK}>
                  ssd.eff.org
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h3 className={HEAD}>Sources.</h3>
            <ul className={HANGING}>
              <li>
                Fox 5 Atlanta, Atlanta Solidarity Fund racketeering charges
                dismissed, 30&nbsp;December 2025.
              </li>
              <li>
                Law.com, Atlanta Solidarity Fund money laundering counts
                dropped, 17&nbsp;September 2024.
              </li>
              <li>Fulton County racketeering indictment, 29 August 2023.</li>
              <li>
                Court of Appeals of Georgia, order granting the state’s
                application to appeal, 11 February 2026.
              </li>
              <li>
                Google Transparency Report, requests for user information,
                United States,{" "}
                <span className="max-lg:whitespace-nowrap large-text:whitespace-normal">
                  January to June 2024.
                </span>
              </li>
              <li>
                Signal, government requests and responses,{" "}
                <a href="https://signal.org/bigbrother" className={LINK}>
                  signal.org/bigbrother
                </a>
                .
              </li>
              <li>Bitwarden, team plan price, November 2026.</li>
              <li>
                Laws, prices and settings checked in December 2026. This is not
                legal advice.
              </li>
            </ul>
          </div>
        </div>
        <div
          className={`mt-[22px] flex flex-col gap-[22px] lg:col-span-5 lg:col-start-8 lg:mt-0 ${NARROW}`}
        >
          <div>
            <AlsoInAnthology number="002" headingClassName={HEAD} />
          </div>
          <p>
            Write your Rule at{" "}
            <a href="https://communityrule.info" className={LINK}>
              communityrule.info
            </a>
            .
          </p>
          <div>
            <h3 className={HEAD}>Colophon.</h3>
            <p>CommunityRule Anthology 002</p>
            <p>Who Holds the Keys</p>
            <p>By prefigure.coop. 2027</p>
            <p>Set in Sorts Mill Goudy and Host Grotesk.</p>
            <p>
              Free for anyone to copy, retype and translate. Licensed under CC
              BY-SA 4.0.
            </p>
          </div>
        </div>
      </ZineGrid>
    </ZinePage>
  );
}
