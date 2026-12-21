import React from 'react';
import { useLanguage } from '../context/LanguageContext';

export const TermsPage: React.FC = () => {
  const { t } = useLanguage();
  return (
    <div className="bg-white/75 py-14">
      <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6 lg:px-8">
        <h1 className="font-heading text-3xl font-bold text-[#243B3B]">{t.legal.termsTitle}</h1>
        <p className="text-sm text-[#647878]">{t.legal.termsIntro}</p>
        <section className="space-y-2">
          <h2 className="font-heading text-lg font-semibold text-[#243B3B]">{t.legal.terms1Title}</h2>
          <p className="text-sm leading-relaxed text-[#647878]">{t.legal.terms1Body}</p>
        </section>
        <section className="space-y-2">
          <h2 className="font-heading text-lg font-semibold text-[#243B3B]">{t.legal.terms2Title}</h2>
          <p className="text-sm leading-relaxed text-[#647878]">{t.legal.terms2Body}</p>
        </section>
        <section className="space-y-2">
          <h2 className="font-heading text-lg font-semibold text-[#243B3B]">{t.legal.terms3Title}</h2>
          <p className="text-sm leading-relaxed text-[#647878]">{t.legal.terms3Body}</p>
        </section>
      </div>
    </div>
  );
};
