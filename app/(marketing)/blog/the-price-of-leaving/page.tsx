import AlsoInAnthology from "../_components/AlsoInAnthology";
import { Blank, WriteInLines, WriteInTable } from "../_components/WriteIn";
import ZineArt from "../_components/ZineArt";
import ZineLink from "../_components/ZineLink";
import ZinePage, { zineMetadata } from "../_components/ZinePage";
import "../blog.css";

export const metadata = zineMetadata("009");

export default function ThePriceOfLeaving() {
  return (
    <ZinePage number="009">
      <div className="post-body page-container page-measure text-medium-paragraph md:text-large-paragraph">
        <p className="text-small-paragraph tracking-[0.3em]">DEFAULT</p>
        <p className="text-small-paragraph">what runs when nobody chooses</p>
        <h1>The Price of Leaving</h1>
        <p>
          <strong>
            Capitalism holds people by making it cost too much to leave.
          </strong>
        </p>
        <table>
          <thead>
            <tr>
              <th scope="col">EXIT FEES WITHOUT A GROUP</th>
              <th scope="col">EXAMPLE</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">INSURANCE BETWEEN JOBS</th>
              <td>1,240.00</td>
            </tr>
            <tr>
              <th scope="row">MOVING, 2 MONTHS OF RENT</th>
              <td>3,600.00</td>
            </tr>
            <tr>
              <th scope="row">TRAINING DEBT</th>
              <td>5,500.00</td>
            </tr>
            <tr>
              <th scope="row">ONE MISSED PAYCHECK</th>
              <td>2,180.00</td>
            </tr>
            <tr>
              <th scope="row">CHILD CARE, JOB SEARCH</th>
              <td>480.00</td>
            </tr>
            <tr>
              <th scope="row">TOOLS FOR THE NEXT JOB</th>
              <td>640.00</td>
            </tr>
            <tr>
              <th scope="row">TOTAL WITHOUT A GROUP</th>
              <td>$13,640</td>
            </tr>
            <tr>
              <th scope="row">SAVINGS ON HAND</th>
              <td>0.00</td>
            </tr>
          </tbody>
        </table>
        <p>Fees run highest for whoever has the least.</p>
        <p className="text-small-paragraph">
          By prefigure.coop
          <br />
          CommunityRule Anthology 009
        </p>
        <ZineArt
          name="time-clock"
          alt="A workplace time clock in a wooden case. A big wheel of numbered holes goes round the clock face, one hole for each worker."
        />
        <nav aria-label="Contents">
          <ul>
            <li>
              <a href="#the-price">The price</a>
              <br />
              What would it cost you to quit your job this month?
            </li>
            <li>
              <a href="#already-out">Already out</a>
              <br />
              One meets a need outside the market. The other puts its workers in
              charge of the business.
            </li>
            <li>
              <a href="#peering">Peering</a>
              <br />
              Nobody bills. Both sides log what they give.
            </li>
            <li>
              <a href="#open-books">Open books</a>
              <br />
              No column on the sheet says who owes whom.
            </li>
            <li>
              <a href="#plug-in">Plug in</a>
              <br />
              The co-ops open their own bank
            </li>
            <li>
              <a href="#early-days">Early days</a>
              <br />
              Default will not fall this year.
            </li>
            <li>
              <a href="#the-wall">The wall</a>
              <br />
              Nobody has to use their own numbers.
            </li>
          </ul>
        </nav>
        <p className="text-small-paragraph">Item 01</p>
        <h2 id="the-price">The price</h2>
        <ZineArt
          name="walks-off"
          alt="Eight old photographs of the same man in a straw hat. He walks along a boardwalk with a cane and a satchel, turns round and leaves."
        />
        <p className="text-large-heading">
          What would it cost you to quit your job this month?
        </p>
        <p>
          Some employers print the answer. BreAnn Scally quit grooming dogs at
          PetSmart and a collection agency billed her $5,500 for training. Her
          contract forgave that debt only if she stayed two years. She sued
          PetSmart in July 2022.
        </p>
        <p>
          Most exit fees never arrive as a bill. A job keeps you with its health
          insurance, and an apartment keeps you because moving can cost two
          months of rent. Your people are on the app, so you stay on it too. The
          fees run highest for whoever has the least, since a worker with no
          savings cannot miss a paycheck to look for a better job.
        </p>
        <p>
          We borrow a word from Cory Doctorow’s novel Walkaway, where the people
          who leave the old economy call it default, as in a default setting,
          the one that runs when nobody chooses.
        </p>
        <p>
          The fees here are mostly for leaving a job or a home. Leaving a group
          comes up briefly in{" "}
          <ZineLink number="005">005 The Smallest Room</ZineLink> and leaving an
          app in <ZineLink number="008">008 Could We Leave Tomorrow?</ZineLink>
        </p>
        <h3>
          Four things that once held tech companies back, from Doctorow’s
          Enshittification
        </h3>
        <dl>
          <dt>Competitors</dt>
          <dd>Bought up</dd>
          <dt>Regulators</dt>
          <dd>Run by the companies they watch</dd>
          <dt>Tools that let you leave with your people</dt>
          <dd>Blocked by copyright law and contracts</dd>
          <dt>Tech workers who say no</dt>
          <dd>Broken by layoffs</dd>
        </dl>
        <p>
          <strong>
            A group can help rebuild the last two by choosing tools that let it
            leave and backing workers who say no.
          </strong>
        </p>
        <ZineArt
          name="birdcage"
          alt="A birdcage built like a church, with bars for walls and two clocks in the tower."
        />
        <h3>Default is a wall of exit fees and each fee is one brick.</h3>
        <p>
          Most of those fees are numbers someone set. They can come down. In
          November 2025, after Colorado’s attorney general sued, PetSmart agreed
          to stop collecting training debts like Scally’s from workers in
          Colorado. A full community fridge makes losing a job cost less. A
          strike fund covers part of the pay lost on strike, which is what lets
          a worker argue with the boss and still pay the rent. A tenant with the
          money to move can risk organizing where they are.
        </p>
        <p>
          <del>$5,500.00</del> <ins>$0.00</ins>
        </p>
        <p className="text-small-paragraph">What Colorado won in 2025.</p>
        <p className="text-large-heading">
          A group can lower the price of leaving.
        </p>
        <p className="text-small-paragraph">Item 02</p>
        <h2 id="already-out">Already out</h2>
        <p className="text-large-heading">
          A mutual aid group and a worker co-op are already ways out of default.
          One meets a need outside the market. The other puts its workers in
          charge of the business.
        </p>
        <ZineArt
          name="richard-allen"
          alt="Portrait of Richard Allen, an old print."
        />
        <ZineArt
          name="money-box"
          alt="A small studded trunk, the money box of Bishop Richard Allen."
        />
        <ZineArt
          name="absalom-jones"
          alt="Silhouette of Absalom Jones from a jug, lettered Rev. Absalom Jones of the African Church Philada."
        />
        <p>
          Richard Allen and Absalom Jones started the Free African Society in
          Philadelphia in 1787. Each member paid a shilling a month, and the
          society helped sick and needy members and their widows. Disabled
          organizers today build what Leah Lakshmi Piepzna-Samarasinha calls
          care webs, where friends share the work of care instead of waiting on
          an agency.
        </p>
        <p>
          Charity leaves a hierarchy in place, Dean Spade argues in Mutual Aid.
          Donors decide who deserves what and the people who ask fill out forms
          to prove it. For Spade, mutual aid is neighbors meeting each other’s
          needs and saying out loud why the need exists.
        </p>
        <p>
          The government can fight what works and then expand its own program.
          The Black Panther Party served free breakfast to tens of thousands of
          children from 1969 into the early 1970s. J. Edgar Hoover wrote to FBI
          field offices in 1969. He called the breakfast program “potentially
          the greatest threat to efforts by authorities to neutralize the BPP
          and destroy what it stands for.” FBI agents went door to door in some
          cities and told parents the Panthers would teach their children
          racism. In 1975 Congress made the School Breakfast Program permanent.
          It had been a trial program since 1966. By then the Panthers had shown
          in public how many children went to school hungry.
        </p>
        <ZineArt
          name="elephants"
          alt="An old print of elephants in a clearing. They push logs into a pit so that one of them can climb out."
        />
        <h3>
          Plan for the government to fight your program and later to expand its
          own.
        </h3>
        <p>If the government fights you.</p>
        <ul>
          <li>
            Keep as little information about your neighbors as the work allows.
            <br />
            Role <Blank /> Last checked <Blank kind="date" />
          </li>
          <li>
            Know who holds the records and the bank account.
            <br />
            Role <Blank /> Last checked <Blank kind="date" />
          </li>
          <li>
            Know what the group does if police arrest whoever holds the records
            or the account, or a landlord sues the group.
            <br />
            Role <Blank /> Last checked <Blank kind="date" />
          </li>
          <li>
            Give the bank account and every other key two holders.
            <br />
            Role <Blank /> Last checked <Blank kind="date" />
          </li>
        </ul>
        <p>
          <strong>
            If the government expands its own program, keep telling people why
            the need exists.
          </strong>
        </p>
        <p className="text-small-paragraph">Item 03</p>
        <h2 id="peering">Peering</h2>
        <ZineArt
          name="two-women"
          alt="Rows of old photographs of two women in long dresses. They walk toward each other, meet and turn."
        />
        <p className="text-large-heading">
          A worker co-op and a mutual aid group each have what the other lacks,
          so each can carry part of the other’s load and neither sends a bill.
          Network engineers call that peering, after two networks that carry
          each other’s traffic for free.
        </p>
        <p>
          A mutual aid group has its neighbors’ trust and little else. In many
          states the law does not treat it as separate from its members, so
          whoever signs a lease usually owes the rent personally. Colorado and
          some other states let it hold property in its own name. Check your
          state’s law. A bank account takes paperwork nobody has time for.
        </p>
        <p>
          A new co-op has the account, the lease and paid hours but no track
          record yet. It needs customers who will trust it and new members who
          already know how to work without a boss.
        </p>
        <p>
          Firestorm Books is a worker-owned co-op in Asheville, North Carolina.
          After Hurricane Helene in 2024 its workers opened the store to a daily
          mutual aid meeting for about two weeks.
        </p>
        <p>
          We are prefigure.coop, a worker-owned print and design studio. We
          print for Boulder Food Not Bombs, sometimes thousands of copies, and
          send no bill. So far nothing comes back, which makes it a gift and not
          yet peering. The invoice on the next page shows how the giving could
          run both ways.
        </p>
        <h3>Peering agreement</h3>
        <p className="text-small-paragraph">Invoice Nº 009-03</p>
        <p className="text-small-paragraph">
          Written while both sides are still friendly.
        </p>
        <h3>From the co-op</h3>
        <ol>
          <li>Lend space in the co-op’s building</li>
          <li>
            Give a key for nights the co-op is closed, if the lease and insurer
            allow it
          </li>
          <li>
            Help the group get a tax ID, its own account and an accountant’s
            advice, or a fiscal sponsor
          </li>
          <li>Open the books to both sides</li>
          <li>
            Pay a coordinator for a few hours a week on the co-op’s payroll. The
            group sets the work, reviews it every three months and can ask for
            someone else
          </li>
        </ol>
        <h3>From the group</h3>
        <ol start={6}>
          <li>Send the co-op its first customers, never its request list</li>
          <li>Send the co-op its next members</li>
        </ol>
        <p>Total due from both sides. No charge.</p>
        <p>
          Costs carried and not billed. The co-op carries the lease, the risk
          its insurance covers and the coordinator’s wages, which it pays as the
          employer even though the group sets the work. Write down who the
          coordinator goes to with a problem and when the coordinator can apply
          to join the co-op. The group gives up some freedom to improvise and
          follows the co-op’s rules for its keys.
        </p>
        <p>
          Signed for the co-op <Blank /> Date <Blank kind="date" />
        </p>
        <p>
          Signed for the group <Blank /> Date <Blank kind="date" />
        </p>
        <p className="text-large-heading">No charge</p>
        <p className="text-small-paragraph">
          Nobody bills. Both sides log what they give.
        </p>
        <ZineArt
          name="hands-meet"
          alt="Two women in long dresses meet and hold hands in front of a white wall."
        />
        <p className="text-small-paragraph">Item 04</p>
        <h2 id="open-books">Open books</h2>
        <p>
          Record here every dollar and every hour the group gives, and keep the
          sheet where any member can read it without asking anyone. Decisions go
          in the log from{" "}
          <ZineLink number="001">001 Roles, Yes. Bosses, No</ZineLink>. No
          column on the sheet says who owes whom.
        </p>
        <ZineArt
          name="cash-register"
          alt="An early model of a cash register with a paper tag in its drawer."
        />
        <WriteInTable
          columns={["Date", "Job or where it went", "Dollars", "Hours"]}
          rows={8}
        />
        <p>
          When people keep private counts of who gave what, help starts to go to
          whoever seems to deserve it. A mutual aid network then turns into a
          charity with a waiting list.
        </p>
        <p>
          A worker co-op already counts each member’s hours or pay, because its
          bylaws split any surplus among the members by hours or by pay. The
          giving sheet on page 14 is different. Log its hours by job and put no
          names on it. The member who keeps the sheet knows who holds each job.
          When one person holds several heavy jobs, that member asks them in
          private whether someone else should take one. The group then sees
          where the work piles up without ranking anyone for what they can give.
        </p>
        <p>
          Write down how a hire becomes a member, or the co-op drifts the way
          Olympia Veneer did. Its story is below.
        </p>
        <p>
          A co-op can be sold back into default. Olympia Veneer wrote into its
          1921 bylaws that every worker was to be an owner. From 1922 it also
          hired workers who were not owners and had no vote on a sale. In 1955
          the last sixty-nine owners sold the company, by then called Associated
          Plywood, to U.S. Plywood.
        </p>
        <ZineArt
          name="lumber"
          alt="Two men cutting down a tree in the snow, an old print."
        />
        <h3>Olympia Veneer Co.</h3>
        <dl>
          <dt>1921</dt>
          <dd>Every worker to be an owner</dd>
          <dt>1922</dt>
          <dd>Hires workers who are not</dd>
          <dt>1955</dt>
          <dd>Last 69 owners of Associated Plywood sell to U.S. Plywood</dd>
        </dl>
        <p className="text-large-heading">Sold</p>
        <h3>Equal Exchange</h3>
        <p>
          On a sale of the co-op what is left goes to another fair trade
          organization
        </p>
        <p>Nobody gets rich selling it</p>
        <p>Nobody tries</p>
        <p>
          Equal Exchange’s bylaws say that if the co-op is sold, what is left
          goes to another fair trade organization. A rule like that is a Ulysses
          pact, which you write while you are calm to bind yourself when you are
          not.
        </p>
        <p>
          Write yours now. Let a member quit on any day. Set in the bylaws how
          the co-op pays a leaving member their capital account over a few
          years. That is the money they put in plus their share of the profit
          the co-op kept, less any losses. Put part of every surplus into a
          reserve no member can divide.
        </p>
        <p>
          A co-op writes into its bylaws how members’ money is paid out and what
          happens on a sale. What else goes there is set out at the end of{" "}
          <ZineLink number="001">001 Roles, Yes. Bosses, No</ZineLink>. The pay
          cap and rotation can sit in its Rule, as long as the bylaws allow
          them. A mutual aid group’s Rule covers who holds the keys and the
          money, and for how long.
        </p>
        <ZineArt
          name="ulysses"
          alt="A quick ink drawing of the ship of Ulysses. He is tied to the mast while a Siren swims by."
        />
        <table>
          <thead>
            <tr>
              <th scope="col">What you write</th>
              <th scope="col">What it costs</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Cap the pay ratio.</th>
              <td>A pay cap can lose you a hire.</td>
            </tr>
            <tr>
              <th scope="row">Rotate the roles that hold power.</th>
              <td>Rotation puts a beginner in the job every term.</td>
            </tr>
            <tr>
              <th scope="row">Pay a leaving member over a few years.</th>
              <td>
                The member waits for the money and the co-op carries the debt.
              </td>
            </tr>
            <tr>
              <th scope="row">Keep a reserve no member can divide.</th>
              <td>
                Nobody cashes out the growth, and the co-op usually pays tax on
                it.
              </td>
            </tr>
          </tbody>
        </table>
        <p className="text-small-paragraph">Item 05</p>
        <h2 id="plug-in">Plug in</h2>
        <ZineArt
          name="coil"
          alt="An old electric coil with two posts on top and a wire that runs from one to the other."
        />
        <p className="text-large-heading">
          Leaving gets cheaper when co-ops, loan funds and mutual aid groups
          lend to each other, buy from each other and send each other people.
        </p>
        <p>
          New Era Windows exists because its workers twice refused to let their
          plant close, and the second time a loan fund for co-ops backed them.
          When Republic Windows and Doors shut its Chicago factory on a few
          days’ notice in December 2008, the workers occupied it for six days
          and won their back pay. Serious Energy bought the plant in 2009. In
          2012 it said the plant would close. This time the workers bought the
          machines with money from that fund, The Working World. “We decided to
          make a co-op because we were tired of our life being in someone else’s
          hands,” said Melvin “Ricky” Macklin, one of the worker-owners.
        </p>
        <p className="text-large-heading">1959</p>
        <p>Mondragon, Basque Country.</p>
        <h3>The co-ops open their own bank</h3>
        <p>
          The Mondragon co-ops opened their own bank in 1959 so it could lend to
          the co-ops that came after them. The United States has lenders and
          networks like that too.
        </p>
        <ZineArt
          name="cable"
          alt="A cut piece of telephone cable that shows its layers, from the copper core out."
        />
        <h3>Call.</h3>
        <h4>Lend to co-ops when banks will not</h4>
        <ul>
          <li>
            Seed Commons
            <br />
            seedcommons.org
          </li>
          <li>
            Shared Capital Cooperative
            <br />
            sharedcapital.coop
          </li>
        </ul>
        <h4>Put you in touch with other co-ops</h4>
        <ul>
          <li>
            U.S. Federation of Worker Cooperatives
            <br />
            usworker.coop
          </li>
          <li>
            Democracy at Work Institute
            <br />
            institute.coop
          </li>
        </ul>
        <h4>Help a company pass to its workers</h4>
        <ul>
          <li>
            Rocky Mountain Employee Ownership Center
            <br />
            rmeoc.org
          </li>
          <li>
            Colorado Employee Ownership Office
            <br />
            oedit.colorado.gov
          </li>
        </ul>
        <h4>Explain the legal forms</h4>
        <ul>
          <li>
            Co-opLaw.org
            <br />
            co-oplaw.org
          </li>
        </ul>
        <ZineArt
          name="lantern-star"
          alt="A round pattern like a cobweb, white on black, from a magic lantern slide."
        />
        <h3>Does it lower the price of leaving for our people or raise it?</h3>
        <p>
          Offer <Blank />
        </p>
        <p>
          Date <Blank kind="date" />
        </p>
        <ul>
          <li>Lower</li>
          <li>Raise</li>
        </ul>
        <p>
          Foundations offer grants and the state offers legal structures such as
          the nonprofit and the co-op. Put each offer to this test. Before
          taking a grant, count the hours of reports it will cost and ask for
          money the group can spend as it chooses. When a funder will only pay a
          nonprofit, a fiscal sponsor can hold the money for you and charge a
          fee.{" "}
          <ZineLink number="003">
            003 Integrating New Members Without Dilution
          </ZineLink>{" "}
          explains what a sponsor controls and why neighbors’ names stay out of
          every report to a funder.
        </p>
        <p>
          Test what you already rely on too. Firestorm’s rooftop solar still
          depended on the grid. When the grid failed after Hurricane Helene the
          panels went dark, so the co-op set out to add batteries.
        </p>
        <p className="text-small-paragraph">Item 06</p>
        <h2 id="early-days">Early days</h2>
        <ZineArt
          name="grass"
          alt="A stem of grass with its seed heads, white on black."
        />
        <p>
          Default will not fall this year. Lower one fee anyway. Alasdair Gray
          reworked a line by Dennis Lee into “Work as if you live in the early
          days of a better nation.”
        </p>
        <p className="text-small-paragraph">Item 07</p>
        <h2 id="the-wall">The wall</h2>
        <p className="text-large-heading">
          At your next meeting, tape up a big sheet of paper and draw a brick
          wall. A group with no meetings can draw the wall in the group chat,
          one brick per message.
        </p>
        <p>
          Write one exit fee in each brick, something that keeps your people in
          a bad job, a bad apartment or a bad app. Put a dollar figure on it
          where you can. Losing care counts too, such as rides to the clinic.
          Nobody has to use their own numbers.
        </p>
        <p>
          Beside each brick write what your group already does about that fee.
          Then pick a fee with nothing beside it and decide what the group will
          do about it over the next three months and who will do it.
        </p>
        <ZineArt
          name="pencil"
          alt="A man in a straw hat sits at a table and holds a pencil, an old photograph."
        />
        <h3>The price of leaving, itemized</h3>
        <p>
          For <Blank />
        </p>
        <p>
          Date <Blank kind="date" />
        </p>
        <h4>One exit fee per brick</h4>
        <WriteInTable
          columns={["Exit fee", "Dollars", "What we already do"]}
          rows={6}
        />
        <p>
          The fee we pick <Blank />
        </p>
        <p>
          What we will do <Blank />
        </p>
        <p>
          By <Blank />
        </p>
        <p>
          Who <Blank />
        </p>
        <p>
          Where the books are <Blank />
        </p>
        <p>
          Who can read them today <Blank />
        </p>
        <p className="text-large-heading">
          Take out one brick every three months and leaving costs less for the
          next person.
        </p>
        <p>
          <strong>Our pact.</strong> Write down the lines from pages 16 and 17
          your group will keep, whether each goes in the bylaws or the Rule and
          the date you will read them again.
        </p>
        <WriteInLines count={5} />
        <h4>Hours given last month, for the open books on page 14</h4>
        <WriteInTable columns={["Job", "Hours"]} rows={8} />
        <h4>Groups within a bus ride.</h4>
        <WriteInTable
          columns={["Group", "We can offer", "We will ask for"]}
          rows={4}
        />
        <ZineArt
          name="walks-on"
          alt="The man with the satchel and the cane, much larger, walks off."
        />
        <p className="text-large-heading">
          Retype this zine with your group’s name beside ours, then hand it to
          the group down the road and ask what they have too much of.
        </p>
        <h3>Read.</h3>
        <ul>
          <li>Cory Doctorow, Walkaway. 2017.</li>
          <li>Cory Doctorow, Enshittification. 2025.</li>
          <li>Leah Lakshmi Piepzna-Samarasinha, Care Work. 2018.</li>
          <li>Dean Spade, Mutual Aid. 2020.</li>
        </ul>
        <h3>Sources.</h3>
        <ul>
          <li>Towards Justice, Scally v. PetSmart filing, 28 July 2022.</li>
          <li>
            Colorado attorney general, the PetSmart training debt suit and
            settlement, 29 July and 13 November 2025.
          </li>
          <li>
            History.com and USDA Food and Nutrition Service, the Panther
            breakfasts, the Hoover memo and the School Breakfast Program.
          </li>
          <li>APA, Plywood in Retrospect, Olympia Veneer.</li>
          <li>Equal Exchange, bylaws on a sale of the co-op.</li>
          <li>The Nation, New Era Windows, 9 May 2013.</li>
          <li>
            Solar Power World, Firestorm Books microgrid and its meetings after
            Helene, 11 June 2026.
          </li>
          <li>
            The receipt on the cover is an example. Only its training line comes
            from a real bill.
          </li>
          <li>Laws checked in December 2026. This is not legal advice.</li>
        </ul>
        <h3>Colophon.</h3>
        <p className="text-small-paragraph">
          CommunityRule Anthology 009 The Price of Leaving By prefigure.coop.
          2027 Set in STIX Two Text, Hanken Grotesk and Courier Prime. Riso in
          black and cornflower on cream paper. Pictures from the Smithsonian’s
          open access collections. The walkers are by Eadweard Muybridge, about
          1885.
        </p>
        <AlsoInAnthology number="009" />
        <p>
          Free for anyone to copy, retype and translate. Licensed under CC BY-SA
          4.0.
        </p>
        <p>Write your Rule at communityrule.info.</p>
        <h3>WHAT LOWERS THE PRICE OF LEAVING</h3>
        <table>
          <thead>
            <tr>
              <th scope="col">EXIT FEES WITH A GROUP</th>
              <th scope="col">EXAMPLE</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">
                INSURANCE BETWEEN JOBS
                <br />
                <em>a co-op job with a health plan</em>
              </th>
              <td>0.00</td>
            </tr>
            <tr>
              <th scope="row">
                MOVING, 2 MONTHS OF RENT
                <br />
                <em>a mutual aid fund for one month</em>
              </th>
              <td>1,800.00</td>
            </tr>
            <tr>
              <th scope="row">
                TRAINING DEBT
                <br />
                <em>a lawsuit, as in Colorado</em>
              </th>
              <td>0.00</td>
            </tr>
            <tr>
              <th scope="row">
                ONE MISSED PAYCHECK
                <br />
                <em>a strike fund and a full fridge</em>
              </th>
              <td>1,180.00</td>
            </tr>
            <tr>
              <th scope="row">
                CHILD CARE, JOB SEARCH
                <br />
                <em>neighbors who trade child care</em>
              </th>
              <td>0.00</td>
            </tr>
            <tr>
              <th scope="row">
                TOOLS FOR THE NEXT JOB
                <br />
                <em>a tool library the group runs</em>
              </th>
              <td>0.00</td>
            </tr>
            <tr>
              <th scope="row">TOTAL WITHOUT A GROUP</th>
              <td>
                <del>13,640.00</del>
              </td>
            </tr>
            <tr>
              <th scope="row">TOTAL WITH A GROUP</th>
              <td>$2,980</td>
            </tr>
          </tbody>
        </table>
        <p>
          <strong>This came from.</strong> Name, group and how to reach them.
        </p>
        <WriteInLines count={3} />
        <p className="text-small-paragraph">
          CommunityRule Anthology 009 · prefigure.coop · communityrule.info
        </p>
      </div>
    </ZinePage>
  );
}
