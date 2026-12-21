export const site = {
  name: 'WebTano',
  url: 'https://webtano.com',
  tagline: {
    en: 'Websites, SEO and Google Ads for small and local businesses.',
    sr: 'Izrada sajtova, SEO i Google oglašavanje za male i lokalne firme.',
  },
  // The webtano.com row in the lead admin. Public by design: it sits in the script tag.
  leadsSiteKey: '4efb22cf8b22fa845d7a39b243a17934',
  // The registered business behind webtano.com, as entered in the business register (APR).
  legalName: 'STOJAN PETKOVIĆ DIGITALNE TEHNOLOGIJE I TRGOVINA WEBTANO',
  // Three pages: the one-page home, how it works (an example dashboard) and the contact page.
  nav: [
    { href: '/', label: { en: 'Home', sr: 'Početna' } },
    { href: '/work', label: { en: 'How it works', sr: 'Kako to izgleda' } },
    { href: '/contact', label: { en: 'Contact', sr: 'Kontakt' } },
  ],
};
