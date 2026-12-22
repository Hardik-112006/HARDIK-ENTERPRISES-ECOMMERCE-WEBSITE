import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Factory, ShieldCheck, Users } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { useLanguage } from '../context/LanguageContext';

export const AboutPage: React.FC = () => {
  const { t } = useLanguage();

  return (
    <div className="bg-white/40 py-14">
      <SeoHead
        title="About Hardik Enterprises | Medical Apparel & Hospital Linen Supplier"
        description="Learn about Hardik Enterprises—supplying cotton & T/C medical aprons, OT scrub suits, and hospital bedsheets across India."
        canonicalPath="/about"
      />
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <span className="mb-3 inline-block rounded-full bg-[#E0F0F0] px-3 py-1 text-xs font-semibold text-[#208080]">
          {t.about.badge}
        </span>
        <h1 className="mb-5 font-heading text-3xl font-bold text-[#243B3B] sm:text-4xl">{t.about.title}</h1>
        <p className="mb-10 text-base leading-relaxed text-[#647878]">{t.about.intro}</p>

        <div className="mb-12 grid gap-6 md:grid-cols-3">
          <div className="medical-card p-6">
            <Factory className="mb-3 h-7 w-7 text-[#30B0C0]" />
            <h2 className="mb-2 font-heading text-lg font-semibold text-[#243B3B]">{t.about.card1Title}</h2>
            <p className="text-sm text-[#647878]">{t.about.card1Desc}</p>
          </div>
          <div className="medical-card p-6">
            <ShieldCheck className="mb-3 h-7 w-7 text-[#30B0C0]" />
            <h2 className="mb-2 font-heading text-lg font-semibold text-[#243B3B]">{t.about.card2Title}</h2>
            <p className="text-sm text-[#647878]">{t.about.card2Desc}</p>
          </div>
          <div className="medical-card p-6">
            <Users className="mb-3 h-7 w-7 text-[#30B0C0]" />
            <h2 className="mb-2 font-heading text-lg font-semibold text-[#243B3B]">{t.about.card3Title}</h2>
            <p className="text-sm text-[#647878]">{t.about.card3Desc}</p>
          </div>
        </div>

        <div className="rounded-[20px] border border-[#E8EEEE] bg-[#F8FAFA] p-8">
          <h2 className="mb-4 font-heading text-2xl font-bold text-[#243B3B]">{t.about.missionTitle}</h2>
          <ul className="space-y-3 text-sm text-[#647878]">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#30B0C0]" />
              <span>{t.about.mission1}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#30B0C0]" />
              <span>{t.about.mission2}</span>
            </li>
          </ul>
          <div className="mt-6">
            <Link to="/shop" className="btn-primary">
              {t.about.cta}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
