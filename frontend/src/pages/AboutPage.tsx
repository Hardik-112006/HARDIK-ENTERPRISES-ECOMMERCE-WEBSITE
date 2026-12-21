import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Factory, ShieldCheck, Users } from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="bg-white py-14">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <span className="mb-3 inline-block rounded-full bg-[#E0F0F0] px-3 py-1 text-xs font-semibold text-[#208080]">
          About Hardik Enterprises
        </span>
        <h1 className="mb-5 font-heading text-3xl font-bold text-[#243B3B] sm:text-4xl">
          Dedicated to Dependable Medical Apparel &amp; Hospital Linen
        </h1>
        <p className="mb-10 text-base leading-relaxed text-[#647878]">
          Hardik Enterprises manufactures and supplies medical apparel and healthcare textiles for hospitals, clinics, nursing homes, laboratories, and individual healthcare professionals. Our focus is consistent garment quality, practical clinical design, and responsive quotation support.
        </p>

        <div className="mb-12 grid gap-6 md:grid-cols-3">
          <div className="medical-card p-6">
            <Factory className="mb-3 h-7 w-7 text-[#30B0C0]" />
            <h2 className="mb-2 font-heading text-lg font-semibold text-[#243B3B]">Manufacturing Focus</h2>
            <p className="text-sm text-[#647878]">
              Structured stitching, practical pocket layouts, and durable fabrics suited for regular clinical laundering.
            </p>
          </div>
          <div className="medical-card p-6">
            <ShieldCheck className="mb-3 h-7 w-7 text-[#30B0C0]" />
            <h2 className="mb-2 font-heading text-lg font-semibold text-[#243B3B]">Quality Approach</h2>
            <p className="text-sm text-[#647878]">
              Every product specification—fabric, sizing, colour, and wash care—is confirmed transparently prior to order fulfilment.
            </p>
          </div>
          <div className="medical-card p-6">
            <Users className="mb-3 h-7 w-7 text-[#30B0C0]" />
            <h2 className="mb-2 font-heading text-lg font-semibold text-[#243B3B]">B2B &amp; B2C Service</h2>
            <p className="text-sm text-[#647878]">
              Whether ordering a single doctor apron or outfitting an entire surgical department, our enquiry workflow keeps procurement simple.
            </p>
          </div>
        </div>

        <div className="rounded-[20px] border border-[#E8EEEE] bg-[#F8FAFA] p-8">
          <h2 className="mb-4 font-heading text-2xl font-bold text-[#243B3B]">Our Mission &amp; Vision</h2>
          <ul className="space-y-3 text-sm text-[#647878]">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#30B0C0]" />
              <span>Deliver comfortable, hygienic, and durable medical garments across India.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#30B0C0]" />
              <span>Provide clear pricing and fast enquiry-to-quotation turnaround for healthcare buyers.</span>
            </li>
          </ul>
          <div className="mt-6">
            <Link to="/shop" className="btn-primary">
              Explore Our Catalogue
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
