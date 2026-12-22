import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Search } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="bg-white/40 py-20">
      <SeoHead
        title="Page Not Found | Hardik Enterprises"
        description="The page you are looking for could not be found. Browse our medical aprons, scrubs, and hospital linen catalogue."
        noindex
      />
      <div className="mx-auto max-w-xl px-4 text-center">
        <p className="font-heading text-6xl font-bold text-[#30B0C0]">404</p>
        <h1 className="mt-4 font-heading text-3xl font-bold text-[#243B3B]">Page Not Found</h1>
        <p className="mt-3 text-sm text-[#647878]">
          The requested product or page could not be found. Explore our full medical apparel and hospital linen catalogue below.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/shop" className="btn-primary gap-2 px-5 py-2.5 text-sm font-semibold">
            <Search className="h-4 w-4" />
            Browse Catalogue
          </Link>
          <Link to="/" className="btn-secondary gap-2 px-5 py-2.5 text-sm font-semibold">
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
};
