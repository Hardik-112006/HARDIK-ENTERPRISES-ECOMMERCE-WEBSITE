import React from 'react';

export const TermsPage: React.FC = () => {
  return (
    <div className="bg-white py-14">
      <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6 lg:px-8">
        <h1 className="font-heading text-3xl font-bold text-[#243B3B]">Terms &amp; Conditions</h1>
        <p className="text-sm text-[#647878]">
          Please review these terms governing product enquiries, quotations, pricing, and fulfilment with Hardik Enterprises.
        </p>
        <section className="space-y-2">
          <h2 className="font-heading text-lg font-semibold text-[#243B3B]">1. Enquiries &amp; Quotations</h2>
          <p className="text-sm leading-relaxed text-[#647878]">
            Submitting an enquiry through this website generates an enquiry reference and initiates a quotation discussion. It does not constitute an automated binding sale until confirmed by Hardik Enterprises.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="font-heading text-lg font-semibold text-[#243B3B]">2. Pricing &amp; GST</h2>
          <p className="text-sm leading-relaxed text-[#647878]">
            Displayed unit prices are in INR and exclude applicable GST and freight charges unless explicitly stated in your formal quotation. Bulk and institutional pricing is confirmed on quotation.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="font-heading text-lg font-semibold text-[#243B3B]">3. Delivery &amp; Cancellations</h2>
          <p className="text-sm leading-relaxed text-[#647878]">
            Dispatch timelines, shipping terms, and cancellation windows are communicated in the final proforma invoice or quotation prior to order confirmation.
          </p>
        </section>
      </div>
    </div>
  );
};
