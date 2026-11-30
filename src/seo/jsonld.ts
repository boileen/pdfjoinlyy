export function generateWebApplicationJSONLD() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'PDFJoinly',
    applicationCategory: 'UtilityApplication',
    description: 'Browser-based PDF tools for merging, splitting, converting, and editing documents.',
    url: 'https://pdfjoinly.com',
  };
}

export function generateFAQPageJSONLD(faqs: Array<{ question: string; answer: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}
