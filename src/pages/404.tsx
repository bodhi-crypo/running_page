import { Link } from 'react-router-dom';
import Layout from '@/components/Layout';

const NotFoundPage = () => (
  <Layout>
    <section className="py-12">
      <div className="editorial-kicker text-[var(--color-primary)]">404</div>
      <h1 className="editorial-section-title mt-2">Page not found</h1>
      <Link
        to="/"
        className="editorial-mono mt-6 inline-block text-sm underline underline-offset-4"
      >
        ← Back to home
      </Link>
    </section>
  </Layout>
);

export default NotFoundPage;
