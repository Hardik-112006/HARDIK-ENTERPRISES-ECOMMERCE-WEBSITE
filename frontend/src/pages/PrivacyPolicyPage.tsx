import React from 'react';

export const PrivacyPolicyPage: React.FC = () => {
  return (
    <div className="bg-white py-14">
      <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6 lg:px-8">
        <h1 className="font-heading text-3xl font-bold text-[#243B3B]">Privacy Policy</h1>
        <p className="text-sm text-[#647878]">
          Hardik Enterprises respects your privacy. This policy explains how we collect, use, and protect information submitted through our website enquiry and bulk-order forms.
        </p>
        <section className="space-y-2">
          <h2 className="font-heading text-lg font-semibold text-[#243B3B]">1. Information We Collect</h2>
          <p className="text-sm leading-relaxed text-[#647878]">
            When you submit an enquiry, we collect your name, phone number, and optional details such as hospital or business name, email address, city, and requested product quantities. Guest shopping cart items are stored locally in your browser&apos;s LocalStorage.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="font-heading text-lg font-semibold text-[#243B3B]">2. How We Use Your Information</h2>
          <p className="text-sm leading-relaxed text-[#647878]">
            Submitted details are used solely to prepare quotations, confirm product availability, and communicate with you regarding your enquiry via phone, email, or WhatsApp.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="font-heading text-lg font-semibold text-[#243B3B]">3. Data Protection</h2>
          <p className="text-sm leading-relaxed text-[#647878]">
            Enquiry records are stored in our secured PostgreSQL database. We do not sell or rent customer contact information to third parties.
          </p>
        </section>
      </div>
    </div>
  );
};
