import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { SEO_GUIDES } from '../data/guides';

export const GuidesPage: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();

  if (slug) {
    const guide = SEO_GUIDES.find((g) => g.slug === slug);
    if (!guide) {
      return (
        <div className="bg-white/40 py-16">
          <SeoHead
            title="Guide Not Found | Hardik Enterprises"
            description="Medical apparel and hospital textile buying guide."
            noindex
          />
          <div className="mx-auto max-w-3xl px-4 text-center">
            <h1 className="mb-3 font-heading text-2xl font-bold text-[#243B3B]">Guide Not Found</h1>
            <Link to="/guides" className="btn-primary">
              View All Buying Guides
            </Link>
          </div>
        </div>
      );
    }

    const breadcrumbLd = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${window.location.origin}/` },
        { '@type': 'ListItem', position: 2, name: 'Buying Guides', item: `${window.location.origin}/guides` },
        { '@type': 'ListItem', position: 3, name: guide.title, item: `${window.location.origin}/guides/${guide.slug}` },
      ],
    };

    return (
      <article className="bg-white/40 py-12">
        <SeoHead
          title={guide.metaTitle}
          description={guide.metaDescription}
          canonicalPath={`/guides/${guide.slug}`}
          ogType="article"
          jsonLd={breadcrumbLd}
        />
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Link to="/guides" className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#208080] hover:underline">
            <ArrowLeft className="h-4 w-4" />
            All Buying Guides
          </Link>

          <div className="medical-card p-7 sm:p-10">
            <span className="mb-3 inline-block rounded-full bg-[#E0F0F0] px-3 py-1 text-xs font-semibold text-[#208080]">
              {guide.categoryLabel} &middot; {guide.readTime}
            </span>
            <h1 className="mb-4 font-heading text-3xl font-bold text-[#243B3B]">{guide.title}</h1>
            <p className="mb-8 text-base leading-relaxed text-[#647878]">{guide.intro}</p>

            <div className="space-y-6">
              {guide.sections.map((sec) => (
                <section key={sec.heading}>
                  <h2 className="mb-2 font-heading text-xl font-semibold text-[#243B3B]">{sec.heading}</h2>
                  <p className="text-sm leading-relaxed text-[#647878]">{sec.body}</p>
                </section>
              ))}
            </div>

            <div className="mt-10 border-t border-[#E8EEEE] pt-6">
              <h3 className="mb-3 font-heading text-sm font-semibold uppercase tracking-wider text-[#243B3B]">
                Related Products &amp; Categories
              </h3>
              <div className="flex flex-wrap gap-3">
                {guide.relatedLinks.map((lnk) => (
                  <Link key={lnk.to} to={lnk.to} className="btn-secondary gap-1.5 px-4 py-2 text-xs">
                    {lnk.label}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <div className="bg-[#F8FAFA]/35 py-12">
      <SeoHead
        title="Medical Apparel & Hospital Linen Buying Guides | Hardik Enterprises"
        description="Read practical buying guides on choosing cotton vs T/C medical aprons, full vs half sleeve doctor coats, hospital uniforms, and clinical bedsheets."
        canonicalPath="/guides"
      />
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <h1 className="mb-2 font-heading text-3xl font-bold text-[#243B3B] sm:text-4xl">
          Medical Apparel &amp; Hospital Textile Guides
        </h1>
        <p className="mb-10 max-w-2xl text-sm text-[#647878]">
          Practical procurement guidance for doctors, clinics, nursing homes, and hospital buyers.
        </p>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {SEO_GUIDES.map((g) => (
            <Link
              key={g.slug}
              to={`/guides/${g.slug}`}
              className="medical-card group flex flex-col justify-between p-6 transition-all hover:border-[#30B0C0]"
            >
              <div>
                <div className="mb-3 flex items-center justify-between text-xs text-[#208080]">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <BookOpen className="h-3.5 w-3.5" />
                    {g.categoryLabel}
                  </span>
                  <span className="text-[#647878]">{g.readTime}</span>
                </div>
                <h2 className="mb-2 font-heading text-lg font-semibold text-[#243B3B] group-hover:text-[#208080]">
                  {g.title}
                </h2>
                <p className="line-clamp-3 text-xs leading-relaxed text-[#647878]">{g.intro}</p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#208080]">
                Read Guide <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};
