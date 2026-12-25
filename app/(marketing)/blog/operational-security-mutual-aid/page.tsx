import AlsoInAnthology from "../_components/AlsoInAnthology";
import { Blank, WriteInLines, WriteInTable } from "../_components/WriteIn";
import ZineArt from "../_components/ZineArt";
import ZineLink from "../_components/ZineLink";
import ZinePage, { zineMetadata } from "../_components/ZinePage";
import "../blog.css";

export const metadata = zineMetadata("002");

export default function WhoHoldsTheKeys() {
  return (
    <ZinePage number="002">
      <div className="post-body page-container page-measure text-medium-paragraph md:text-large-paragraph">
        <ZineArt
          name="sealed-envelope"
          alt="The back of a sealed envelope. Its security tint is made of the letters of the title. One orange seal holds the flap shut and the title shows through the window."
        />
        <h1>
          Who Holds the <em>Keys</em>
        </h1>
        <p>
          Your group has an unwritten security policy. It says whoever set up
          the account owns it.
        </p>
        <p className="text-small-paragraph">
          By prefigure.coop
          <br />
          CommunityRule Anthology 002
        </p>
        <h2>Who can open your group’s spreadsheet right now?</h2>
        <ZineArt
          name="open-envelope"
          alt="An open envelope, seen from the back, with a blank spreadsheet halfway out and its orange seal broken in two."
        />
        <p>
          Most groups cannot say. The answer is whoever set the sheet up,
          everyone they shared it with, the company that hosts it and anyone who
          sends that company a subpoena or warrant.
        </p>
        <p>
          Before anyone picks software the group decides who holds each account,
          who can pass it on and which records to keep or throw away. Those
          decisions set who controls the group, so members make them at a
          meeting and write them down.
        </p>
        <p>
          This zine covers accounts, records and phones. It leaves out keeping
          people safe at events. Most groups run on a Google account, a group
          chat, phones from a carrier and a payment app. Keep them for now.
          Whether to leave them is the question of{" "}
          <ZineLink number="008">008 Could We Leave Tomorrow?</ZineLink>
        </p>
        <p>
          If your group is a target of surveillance, treat these pages as a
          start and call the groups on page 20.
        </p>
        <h2>The records are the target</h2>
        <p>
          On 31 May 2023 police raided a house in Atlanta and arrested three
          organizers of the Atlanta Solidarity Fund, which pays bail for people
          arrested at protests. The charges were charity fraud and money
          laundering. The racketeering indictment that followed cited the fund’s
          own payments as evidence.
        </p>
        <p>
          Prosecutors dropped the money laundering counts in September 2024, and
          a judge dismissed the racketeering charges on 30 December 2025.
          Georgia’s attorney general appealed, and in February 2026 the Georgia
          Court of Appeals agreed to hear the case.
        </p>
        <p>
          Your group keeps records too. Many groups keep theirs on group chats
          and shared spreadsheets. Some of those sheets hold neighbors’ names,
          addresses and needs, and anyone with the link can open them.
        </p>
        <p>
          Each sheet and chat has one owner, the person who made it, and that
          owner can lock everyone else out. Nathan Schneider calls this implicit
          feudalism. Group apps usually let the admin remove any member and give
          ordinary members no way to remove the admin.
        </p>
        <ZineArt
          name="one-admin"
          alt="Rows of small sealed envelopes, each with its own printed pattern. One huge orange seal covers most of them."
        >
          fig. 1. One admin over many subjects.
        </ZineArt>
        <h2>What you hold and who wants it</h2>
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
        <p>
          <strong>What you hold.</strong> Names, phone numbers, addresses,
          needs, stories, money, messages, photos, paper and the door code.
        </p>
        <p>
          <strong>Who might want it.</strong> A scammer might. So might an angry
          former member, a member who passes things to a landlord or an
          employer, a landlord fighting a rent strike or a prosecutor.
        </p>
        <p>
          <strong>What it would cost if they got it.</strong> Count the cost to
          neighbors first. A landlord with the tenant list knows whose lease not
          to renew.
        </p>
        <p>
          <strong>What you will keep doing.</strong> List only the habits people
          will keep up for a year.
        </p>
        <p>
          Date the answers, keep them as the first page of your security policy
          and go over them again in a year.
        </p>
        <ol>
          <li>
            What do we hold?
            <WriteInLines count={2} />
          </li>
          <li>
            Who might want it?
            <WriteInLines count={2} />
          </li>
          <li>
            What would it cost if they got it? The neighbors first and then the
            group.
            <WriteInLines count={2} />
          </li>
          <li>
            What will we keep doing?
            <WriteInLines count={2} />
          </li>
        </ol>
        <p>
          Dated <Blank kind="date" />
        </p>
        <p>
          Again in a year <Blank kind="date" />
        </p>
        <p className="text-small-paragraph">
          fig. 2. Sort the notes under these questions, then write the answers
          down.
        </p>
        <h2>
          Keep <em>less</em>
        </h2>
        <p>
          A request form often asks for too much. To meet the request the group
          needs only a first name, a way to reach the person and what they need.
          Every other field adds risk for the neighbor. Cut those fields. If the
          group truly needs one of them, make it optional and say on the form
          that the neighbor can leave it blank.
        </p>
        <p>
          Ask neighbors what they want kept and for how long. Print the deletion
          date on the form, then put it on the group’s calendar beside the name
          of the member who will do the deleting.
        </p>
        <p>
          If the group follows up over time, number each request and keep one
          short sheet that matches numbers to names, shared with as few members
          as the work allows.
        </p>
        <p>
          Requests that come in by Instagram message or on a hotline are records
          too, so copy each one onto the request list and delete the message
          from your inbox. Share the list with named members only, never by
          link.
        </p>
        <ZineArt
          name="request-form"
          alt="A request form. First name, a way to reach you, what you need and the deletion date are open. Six other fields are covered by the printed tint."
        >
          fig. 3. The form cut to three fields and a deletion date.
        </ZineArt>
        <h2>
          Co-ops <em>keep more</em>
        </h2>
        <p>
          A co-op has the opposite problem. It has to keep payroll, tax records,
          member ledgers and minutes for years, along with the I-9 forms that
          show each worker may work in the US. In some states members have a
          legal right to see the member list.
        </p>
        <p>
          Write a one-page policy that says what the co-op keeps, for how long,
          where and who can see it. Copies of IDs, I-9 forms and the member list
          go in a locked drawer or an encrypted file and never on the shared
          drive.
        </p>
        <p>
          Paper is a record too. Shred attendance sheets and old forms on the
          dates the policy sets, and never let a box of them spend the night in
          a car. The shared laptop at work holds records as well, so give each
          person their own login, save no passwords in the browser and turn on
          disk encryption.
        </p>
        <p>
          Keep one encrypted backup off site. Laptops die and take the only copy
          with them.
        </p>
        <ZineArt
          name="envelope-stack"
          alt="A thick stack of envelopes seen from the side, strapped together and sealed."
        />
        <h2>
          Nobody holds the keys <em>alone</em>
        </h2>
        <WriteInTable
          columns={[
            "Account",
            "First holder (role)",
            "Second holder (role)",
            "Two-factor",
            "Recovery codes",
            "Last checked",
          ]}
          rows={[
            "Email",
            "Bank",
            "Group chat",
            "Payment app",
            "Shared drive",
            "Domain and website",
          ]}
        />
        <p className="text-small-paragraph">
          fig. 4. The access map. Roles only, so a lost copy names nobody.
        </p>
        <p>
          In many groups one person could lock everyone else out. They set up
          the email in 2020, their phone gets the codes and their name is on the
          bank account. Give every account a second holder.
        </p>
        <p>
          <strong>A shared password manager.</strong> In November 2026 the
          Bitwarden team plan cost about four dollars a person a month. Only
          account holders join it. Every group login lives in its vault under a
          long random password nobody memorizes. Turn on two-factor
          authentication, a code on top of the password, and keep each login’s
          recovery codes beside it. Members name two vault admins and can
          replace either one.
        </p>
        <p>
          <strong>The bank.</strong> To the bank and the tax office, an account
          in one member’s name belongs to that member. Get the group its own tax
          ID and account, or find a fiscal sponsor as{" "}
          <ZineLink number="003">
            003 Integrating New Members Without Dilution
          </ZineLink>{" "}
          explains. Ask an accountant what the group must file each year, with
          or without a tax ID. Banks usually forbid shared logins, so each
          signer gets their own.
        </p>
        <p>
          Any payment over an amount your Rule sets needs a second member to
          approve it before it goes out, and a different member checks the
          statement each month. To remove a signer, banks usually want a
          resolution, a written decision of the group signed by whoever the
          account papers name. Keep a blank one with the access map.
        </p>
        <p>
          <strong>The access map.</strong> It shows which role can open each
          account, and the group checks it at a meeting every six months. Write
          down now how the group gets in if an account holder dies or
          disappears.
        </p>
        <p>
          <strong>People who come and go.</strong> Someone who joins gets their
          own logins, and if they will hold an account their role goes on the
          map. Someone who leaves gets a thank-you. Within the week the group
          changes every password that person knew and removes their access, even
          if they started the group. After a dispute, do it the same day. If
          they will not hand an account over, take the group’s signed resolution
          to the bank or the company and ask it to move the account. Tech
          companies often refuse. If one does, call a lawyer.
        </p>
        <h2>
          Glass box, <em>locked box</em>
        </h2>
        <p>
          Everything you store with Google, Microsoft, Meta or Square sits in a
          glass box the company can see into. When the company gets a subpoena
          or warrant, it hands over what the law requires. It may be barred from
          telling you. Google got more than eighty thousand requests for user
          data from governments in the US in the first half of 2024.
        </p>
        <p>
          End-to-end encryption is the locked box. The company cannot read what
          is inside, though it may still record who you talked to and when.
          Signal does this for messages, CryptPad for documents and forms and
          Proton for files and for mail between Proton accounts. None of them
          runs payroll, so a co-op’s payroll stays in a glass box.
        </p>
        <p>
          In the glass boxes you depend on, turn on two-factor authentication
          and activity logs, and give each member only the access their job
          needs. Keep the locked box for what would hurt someone if it got out,
          which for most groups means the request list, the member files and any
          report of harm. Keep note-taking bots out of video calls. Each one
          saves a transcript in another glass box.
        </p>
        <ZineArt
          name="two-boxes"
          alt="Two envelopes. The one marked glass box has a wide window, and names, phone numbers, addresses, needs, stories and the door code can be read through it. The one marked locked box is covered in tint and sealed."
        >
          fig. 5. A glass box the company can see into and a locked box that
          opens only with your key.
        </ZineArt>
        <h2>The group chat</h2>
        <p>
          Use Signal for anything you would not want read aloud at a city
          council meeting. Signal publishes the subpoenas it gets. Its answers
          to those subpoenas give little more than the date an account was made
          and the date it last connected.
        </p>
        <p>
          <strong>Usernames.</strong> Signal needs a phone number to sign up,
          but usernames let members find each other without seeing the number.
        </p>
        <p>
          <strong>Admin approval.</strong> Turn it on for the group link, so an
          admin lets each person in. Members choose the admins.
        </p>
        <p>
          <strong>Disappearing messages.</strong> Set them to a week for
          logistics and a day for anything about one person, unless that person
          asks to keep it. Page 18 says when to turn them off.
        </p>
        <p>
          <strong>No records in the chat.</strong> Chat is for talk. Copy
          anything the group must keep to the shared drive or the locked box
          before the messages disappear.
        </p>
        <p>
          Signal cannot help when a phone is unlocked in someone’s hand, a
          member takes screenshots or a photo shows faces and a street sign. On
          WhatsApp the words are encrypted. Meta still keeps who talked to whom
          and when. If your group stays there, turn on encrypted backups and
          keep the roster somewhere else.
        </p>
        <p>
          A big chat with open membership is public whatever the app says, so
          keep sensitive work in a small chat with named members.
        </p>
        <ZineArt
          name="fading-envelopes"
          alt="Five envelopes whose pattern fades until the last one is blank."
        />
        <h2>Names and phones</h2>
        <p>
          Harassment often starts with a name. Give the group its own phone
          number and email and keep volunteers’ legal names and home addresses
          off every public post and flyer. Rotate who speaks for the group. Ask
          before you photograph anyone, or take the picture from behind so no
          faces show.
        </p>
        <p>
          Data brokers are companies that buy and sell personal details such as
          home addresses. Many will delete your address when asked, though some
          refuse and others add it again later, so ask every few months.
        </p>
        <p>
          Keep phones updated. Give every phone a passcode of six digits or
          more, because face and fingerprint unlock can be forced in ways a
          passcode cannot. To switch face and fingerprint unlock off fast on an
          iPhone, hold the side button and a volume button until the power
          screen appears. On Android open the power menu and choose Lockdown.
          Some phones show it only after you turn it on in the lock screen
          settings. On some newer Samsung phones opening the power menu is
          enough. A member who needs face or fingerprint unlock can keep it on
          and learn the shortcut.
        </p>
        <p>
          At a protest leave the phone at home if you can manage without it, or
          switch off face and fingerprint unlock before you arrive.
        </p>
        <ZineArt
          name="covered-address"
          alt="The front of an envelope. The name and address are covered by the printed tint."
        />
        <h2>The text that asks for money</h2>
        <p>
          A scam often arrives as an urgent text that claims to come from a
          member with a role and gives a reason not to call back. Call anyway.
        </p>
        <p>
          Check any request for money or passwords through another channel. Do
          not reply. Never log in from a link. A password manager will not fill
          your password into a fake site, which is one more reason to keep every
          login in the vault from page 10.
        </p>
        <ZineArt
          name="the-call"
          alt="Two matching envelopes joined by a line, one marked you and one marked the real treasurer."
        />
        <p className="text-large-heading">
          Call the number you already have. Leave the one in the text alone.
        </p>
        <p className="text-large-heading">
          <em>What</em> gift cards?
        </p>
        <blockquote>
          <p>
            hi it’s the treasurer. need four $100 gift cards for tonight. can’t
            talk, in a meeting. send me the codes asap
          </p>
        </blockquote>
        <ZineArt
          name="text-message"
          alt="A text message in an envelope window. The borrowed name, the hurry and the reason not to call are marked in orange. The two halves of the pattern around it do not match."
        >
          fig. 6. A made-up text. Orange marks the borrowed name, the hurry and
          the reason not to call.
        </ZineArt>
        <h2>When something goes wrong</h2>
        <ZineArt
          name="torn-envelope"
          alt="An envelope torn open across the top, its seal in two pieces."
        />
        <p>Do these in order.</p>
        <ol>
          <li>
            Contain it. Change the passwords, log out every open session and
            remove any lost device.
          </li>
          <li>
            Tell the people whose information got out, plainly and soon. Name
            now who does the telling. State breach law may set a deadline, so
            ask a lawyer.
          </li>
          <li>Change the practice that let it happen.</li>
        </ol>
        <p>
          When a member reports a bad link they clicked, thank them and change
          the password together within the hour.
        </p>
        <p>
          Write down now who the group will call, a lawyer first and then the
          Access Now Digital Security Helpline.
        </p>
        <p>
          A letter asking for records is not an order. A subpoena orders you to
          hand records over, but you can wait for a lawyer as long as you do not
          let its date pass. A warrant lets police search and seize, and you
          cannot refuse it or stand in the way. Say you do not consent to
          anything beyond it, then call the lawyer. Once legal paper arrives or
          a lawsuit or investigation looks likely, turn off disappearing
          messages and stop every scheduled deletion until the lawyer says
          otherwise. Deleting records to keep them from a case can be a crime
          even before any paper comes.
        </p>
        <h2>This month</h2>
        <ol start={1}>
          <li>
            A second holder for every account, the bank included. <Blank />{" "}
            <Blank kind="date" />
          </li>
          <li>
            A shared password manager. Every group login in it, two-factor on
            and two vault admins. <Blank /> <Blank kind="date" />
          </li>
          <li>
            The request form cut to the three fields from page 8. <Blank />{" "}
            <Blank kind="date" />
          </li>
        </ol>
        <h2>Over the next few months</h2>
        <ol start={4}>
          <li>
            What you hold, on the wall. One meeting, sticky notes and a date.{" "}
            <Blank /> <Blank kind="date" />
          </li>
          <li>
            The access map filled in with roles and checked every six months.{" "}
            <Blank /> <Blank kind="date" />
          </li>
          <li>
            A one-page keep and delete policy. Shred the paper on the same
            dates. <Blank /> <Blank kind="date" />
          </li>
          <li>
            One encrypted backup somewhere else. <Blank /> <Blank kind="date" />
          </li>
          <li>
            Every sharing, chat and payment setting checked. Link sharing off,
            disappearing messages on and the payment app set to private.{" "}
            <Blank /> <Blank kind="date" />
          </li>
          <li>
            The request list and member files in a locked box. <Blank />{" "}
            <Blank kind="date" />
          </li>
          <li>
            The plan for when something goes wrong. Three steps, a lawyer’s
            number and the helpline. <Blank /> <Blank kind="date" />
          </li>
        </ol>
        <p className="text-small-paragraph">
          fig. 7. Tick them off. Date them.
        </p>
        <p>
          Bring this page to the next meeting. Start with line 1. Anyone can
          take a line at the meeting or later in the group chat. The note taker
          writes that person’s name and the date beside the line.
        </p>
        <h3>Read.</h3>
        <p>Nathan Schneider, Governable Spaces. 2024.</p>
        <h3>Call.</h3>
        <ul>
          <li>Access Now Digital Security Helpline, accessnow.org/help</li>
          <li>
            Electronic Frontier Foundation, guides to Surveillance Self-Defense,
            ssd.eff.org
          </li>
        </ul>
        <h3>Sources.</h3>
        <ul>
          <li>
            Fox 5 Atlanta, Atlanta Solidarity Fund racketeering charges
            dismissed, 30 December 2025.
          </li>
          <li>
            Law.com, Atlanta Solidarity Fund money laundering counts dropped, 17
            September 2024.
          </li>
          <li>Fulton County racketeering indictment, 29 August 2023.</li>
          <li>
            Court of Appeals of Georgia, order granting the state’s application
            to appeal, 11 February 2026.
          </li>
          <li>
            Google Transparency Report, requests for user information, United
            States, January to June 2024.
          </li>
          <li>
            Signal, government requests and responses, signal.org/bigbrother.
          </li>
          <li>Bitwarden, team plan price, November 2026.</li>
          <li>
            Laws, prices and settings checked in December 2026. This is not
            legal advice.
          </li>
        </ul>
        <AlsoInAnthology number="002" />
        <p>Write your Rule at communityrule.info.</p>
        <h3>Colophon.</h3>
        <p className="text-small-paragraph">
          CommunityRule Anthology 002 Who Holds the Keys By prefigure.coop. 2027
          Set in Sorts Mill Goudy and Host Grotesk. Riso in midnight and
          fluorescent orange. Free for anyone to copy, retype and translate.
          Licensed under CC BY-SA 4.0.
        </p>
        <p>
          <strong>This came from.</strong> Name, group and how to reach them.
        </p>
        <WriteInLines count={3} />
      </div>
    </ZinePage>
  );
}
