import PublisherApplicationForm from '@/components/PublisherApplicationForm';
import './application.css';

export const metadata = {
  title: 'Publisher Application | Palixia',
  description: 'Apply to become a Palixia publishing partner.',
};

export default function PublisherApplicationPage() {
  return (
    <main className="ppa-formpage">
      <div className="ppa-formbody">
        <div className="ppa-progress"><span className="on" /><span /><span /><span /></div>
        <p className="ppa-step-label">Publisher partnership application</p>
        <h1>Tell us about your publishing house.</h1>
        <PublisherApplicationForm />
      </div>
    </main>
  );
}
