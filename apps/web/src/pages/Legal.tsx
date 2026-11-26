import { Link } from "react-router-dom";
import { BrandMark } from "../components/BrandMark";

const CONTACT = import.meta.env.VITE_CONTACT_EMAIL as string | undefined;
const UPDATED = "26 November 2026";

function Contact() {
  if (!CONTACT) return null;
  return (
    <>
      <h2>Contact</h2>
      <p>
        Questions or requests: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
      </p>
    </>
  );
}

function Header() {
  return (
    <Link to="/" className="brand" style={{ padding: 0, marginBottom: 32, display: "inline-flex" }}>
      <BrandMark />
      FraudGuard
    </Link>
  );
}

export function PrivacyPage() {
  return (
    <article className="legal">
      <Header />
      <h1>Privacy policy</h1>
      <p className="faint">Last updated {UPDATED}</p>

      <p>
        FraudGuard checks messages, links, payments, images, videos and social profiles for signs of fraud. This page explains what we
        collect when you use it, why, who else handles it and how to delete it.
      </p>

      <h2>What we collect</h2>
      <table>
        <tbody>
          <tr>
            <th>Account</th>
            <td>Your name, email address and a hashed password (we never see or store the password itself). When you signed in, from which app, and the IP address of each sign-in, for security.</td>
          </tr>
          <tr>
            <th>Messages you check</th>
            <td>
              The text is analysed and then thrown away. We keep a short preview with one-time codes, card numbers, account numbers, PINs and passwords
              removed. If you turn on "Save redacted message text" in Settings, we keep the full message, also with those removed.
            </td>
          </tr>
          <tr>
            <th>Links you check</th>
            <td>The website name and path. We never open the link.</td>
          </tr>
          <tr>
            <th>Photos and videos</th>
            <td>Stored privately for the period you choose in Settings (default one day, or deleted straight after the check), then deleted. The result is kept.</td>
          </tr>
          <tr>
            <th>Payments you check</th>
            <td>
              A masked UPI ID, the website name in a payment link and the amount. QR code pictures are read in memory and not stored. Names and messages you add
              are used for the check; a short preview, with codes and account numbers removed, and the reasons shown in your result are kept.
            </td>
          </tr>
          <tr>
            <th>Profiles you check</th>
            <td>The details you enter, such as a username or follower counts. Profile pictures for impersonation checks are compared in memory and not stored.</td>
          </tr>
          <tr>
            <th>Results and alerts</th>
            <td>Each check's risk rating, reasons and your feedback, plus any alerts and notes, so you can see your history and export reports.</td>
          </tr>
        </tbody>
      </table>
      <p>We do not read your SMS inbox, contacts, call logs or other apps. You choose what to share with FraudGuard each time.</p>

      <h2>Why we use it</h2>
      <ul>
        <li>To run the checks you ask for and show you the result.</li>
        <li>To keep your account secure, including sign-in codes and password resets.</li>
        <li>High-risk results raise an alert. FraudGuard reviewers can see the alert, the result and the redacted preview so they can help. They cannot see your password.</li>
        <li>To measure and improve accuracy using the "Was this right?" feedback you give.</li>
      </ul>
      <p>We don't sell your data, show ads, or use your content to train models without asking you first.</p>

      <h2>Services that process data for us</h2>
      <table>
        <tbody>
          <tr>
            <th>MongoDB Atlas</th>
            <td>Stores account data and results.</td>
          </tr>
          <tr>
            <th>Resend</th>
            <td>Sends sign-in and password reset emails. Receives your email address and name.</td>
          </tr>
          <tr>
            <th>Sightengine</th>
            <td>A second opinion on photos and video frames you upload. Receives the image only.</td>
          </tr>
          <tr>
            <th>Google Safe Browsing, VirusTotal, URLhaus</th>
            <td>Check links against known threat lists, including links found inside messages you check. Receive the full link only. VirusTotal is only asked for an existing report; we never submit your link for public scanning.</td>
          </tr>
        </tbody>
      </table>

      <h2>How long we keep it</h2>
      <ul>
        <li>Uploaded media: the period you choose, at most 30 days.</li>
        <li>Results, alerts and reports: until you delete them or your account.</li>
        <li>Sign-in sessions end 30 days after you sign in. Security logs of sign-ins and admin actions are deleted after a year.</li>
      </ul>

      <h2>Your choices</h2>
      <ul>
        <li>Delete any single check from its page.</li>
        <li>Download everything we hold about you from Settings, Your data.</li>
        <li>Delete your account from Settings on the web, desktop or phone app. This removes your account, results, alerts, notes, reports and files right away.</li>
        <li>Sign out other devices from Settings, Security.</li>
      </ul>

      <h2>Security</h2>
      <p>
        Data is encrypted in transit. Passwords are hashed with Argon2id. Uploaded files are only available to you through your signed-in session. On
        phones and the desktop app, your sign-in is kept in the system keychain.
      </p>

      <h2>Children</h2>
      <p>FraudGuard is not meant for children under 13, and we don't knowingly collect their data.</p>

      <p>We'll tell you here if this policy changes in a way that affects you.</p>
      <Contact />
    </article>
  );
}

export function TermsPage() {
  return (
    <article className="legal">
      <Header />
      <h1>Terms of use</h1>
      <p className="faint">Last updated {UPDATED}</p>

      <h2>What FraudGuard does</h2>
      <p>
        FraudGuard gives a risk assessment for content you submit, with the reasons behind it. It is a tool to help you decide, not a guarantee. It
        can miss scams and it can flag genuine content. Always confirm important payment or account warnings with your bank or the service
        directly, using contact details you already trust.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>Give a real email address and keep your password private.</li>
        <li>You're responsible for activity on your account. Sign out devices you don't recognise.</li>
      </ul>

      <h2>What you can submit</h2>
      <ul>
        <li>Only submit content you received, own, or have the right to check.</li>
        <li>Don't use FraudGuard to harass, identify or track a private person, or to test scams before sending them.</li>
        <li>Never submit passwords, full card numbers, CVVs or one-time codes. We remove them where we can, but don't rely on that.</li>
        <li>Don't overload or try to break the service, or scrape it automatically.</li>
      </ul>

      <h2>Reviews of high-risk results</h2>
      <p>When a check comes back high risk, FraudGuard reviewers may look at the result and its redacted preview to help, as described in the Privacy policy.</p>

      <h2>No warranty</h2>
      <p>
        The service is provided as is. To the extent the law allows, we aren't liable for losses caused by relying on a result, including money sent
        to a scammer that FraudGuard didn't flag.
      </p>

      <h2>Ending your use</h2>
      <p>You can delete your account at any time from Settings. We may suspend accounts that break these terms.</p>

      <Contact />
    </article>
  );
}
