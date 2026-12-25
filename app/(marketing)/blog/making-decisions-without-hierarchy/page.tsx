import AlsoInAnthology from "../_components/AlsoInAnthology";
import { Blank, WriteInLines, WriteInTable } from "../_components/WriteIn";
import ZineArt from "../_components/ZineArt";
import ZineLink from "../_components/ZineLink";
import ZinePage, { zineMetadata } from "../_components/ZinePage";
import "../blog.css";

export const metadata = zineMetadata("001");

export default function RolesYesBossesNo() {
  return (
    <ZinePage number="001">
      <div className="post-body page-container page-measure text-medium-paragraph md:text-large-paragraph">
        <h1>Roles, Yes. Bosses, No</h1>
        <p>Somebody in your group already decides. Write down who.</p>
        <p className="text-small-paragraph">By prefigure.coop</p>
        <p className="text-small-paragraph">CommunityRule Anthology 001</p>
        <ZineArt
          name="staff-of-four"
          alt="On yellow, five staff lines run across the page. Four large notes climb them, a black triangle, a white oval, a blue square and a green diamond."
        />
        <h2>Who decides</h2>
        <ZineArt
          name="one-note"
          alt="One huge black note stands alone on an empty staff with no name beside it."
        />
        <p className="text-large-heading">
          Somebody decides when the food distribution starts. Somebody decides
          whether the new member who keeps missing shifts gets another chance.
          If nobody can say who that somebody is, nobody can question the choice
          or change it.
        </p>
        <p>
          Jo Freeman saw this happen. Many women’s liberation groups of her day
          said they had no leaders, and a few friends ended up deciding anyway,
          though nobody had elected them or could remove them. Her essay The
          Tyranny of Structurelessness is why we ask you to put your roles on
          paper.{" "}
          <ZineLink number="007">007 How Chaos Concentrates Control</ZineLink>{" "}
          walks through her argument.
        </p>
        <ZineArt
          name="roles-answer"
          alt="Three roles sit high on a staff above a row of twelve members, and a slur runs from each role back to a member."
        >
          Roles that answer to the members
        </ZineArt>
        <p>
          Groups have run without bosses for a long time. Quakers have reached
          decisions without a vote since the 1650s. Ella Baker ran the Young
          Negroes’ Cooperative League in the 1930s. In 1960 she brought together
          the student sit-in leaders who founded the Student Nonviolent
          Coordinating Committee and urged them to stay independent of the older
          civil rights groups. A line often credited to her is “Strong people
          don’t need strong leaders.”
        </p>
        <p>
          Hierarchy means a few people decide for the rest. The rest never chose
          them and cannot undo what they decide. A group with no boss can still
          have roles, such as a treasurer who can say no to a purchase and a
          coordinator who makes calls between meetings. Each role answers to the
          members if it has a written mandate saying what it may do, a term, a
          report-back date and a way to recall it.
        </p>
        <p>
          Write your group’s structure on one page. Call that page your Rule.
        </p>
        <h2>Four speeds</h2>
        <p>
          Sort the decision before you pick a method. A group that treats every
          choice like a vote on its founding rules wears out its members,
          starting with those who have the least time. Buying rice does not need
          the whole group. Signing a five-year lease does.
        </p>
        <p>
          Ask how hard the decision is to undo. A rice order can change next
          week, while a lease, a hire, a public statement or a name on the bank
          account is hard to take back. Then ask who it touches. Moving one
          person’s shift needs fewer voices than changing everyone’s pay.
        </p>
        <ZineArt
          name="four-speeds"
          alt="Four note shapes climb a staff, a black triangle for Just do it, a yellow oval for Do it and tell, a blue square for Ask first and a green diamond for Decide together."
        />
        <ul>
          <li>
            <strong>Just do it.</strong> Reversible and mostly yours. Restock
            the shelf or answer the email without asking.
          </li>
          <li>
            <strong>Do it and tell.</strong> Reversible but it touches everyone.
            Rearrange the storage room or move the pickup by half an hour, then
            post the change where everyone sees it before the next shift.
          </li>
          <li>
            <strong>Ask first.</strong> Hard to undo but it falls mostly on you
            or your working group, like spending that group’s budget or
            promising to staff a table at a partner’s event. Post what you
            intend and wait a few days for objections.
          </li>
          <li>
            <strong>Decide together.</strong> Leases, hires, pay, the conditions
            for joining, removing a member and taking the city’s grant. These
            are hard to undo and touch everyone. Any change to the Rule belongs
            here too, and so does splitting a month’s aid money when more people
            ask than the group can cover.
          </li>
        </ul>
        <ZineArt
          name="sort-a-decision"
          alt="A grid of four fields sorts a decision by how hard it is to undo and who it touches. Just do it holds one note, Ask first holds three, Do it and tell holds five and Decide together holds a tall stem crowded with notes."
        />
        <h2>In an emergency anyone acts</h2>
        <ZineArt
          name="emergency"
          alt="A black triangle marks the moment someone acts, then a slur leads to a yellow oval within a day and another to a green diamond at the next meeting."
        />
        <dl>
          <dt>0 H</dt>
          <dd>Act to prevent harm.</dd>
          <dt>24 H</dt>
          <dd>Tell the group within a day.</dd>
          <dt>NEXT MEETING</dt>
          <dd>Review what happened.</dd>
        </dl>
        <p>
          Suppose a pipe bursts over the pantry on a Sunday. The member with the
          key moves the food and calls a plumber without waiting for a meeting.
          Your Rule needs a line for that day. In an emergency anyone can act to
          prevent harm and spend up to a sum the Rule sets, then tell the group
          within a day. The next meeting looks at what they did and writes down
          what to do the next time a pipe bursts or a freezer dies.
        </p>
        <p>
          Ordinary spending needs dollar amounts too. For example, any member
          can spend up to fifty dollars from petty cash without asking, as long
          as they keep the receipt. Up to five hundred dollars takes two other
          members agreeing in the group’s chat thread, and anything over five
          hundred goes to the full meeting. Read the numbers aloud once a year
          and raise them when prices rise.
        </p>
        <h2>Our numbers</h2>
        <p>
          Anyone can spend up to $ <Blank /> from petty cash.
        </p>
        <p>
          Up to $ <Blank /> takes <Blank /> members agreeing in the thread. Over
          $ <Blank /> goes to the full meeting.
        </p>
        <p>
          In an emergency anyone can spend up to $ <Blank /> and must tell the
          group within <Blank /> hours.
        </p>
        <p>
          Agreed <Blank />
        </p>
        <h2>Ways to decide together</h2>
        <p>Most groups mix these. Write down which one you use for what.</p>
        <ZineArt
          name="consensus"
          alt="Green diamonds start far apart on the staff and draw closer in each repeat until four share one line and one rests to stand aside."
        />
        <p>
          <strong>Consensus.</strong> Someone brings a proposal and the group
          amends it until everyone can live with it, though a member who still
          disagrees can stand aside or block. Standing aside says “I will not
          help and I will not stop you,” while a block says “This crosses a line
          for the whole group.” Consensus leaves no outvoted side. Keep it for
          decisions that only work when everyone is behind them, such as the
          group’s purpose and its name. Joining follows the conditions written
          in the Rule, so one block cannot keep a newcomer out. Removal has its
          own vote on page 17.
        </p>
        <p>
          Consensus can fail. Over time a block can harden into one person’s
          veto over matters of taste. Or the people who started the group become
          the only ones whose agreement counts, which is Freeman’s hidden
          structure again.
        </p>
        <p>
          <strong>Consent.</strong> Consent asks a smaller question than
          consensus. A proposal passes when no member has a reasoned objection
          to it. The test is whether it is good enough for now and safe enough
          to try until a review date, and an objection helps the group improve
          it. Consent comes from sociocracy, a way of running a group through
          linked circles that Ted Rau and Jerry Koch-Gonzalez teach in Many
          Voices One Song. It fits most decisions. Put the test in writing so
          the facilitator cannot decide alone what counts as reasoned, and count
          an objection only if it names a harm to the group’s stated aims.
        </p>
        <ZineArt
          name="consent"
          alt="A proposal starts as a yellow oval, an objection lifts it to a blue square and it lands as a green diamond, with a dashed line ahead for the review date."
        />
        <p>
          <strong>Do-ocracy.</strong> Whoever does the work decides how. For
          reversible work that means Just do it or Do it and tell. For harder
          work it means Ask first. Anyone can raise a concern. If nobody does,
          go ahead. Between meetings do-ocracy keeps restocking, rides and other
          unclaimed jobs moving.
        </p>
        <ZineArt
          name="do-ocracy"
          alt="One note says what someone plans to do, a pause leaves room for a concern and then seven notes run upward without stopping."
        />
        <p>
          Doing can also become a way to skip deciding, like buying a freezer
          and telling the group after. And the work drifts to whoever is around
          most, often the member who needs no paid job or cannot find one.
        </p>
        <p>
          <strong>Delegating to circles.</strong> A group can hand a defined
          piece of its power to a smaller circle or a single role. The written
          mandate names the circle’s aim, what it may decide and what it may
          spend, plus a term, a report-back date and a way for members to recall
          it. Inside that mandate the circle decides by consent and sends a
          delegate to the full meeting. A group too big to meet all at once can
          let the delegates meet instead to sort out work that crosses circles.
          A delegate carries the circle’s decision and nothing more, and the
          circle can replace its delegate at any meeting. Anything on the Decide
          together list still goes to all the members. Every circle gets an end
          date, and the full meeting can renew it.
        </p>
        <ZineArt
          name="circles"
          alt="Notes from the whole group run along a staff that loops into three circles, each with its own notes, and three notes report back at the end."
        />
        <p>
          Delegation fits finance, finding candidates for a new hire, the
          pickups in a food group and, in a tenant union, dealings with the
          landlord. Send two to the landlord, because a member who goes alone
          becomes the one the landlord pressures. The two agree to nothing on
          the call and report back to the members.
        </p>
        <p>
          <strong>Voting.</strong> Each member votes once. A majority or a
          two-thirds share passes the proposal. Unions vote before a strike
          because the count shows both the boss and the members where they
          stand. A vote also leaves losers, so keep it for choices among
          options, such as which weekend to hold the retreat, and for decisions
          with a deadline. State co-op law often requires a member vote on a few
          things, such as electing the board, changing the bylaws and closing
          the co-op. Check your state’s statute. Consent cannot replace a vote
          the law requires, and changing the bylaws often needs one. Change the
          parts of your Rule that are not in the bylaws by consensus or consent
          where you can. Write down which kind of vote you use if consensus or
          consent fails.
        </p>
        <ZineArt
          name="voting"
          alt="Eight filled squares stand high on the staff for yes and four empty squares sit low for no."
        />
        <p>
          <strong>Rotation and lot.</strong> Rotate roles on a schedule or by
          drawing names from a jar, including the facilitator, the note taker
          and whoever reads the bank statement or talks to the press. A new
          facilitator may run a clumsy meeting or two. That is how the skill
          spreads. Let people opt out of a turn. Some roles need continuity,
          such as keeping the books, running payroll, holding the permits and
          dealing with the lender. Give those roles a long term and a second
          holder in training, and rotate who reviews them.
        </p>
        <ZineArt
          name="rotation"
          alt="The same four shapes play in four bars and each bar starts with a different shape."
        />
        <ul>
          <li>
            We use <Blank /> for <Blank />
          </li>
          <li>
            We use <Blank /> for <Blank />
          </li>
          <li>
            We use <Blank /> for <Blank />
          </li>
          <li>
            We use <Blank /> for <Blank />
          </li>
          <li>
            We use <Blank /> for <Blank />
          </li>
          <li>
            We use <Blank /> for <Blank />
          </li>
        </ul>
        <p>
          WRITTEN <Blank kind="date" />
        </p>
        <p>
          REVIEWED <Blank kind="date" />
        </p>
        <h2>The meeting</h2>
        <p>
          <strong>Bring proposals.</strong> What to do about the storage unit is
          a topic. A topic can eat an hour. Giving notice on the unit by the
          thirtieth and moving the shelves into a member’s garage is a proposal.
          So is splitting this month’s four hundred dollars of aid money between
          the next two requests on the list. Post a proposal a few days ahead so
          nobody decides on first hearing.
        </p>
        <p>
          <strong>Give the meeting roles and rotate them.</strong> A facilitator
          keeps the group on the question and stops the loudest person from
          taking it over. A stack keeper runs a progressive stack, which puts
          people who have spoken less, or usually get heard less, at the front
          of the line. A note taker writes down each decision and its reason and
          leaves the debate out. A timekeeper is allowed to be annoying. None of
          them decides the question.
        </p>
        <p>
          <strong>Run the question in rounds.</strong>
        </p>
        <ZineArt
          name="rounds"
          alt="Six bars of music, one for each round. The first holds three open notes and the last holds one large green diamond, the decision."
        />
        <ol>
          <li>Ask clarifying questions.</li>
          <li>Hear reactions.</li>
          <li>Hear objections and ask what would make it work.</li>
          <li>Amend the proposal.</li>
          <li>
            Ask for objections, or for stand-asides and blocks if you use
            consensus.
          </li>
          <li>Record the decision.</li>
        </ol>
        <p>
          Between meetings the group’s chat thread can decide too. Give the
          proposal a deadline long enough for members who check in weekly, and
          phone anyone who is not in the thread. For Ask first, silence by the
          deadline means go. Leases, hires, removals and money over the thread’s
          spending limit always go to the meeting. For the rest of the Decide
          together list, a quorum must answer, and the answers must meet the
          standard your Rule sets for the full meeting. A quorum is the smallest
          number of members your Rule says can decide.
        </p>
        <p>
          Any block or reasoned objection moves the proposal to the meeting.
          Where the law requires a member vote, a thumbs-up counts only if state
          law and your bylaws allow voting by message. Whoever posted the
          proposal pins the result. At thirty messages stop typing and meet.
        </p>
        <p>
          <strong>Signals for the thread.</strong>
        </p>
        <ZineArt
          name="signal-consent"
          alt="A tick with a green note at its elbow."
        >
          Consent
        </ZineArt>
        <ZineArt
          name="signal-question"
          alt="A question mark drawn like a clef, with a yellow note for its dot."
        >
          Clarifying question
        </ZineArt>
        <ZineArt
          name="signal-process"
          alt="The five staff lines break and slip out of line, with an exclamation mark at the break."
        >
          Point of process, the way we are deciding has gone wrong
        </ZineArt>
        <ZineArt
          name="signal-response"
          alt="A curved arrow goes from a blue note straight back to the note before it."
        >
          Direct response
        </ZineArt>
        <ZineArt
          name="signal-aside"
          alt="Three green notes hold one line. A fourth has stepped up off the staff and left an empty dashed place."
        >
          Stand aside
        </ZineArt>
        <ZineArt
          name="signal-block"
          alt="Three green notes run into a thick black wall and the staff ends there."
        >
          Block
        </ZineArt>
        <p>
          <strong>Keep a decision log.</strong> Give each decision one line in a
          shared document, with the date, what the group decided and why, who
          does it, who checks and the review date. Without a log, settled
          questions come back. A decision about one person’s aid or legal
          situation goes to two or three members your Rule names. They are never
          the people named to hear conflicts. The log records only that they
          decided.
        </p>
        <WriteInTable
          columns={[
            "DATE",
            "WHAT WE DECIDED",
            "WHY",
            "WHO DOES IT",
            "WHO CHECKS",
            "REVIEW ON",
          ]}
          rows={6}
        />
        <h2>Trouble</h2>
        <p>
          <strong>Whoever has the most time.</strong> The same few people run
          the group because they can make every meeting. Keep meetings short.
          Offer childcare and end on time. Make big decisions wait until people
          with day jobs or care duties have had their say. Members on a night
          shift or home sick can post their view in the thread the day before. A
          worker co-op should pay members on payroll for meeting time, which
          wage law may require.
        </p>
        <ZineArt
          name="same-three"
          alt="Six ovals play in the first bar, four in the second and three in the third, and the same three black ones are in every bar."
        />
        <p>
          <strong>The people who started it.</strong> They know things nobody
          wrote down, so everyone defers to them without deciding to. When
          possible, write down what they know. Ask each to hand one key role to
          a second holder.
        </p>
        <p>
          <strong>The block as a weapon.</strong> If the block is never defined,
          one person learns that “I block” ends every argument. Define it in
          writing as a claim that the proposal breaks the group’s purpose, and
          ask the blocker to help write the alternative.
        </p>
        <p>
          <strong>Consensus fatigue.</strong> Four meetings to pick a logo means
          the group skipped the four speeds, because a logo is Do it and tell
          for whoever offered to draw it.
        </p>
        <p>
          <strong>The quiet exit.</strong> People stop coming and do not say
          why. Try to continuously learn what is and is not working about the
          groups you are part of.
        </p>
        <p>
          <strong>Nobody checks.</strong> Without a boss somebody still has to
          check that jobs get done, and checking on a friend feels like bossing.
          Agree ahead of time on the steps for when someone does not do what
          they said, like the new member on page 2 who keeps missing shifts.
        </p>
        <ZineArt
          name="steps"
          alt="Three black flags on tall stems stand lower with each step. The fourth bar holds only a rest."
        />
        <ol>
          <li>A reminder.</li>
          <li>A conversation about what got in the way and what would help.</li>
          <li>A change of role, with a date to try again.</li>
          <li>Removal from the role.</li>
        </ol>
        <p>
          To remove someone from the group, give them written notice of what
          they are said to have done and a chance to answer. Then hold a
          two-thirds vote. That member does not vote, and neither does anyone
          the named people judge too close to that member or to whoever raised
          the complaint. When safety is at risk, the people your group named to
          hear conflicts hear it first. The meeting hears their recommendation
          and the reasons they can share without exposing anyone, then votes. A
          removed member can appeal to a later meeting, and the Rule says when
          they may ask to return. In a worker co-op removal is also a firing. In
          a housing co-op it is an eviction, and only a court can order that.
          Call a lawyer before you write these steps into the bylaws.
        </p>
        <p>
          <ZineLink number="005">005 The Smallest Room</ZineLink> says who the
          named people are and who reviews an appeal after a safety conflict.
        </p>
        <h2>One page</h2>
        <p>Answer these together on one page. That page is your Rule.</p>
        <ol>
          <li>What is the group and what does it exist to do?</li>
          <li>Who counts as a member?</li>
          <li>
            How does someone become one, how do they stop being one and can they
            come back?
          </li>
          <li>What can anyone decide alone and under what dollar amount?</li>
          <li>
            How much can a member spend in an emergency, and how soon must they
            tell the group?
          </li>
          <li>
            How many days does an Ask first proposal sit in the thread before
            silence means go?
          </li>
          <li>
            Does the full meeting decide by consent, by consensus or by vote,
            and what share passes a vote?
          </li>
          <li>
            Who hears conflicts, and which two or three other members decide
            about one person’s aid or legal situation?
          </li>
          <li>Which roles rotate and how often?</li>
          <li>What are the steps when someone does not do what they said?</li>
          <li>How does the Rule get changed?</li>
          <li>When was it last read aloud?</li>
        </ol>
        <p>
          Tape the page to the wall where the group meets, or pin it to the top
          of the thread. Read it aloud to the next person who joins, write the
          date beside question 12 and read it again whenever the Rule changes.
        </p>
        <p>
          If your group incorporates, its articles and bylaws are the legal
          documents, and state law decides anything they leave out. Write the
          Rule’s choices on voting, membership and removal into the bylaws. A
          co-op formed as a corporation usually must have a board. Unless the
          bylaws keep leases, hires and pay for the members, the board decides
          them. Say in the bylaws how members remove a director. A co-op formed
          as a limited liability company can be run by its members with no
          board.
        </p>
        <ZineArt
          name="end"
          alt="The four note shapes stand on one line one after another, then all four share one stem before the final bar."
        />
        <h3>Read.</h3>
        <ul>
          <li>
            Jo Freeman, The Tyranny of Structurelessness. 1972. Free for anyone
            to read online.
          </li>
          <li>Seeds for Change, A Consensus Handbook. 2013.</li>
          <li>Ted Rau and Jerry Koch-Gonzalez, Many Voices One Song. 2018.</li>
          <li>Jessica Gordon Nembhard, Collective Courage. 2014.</li>
        </ul>
        <h3>Call.</h3>
        <ul>
          <li>
            U.S. Federation of Worker Cooperatives, the national group for
            worker co-ops, usworker.coop
          </li>
          <li>
            Democracy at Work Institute, training and research on worker
            ownership, institute.coop
          </li>
        </ul>
        <h3>Sources.</h3>
        <ul>
          <li>Laws checked in December 2026. This is not legal advice.</li>
          <li>
            Jessica Gordon Nembhard, Collective Courage, on Ella Baker and the
            Young Negroes’ Cooperative League.
          </li>
        </ul>
        <AlsoInAnthology number="001" />
        <p>Write your Rule at communityrule.info.</p>
        <h3>Colophon.</h3>
        <p className="text-small-paragraph">
          CommunityRule Anthology 001 Roles, Yes. Bosses, No By prefigure.coop.
          2027 Set in Libre Caslon Condensed and Old Standard. Riso in black,
          yellow and cornflower. Free to copy, retype and translate. Licensed
          under CC BY-SA 4.0. The tune on the back is New Britain, named in The
          Southern Harmony, 1835.
        </p>
        <ZineArt
          name="new-britain"
          alt="The melody of New Britain in four shape notes, with a triangle, an oval and a square for its steps."
        />
        <p>
          <strong>This came from.</strong> Name, group and how to reach them.
        </p>
        <WriteInLines count={3} />
      </div>
    </ZinePage>
  );
}
