'use client';

import { useRef, useState } from 'react';
import { supabase, configured } from '@/lib/supabase';

const emptyBook = () => ({
  title: '',
  author_name: '',
  genre: '',
  publication_year: '',
  synopsis: '',
  complete_book_url: '',
});

export default function PublisherApplicationForm() {
  const [publisher, setPublisher] = useState({
    publisher_name: '',
    country: '',
    website: '',
    description: '',
    contact_name: '',
    contact_role: '',
    contact_email: '',
    contact_phone: '',
  });
  const [books, setBooks] = useState([emptyBook()]);
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [contactConsent, setContactConsent] = useState(false);
  const [faxNumber, setFaxNumber] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const formRef = useRef(null);
  function moveStep(direction) {
    if (direction > 0) {
      const section = formRef.current?.querySelector('.publisher-form-section:not([hidden])');
      const invalid = section && Array.from(section.querySelectorAll('input, textarea, select')).find((field) => !field.checkValidity());
      if (invalid) { invalid.reportValidity(); return; }
    }
    setError('');
    setActiveStep((current) => Math.min(3, Math.max(0, current + direction)));
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  function updatePublisher(field, value) {
    setPublisher((current) => ({ ...current, [field]: value }));
  }

  function updateBook(index, field, value) {
    setBooks((current) => current.map((book, i) => i === index ? { ...book, [field]: value } : book));
  }

  function addBook() {
    if (books.length < 3) setBooks((current) => [...current, emptyBook()]);
  }

  function removeBook(index) {
    if (books.length > 1) setBooks((current) => current.filter((_, i) => i !== index));
  }

  async function submit(event) {
    event.preventDefault();
    setError('');

    // Quietly discard bot submissions caught by the hidden honeypot field.
    if (faxNumber.trim()) {
      setSubmitted(true);
      return;
    }

    if (!configured) {
      setError('The application form is not connected yet. Please email info@palixia.com with the subject “Publisher Partnership Application”.');
      return;
    }
    if (!rightsConfirmed || !contactConsent) {
      setError('Please confirm the rights declaration and permission for Palixia to contact you.');
      return;
    }
    if (books.some((book) => !book.title.trim() || !book.author_name.trim() || !book.synopsis.trim())) {
      setError('Please complete the title, author and synopsis for each book you are submitting.');
      return;
    }

    setBusy(true);
    const payload = {
      publisher_name: publisher.publisher_name.trim(),
      country: publisher.country.trim(),
      website: publisher.website.trim() || null,
      description: publisher.description.trim(),
      contact_name: publisher.contact_name.trim(),
      contact_role: publisher.contact_role.trim() || null,
      contact_email: publisher.contact_email.trim().toLowerCase(),
      contact_phone: publisher.contact_phone.trim() || null,
      book_submissions: books.map((book) => ({
        title: book.title.trim(),
        author_name: book.author_name.trim(),
        genre: book.genre.trim() || null,
        publication_year: book.publication_year ? Number(book.publication_year) : null,
        synopsis: book.synopsis.trim(),
        complete_book_url: book.complete_book_url.trim() || null,
        proposed_free_chapters: 5,
      })),
      rights_confirmed: rightsConfirmed,
      contact_consent: contactConsent,
      status: 'pending',
    };

    try {
      const { error: saveError } = await supabase.from('publisher_applications').insert(payload);
      if (saveError) {
        console.error('[Publisher applications] Submission failed:', saveError);
        throw new Error(saveError.code === '42P01' || saveError.code === 'PGRST205'
          ? 'The application system is being prepared. Please email info@palixia.com with the subject “Publisher Partnership Application”.'
          : 'Your application could not be submitted right now. Please try again or email info@palixia.com.');
      }
      setSubmitted(true);
    } catch (submitError) {
      setError(submitError.message || 'Your application could not be submitted. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (submitted) {
    return (
      <div className="publisher-success" role="status">
        <span className="publisher-success-mark" aria-hidden="true">✓</span>
        <h3>Thank you for reaching out.</h3>
        <p>Your publisher application has been received. Palixia will review the information and contact the representative listed in the form.</p>
        <p className="fine">Please do not email full manuscripts or unpublished material unless Palixia has requested them through an agreed submission method.</p>
      </div>
    );
  }

  return (
    <form className="publisher-form publisher-form-wizard stack" onSubmit={submit} ref={formRef} noValidate>
      <div className="publisher-form-progress" aria-label={`Step ${activeStep + 1} of 4`}><div className="publisher-progress-track">{[0,1,2,3].map((step) => <span key={step} className={step <= activeStep ? "is-active" : ""} />)}</div><p>Step {activeStep + 1} of 4 · {["Publishing house","Representative","Your books","Confirmation"][activeStep]}</p></div>
      <div className="publisher-form-section" hidden={activeStep !== 0}>
        <div className="publisher-form-section-head"><span>01</span><div><h3>Publishing house</h3><p>Tell us which publishing house is applying.</p></div></div>
        <div className="publisher-form-grid">
          <label className="publisher-field"><span>Official publishing-house name *</span><input id="publisher_name" name="publisher_name" className="in" required minLength={2} maxLength={160} value={publisher.publisher_name} onChange={(e) => updatePublisher('publisher_name', e.target.value)} autoComplete="organization" /></label>
          <label className="publisher-field"><span>Country *</span><input id="publisher_country" name="country" className="in" required minLength={2} maxLength={100} value={publisher.country} onChange={(e) => updatePublisher('country', e.target.value)} autoComplete="country-name" placeholder="e.g. Nigeria" /></label>
          <label className="publisher-field publisher-field-full"><span>Official website (optional)</span><input id="publisher_website" name="website" className="in" type="url" maxLength={300} value={publisher.website} onChange={(e) => updatePublisher('website', e.target.value)} placeholder="https://" /></label>
          <label className="publisher-field publisher-field-full"><span>About your publishing house *</span><textarea id="publisher_description" name="description" className="in" required minLength={20} rows={4} maxLength={1500} value={publisher.description} onChange={(e) => updatePublisher('description', e.target.value)} placeholder="A short introduction to your publishing house, the books you publish and the authors you work with." /></label>
        </div>
      </div>

      <div className="publisher-form-section" hidden={activeStep !== 1}>
        <div className="publisher-form-section-head"><span>02</span><div><h3>Authorised representative</h3><p>Who should Palixia contact about this application?</p></div></div>
        <div className="publisher-form-grid">
          <label className="publisher-field"><span>Full name *</span><input id="contact_name" name="contact_name" className="in" required minLength={2} maxLength={120} value={publisher.contact_name} onChange={(e) => updatePublisher('contact_name', e.target.value)} autoComplete="name" /></label>
          <label className="publisher-field"><span>Position or job title</span><input id="contact_role" name="contact_role" className="in" maxLength={120} value={publisher.contact_role} onChange={(e) => updatePublisher('contact_role', e.target.value)} autoComplete="organization-title" /></label>
          <label className="publisher-field"><span>Work email *</span><input id="contact_email" name="contact_email" className="in" type="email" required maxLength={254} value={publisher.contact_email} onChange={(e) => updatePublisher('contact_email', e.target.value)} autoComplete="email" /></label>
          <label className="publisher-field"><span>Phone number (optional)</span><input id="contact_phone" name="contact_phone" className="in" type="tel" maxLength={40} value={publisher.contact_phone} onChange={(e) => updatePublisher('contact_phone', e.target.value)} autoComplete="tel" /></label>
        </div>
      </div>

      <div className="publisher-form-section" hidden={activeStep !== 2}>
        <div className="publisher-form-section-head"><span>03</span><div><h3>Books you would like to feature</h3><p>Your publishing house chooses the titles. Add one to three books for the proposed pilot.</p></div></div>
        <div className="publisher-book-submissions">
          {books.map((book, index) => (
            <fieldset className="publisher-book-card" key={index}>
              <legend>Book {index + 1}</legend>
              {books.length > 1 && <button className="publisher-remove-book" type="button" onClick={() => removeBook(index)}>Remove book</button>}
              <div className="publisher-form-grid">
                <label className="publisher-field"><span>Book title *</span><input id={`book_${index}_title`} name={`book_submissions[${index}][title]`} className="in" required maxLength={180} value={book.title} onChange={(e) => updateBook(index, 'title', e.target.value)} /></label>
                <label className="publisher-field"><span>Author's name *</span><input id={`book_${index}_author`} name={`book_submissions[${index}][author_name]`} className="in" required maxLength={160} value={book.author_name} onChange={(e) => updateBook(index, 'author_name', e.target.value)} /></label>
                <label className="publisher-field"><span>Genre (optional)</span><input id={`book_${index}_genre`} name={`book_submissions[${index}][genre]`} className="in" maxLength={80} value={book.genre} onChange={(e) => updateBook(index, 'genre', e.target.value)} placeholder="e.g. Literary fiction" /></label>
                <label className="publisher-field"><span>Publication year (optional)</span><input id={`book_${index}_year`} name={`book_submissions[${index}][publication_year]`} className="in" type="number" min="1450" max={new Date().getFullYear()} value={book.publication_year} onChange={(e) => updateBook(index, 'publication_year', e.target.value)} /></label>
                <label className="publisher-field publisher-field-full"><span>Short synopsis *</span><textarea id={`book_${index}_synopsis`} name={`book_submissions[${index}][synopsis]`} className="in" required rows={3} maxLength={1800} value={book.synopsis} onChange={(e) => updateBook(index, 'synopsis', e.target.value)} /></label>
                <label className="publisher-field publisher-field-full"><span>Official link to the complete book (optional)</span><input id={`book_${index}_url`} name={`book_submissions[${index}][complete_book_url]`} className="in" type="url" maxLength={500} value={book.complete_book_url} onChange={(e) => updateBook(index, 'complete_book_url', e.target.value)} placeholder="Purchase or distribution page" /></label>
              </div>
              <p className="publisher-book-note">The proposed preview is up to five chapters. Final chapter permissions will be agreed with you before publication.</p>
            </fieldset>
          ))}
        </div>
        {books.length < 3 && <button className="btn ghost publisher-add-book" type="button" onClick={addBook}>+ Add another title</button>}
      </div>

      <div className="publisher-form-section" hidden={activeStep !== 3}>
        <div className="publisher-form-section-head"><span>04</span><div><h3>Rights and confirmation</h3><p>These confirmations allow us to review your application. They do not replace the written partnership agreement.</p></div></div>
        <label className="publisher-check"><input id="rights_confirmed" name="rights_confirmed" type="checkbox" checked={rightsConfirmed} onChange={(e) => setRightsConfirmed(e.target.checked)} required /><span>I am authorised to submit this application on behalf of the publishing house. The publishing house will confirm its authority to grant the necessary digital permissions before any submitted material is published.</span></label>
        <label className="publisher-check"><input id="contact_consent" name="contact_consent" type="checkbox" checked={contactConsent} onChange={(e) => setContactConsent(e.target.checked)} required /><span>I agree that Palixia may use the contact details provided to review this application and communicate with the authorised representative about the proposed partnership.</span></label>
        <p className="fine">Do not upload or email full manuscripts at this stage. If the application progresses, Palixia will agree a suitable way to receive the approved chapters and cover files.</p>
      </div>

      <div className="publisher-honeypot" aria-hidden="true">
        <label>Leave this field empty<input id="fax_number" name="fax_number" tabIndex="-1" autoComplete="off" value={faxNumber} onChange={(e) => setFaxNumber(e.target.value)} /></label>
      </div>

      {error && <p className="msg-err" role="alert">{error}</p>}
      <div className="publisher-wizard-actions">
        {activeStep > 0 && <button className="publisher-back" type="button" onClick={() => moveStep(-1)}>Back</button>}
        {activeStep < 3 ? <button className="publisher-next" type="button" onClick={() => moveStep(1)}>Continue <span aria-hidden="true">→</span></button> : <button className="publisher-next" type="submit" disabled={busy}>{busy ? 'Submitting application…' : 'Submit application'}</button>}
      </div>
      <p className="publisher-form-fine">{activeStep === 3 ? 'Submitting an application does not automatically approve a partnership.' : 'Your information is only used to review this publisher application.'}</p>
    </form>
  );
}
