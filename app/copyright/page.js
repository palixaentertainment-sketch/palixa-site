import { createPageMetadata } from '@/lib/seo';

export const metadata = createPageMetadata({
  title: 'Copyright Policy',
  description: 'How authors retain rights to their work and how to report copyright concerns on Palixia.',
  path: '/copyright',
});

export default function CopyrightPolicy() {
  return (
    <article className="stack narrow legal">
      <p className="mono">CREATOR RIGHTS</p>
      <h1 className="h1">Copyright Policy</h1>
      <p className="fine">Last updated 3 November 2026</p>
      <p>Palixia supports independent writers and creators sharing their work. It is operated as a registered private limited company in Nigeria. Authors retain ownership of their original stories, books, text, artwork and covers. Publishing on Palixia does not, by itself, transfer ownership to Palixia. When content is published, the author grants Palixia only the limited platform licence described in the <a href="/terms">Terms of Service</a>.</p>

      <h2 className="h2">Before publishing</h2>
      <p>Publish only work you created or have permission and the necessary rights to use. This applies to written work, translations, illustrations, photographs, covers, excerpts and promotional material. Do not upload another person's work and present it as your own, or use copyrighted material in a way that infringes the rights holder's rights.</p>

      <h2 className="h2">Report a copyright concern</h2>
      <p>If you believe content on Palixia infringes your copyright or rights you are authorised to protect, email <a href="mailto:info@palixia.com?subject=Copyright%20Report">info@palixia.com</a> with the subject “Copyright Report”. Include:</p>
      <ul>
        <li>Your name and a reliable email address or other contact method.</li>
        <li>A description of the copyrighted work or rights you believe are affected.</li>
        <li>The URL or clear identification of the Palixia content you are reporting.</li>
        <li>An explanation of why you believe the use is unauthorised.</li>
        <li>A statement that the information in your report is accurate and that you are the rights holder or authorised to act for the rights holder.</li>
      </ul>
      <p>Please provide enough detail for us to locate and assess the material. Do not include unnecessary sensitive personal information.</p>

      <h2 className="h2">Review and response</h2>
      <p>We will review a sufficiently detailed report and may contact you for further information. Where appropriate, we may temporarily restrict access to the reported material while we assess the concern, remove or disable access to material that appears to infringe rights, and notify the account holder who posted it. A report does not automatically establish infringement, and we may consider relevant information from the person who uploaded the content before deciding what further action is appropriate.</p>
      <p>If your content has been restricted because of a copyright report and you believe this was a mistake, reply to the notice you receive or contact info@palixia.com with the relevant link, an explanation and information showing that you own the rights or have permission to use the material. We will review the response. Repeated or serious infringement may result in content restrictions or account suspension.</p>

      <h2 className="h2">Questions</h2>
      <p>For copyright questions, contact <a href="mailto:info@palixia.com">info@palixia.com</a>. This page describes Palixia's current reporting process and does not replace legal advice or any formal procedure required by applicable law.</p>
    </article>
  );
}
